"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckSquare,
  GripVertical,
  Hash,
  Heading2,
  List,
  Mail,
  Phone,
  Plus,
  Text as TextIcon,
  Trash2,
  Type,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxField } from "@/components/ui/checkbox";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice, PageHeader } from "@/components/ui/page-header";
import { TabSelect } from "@/components/ui/tab-select";
import { ApiError, createApi } from "@/lib/api/client";
import type {
  CrmDuplicateStrategy,
  CrmFormField,
  CrmFormFieldType,
  CrmFormMapsTo,
  FormBlockNode,
  FormContentNode,
  FormHeadingLevel,
  FormLayoutNode,
} from "@/lib/api/types";
import { useSession } from "@/lib/auth/session";
import {
  appendToColumn,
  appendToSection,
  defaultFields,
  emptyField,
  emptyHeading,
  emptyParagraph,
  emptyRow,
  emptySection,
  ensureLayout,
  firstSectionId,
  layoutFromFields,
  newId,
  removeNode,
  renameFieldKey,
  reorderColumnChildren,
  reorderRootSections,
  reorderSectionChildren,
  setRowColumns,
  updateContentNode,
} from "@/lib/crm/form-layout";
import { cn } from "@/lib/utils";

const FIELD_TYPES: Array<{
  type: CrmFormFieldType;
  label: string;
  icon: typeof Type;
}> = [
  { type: "text", label: "Text", icon: Type },
  { type: "email", label: "Email", icon: Mail },
  { type: "phone", label: "Phone", icon: Phone },
  { type: "textarea", label: "Textarea", icon: TextIcon },
  { type: "select", label: "Select", icon: List },
  { type: "checkbox", label: "Checkbox", icon: CheckSquare },
  { type: "number", label: "Number", icon: Hash },
];

const MAPS_TO: Array<CrmFormMapsTo | ""> = [
  "",
  "fullName",
  "email",
  "phone",
  "company",
  "title",
  "customField",
];

const STRATEGY_LABELS: Array<{ id: CrmDuplicateStrategy; label: string }> = [
  { id: "attach_to_open_lead", label: "Attach to an open lead" },
  { id: "always_create_lead", label: "Always create a lead" },
  { id: "update_contact_only", label: "Update the contact only" },
];

type Tab = "layout" | "preview" | "settings" | "implement" | "submissions";
type SettingsSection = "form" | "afterSubmit" | "embedding" | "style" | "leads";
type ImplementSource = "manual" | "agent";
type Selection =
  | { kind: "field"; fieldKey: string; nodeId: string }
  | { kind: "heading"; nodeId: string }
  | { kind: "paragraph"; nodeId: string }
  | { kind: "section"; nodeId: string }
  | { kind: "row"; nodeId: string };

export function FormBuilder({
  orgId,
  projectId,
  formId,
}: {
  orgId: string;
  projectId: string;
  formId?: string;
}) {
  const router = useRouter();
  const { session } = useSession();
  const queryClient = useQueryClient();
  const api = session ? createApi(session.token) : null;
  const [tab, setTab] = useState<Tab>("layout");
  const [settingsSection, setSettingsSection] =
    useState<SettingsSection>("form");
  const [implementSource, setImplementSource] =
    useState<ImplementSource>("manual");
  const [error, setError] = useState<string>();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>();
  const [activeSectionId, setActiveSectionId] = useState<string>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [allowedOrigins, setAllowedOrigins] = useState("");
  const [submitRedirectUrl, setSubmitRedirectUrl] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    "Thanks — we received your message.",
  );
  const [fields, setFields] = useState<CrmFormField[]>(defaultFields());
  const [layout, setLayout] = useState<FormLayoutNode[]>(() =>
    layoutFromFields(defaultFields()),
  );
  const [createLead, setCreateLead] = useState(true);
  const [pipelineId, setPipelineId] = useState("");
  const [stageId, setStageId] = useState("");
  const [duplicateStrategy, setDuplicateStrategy] =
    useState<CrmDuplicateStrategy>("attach_to_open_lead");
  const [hydrated, setHydrated] = useState(!formId);
  const [previewMessage, setPreviewMessage] = useState<string>();

  const formQuery = useQuery({
    queryKey: ["crm-form", orgId, projectId, formId],
    enabled: Boolean(api && formId),
    queryFn: () => api!.form(orgId, projectId, formId!),
  });
  const pipelines = useQuery({
    queryKey: ["crm-pipelines", orgId, projectId],
    enabled: Boolean(api),
    queryFn: () => api!.pipelines(orgId, projectId),
  });
  const integration = useQuery({
    queryKey: ["crm-form-integration", orgId, projectId, formId],
    enabled: Boolean(api && formId && tab === "implement"),
    queryFn: () => api!.formIntegration(orgId, projectId, formId!),
  });
  const submissions = useQuery({
    queryKey: ["crm-form-submissions", orgId, projectId, formQuery.data?.slug],
    enabled: Boolean(api && formQuery.data && tab === "submissions"),
    queryFn: () =>
      api!.formSubmissions(orgId, projectId, {
        formSlug: formQuery.data!.slug,
      }),
  });

  useEffect(() => {
    if (!formQuery.data || hydrated) return;
    const form = formQuery.data;
    setName(form.name);
    setDescription(form.description ?? "");
    setAllowedOrigins((form.allowedOrigins ?? []).join("\n"));
    setSubmitRedirectUrl(form.submitRedirectUrl ?? "");
    setSuccessMessage(form.successMessage ?? "");
    const nextFields = form.fields.length ? form.fields : defaultFields();
    setFields(nextFields);
    const nextLayout = ensureLayout(form.layout, nextFields);
    setLayout(nextLayout);
    setActiveSectionId(firstSectionId(nextLayout) ?? undefined);
    setCreateLead(form.leadSettings.createLead);
    setPipelineId(form.leadSettings.pipelineId ?? "");
    setStageId(form.leadSettings.stageId ?? "");
    setDuplicateStrategy(form.leadSettings.duplicateStrategy);
    setHydrated(true);
  }, [formQuery.data, hydrated]);

  useEffect(() => {
    if (!activeSectionId) {
      setActiveSectionId(firstSectionId(layout) ?? undefined);
    }
  }, [layout, activeSectionId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const fieldMap = useMemo(
    () => new Map(fields.map((field) => [field.key, field])),
    [fields],
  );
  const stages =
    pipelines.data?.find((pipeline) => pipeline.id === pipelineId)?.stages ??
    pipelines.data?.[0]?.stages ??
    [];

  const selectedContent = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === "field") {
      return {
        kind: "field" as const,
        field: fieldMap.get(selection.fieldKey),
        nodeId: selection.nodeId,
      };
    }
    for (const section of layout) {
      for (const block of section.children) {
        if (block.id === selection.nodeId && block.type !== "row") {
          return { kind: block.type, node: block };
        }
        if (block.type === "row") {
          for (const column of block.columns) {
            for (const child of column.children) {
              if (child.id === selection.nodeId) {
                return { kind: child.type, node: child };
              }
            }
          }
        }
      }
    }
    return null;
  }, [selection, layout, fieldMap]);

  const selectionLabel = useMemo(() => {
    if (!selection) return undefined;
    if (selection.kind === "field") {
      return selectedContent?.kind === "field"
        ? selectedContent.field?.label || selection.fieldKey
        : selection.fieldKey;
    }
    if (selection.kind === "heading") return "Heading";
    if (selection.kind === "paragraph") return "Paragraph";
    if (selection.kind === "row") return "Row";
    if (selection.kind === "section") return "Section";
    return undefined;
  }, [selection, selectedContent]);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: name.trim(),
        description: description.trim() || undefined,
        allowedOrigins: allowedOrigins
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        submitRedirectUrl: submitRedirectUrl.trim() || undefined,
        successMessage: successMessage.trim() || undefined,
        style: { type: "inherit" as const },
        fields: fields.map((field, order) => ({ ...field, order })),
        layout,
        leadSettings: {
          createLead,
          pipelineId: pipelineId || undefined,
          stageId: stageId || undefined,
          duplicateStrategy,
        },
      };
      if (formId) return api!.updateForm(orgId, projectId, formId, body);
      return api!.createForm(orgId, projectId, body);
    },
    onSuccess: async (form) => {
      setError(undefined);
      await queryClient.invalidateQueries({
        queryKey: ["crm-forms", orgId, projectId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["crm-forms-stats", orgId, projectId],
      });
      if (!formId) {
        router.replace(
          `/org/${orgId}/project/${projectId}/crm/forms/${form.id}`,
        );
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: ["crm-form", orgId, projectId, formId],
      });
      setHydrated(false);
    },
    onError: (caught) =>
      setError(
        caught instanceof ApiError ? caught.message : "Could not save the form",
      ),
  });

  const publish = useMutation({
    mutationFn: () => api!.publishForm(orgId, projectId, formId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["crm-form", orgId, projectId, formId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["crm-forms", orgId, projectId],
      });
      setHydrated(false);
    },
    onError: (caught) =>
      setError(
        caught instanceof ApiError ? caught.message : "Could not publish",
      ),
  });

  const archive = useMutation({
    mutationFn: () => api!.archiveForm(orgId, projectId, formId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["crm-form", orgId, projectId, formId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["crm-forms", orgId, projectId],
      });
      setHydrated(false);
    },
    onError: (caught) =>
      setError(
        caught instanceof ApiError ? caught.message : "Could not archive",
      ),
  });

  function ensureActiveSection(): string {
    const existing =
      activeSectionId &&
      layout.some((section) => section.id === activeSectionId)
        ? activeSectionId
        : firstSectionId(layout);
    if (existing) return existing;
    const section = emptySection();
    setLayout([section]);
    setActiveSectionId(section.id);
    return section.id;
  }

  function addSection() {
    const section = emptySection();
    setLayout((current) => [...current, section]);
    setActiveSectionId(section.id);
    setSelection({ kind: "section", nodeId: section.id });
  }

  function addHeading() {
    const sectionId = ensureActiveSection();
    const node = emptyHeading("Heading", 2);
    setLayout((current) => appendToSection(current, sectionId, node));
    setSelection({ kind: "heading", nodeId: node.id });
  }

  function addParagraph() {
    const sectionId = ensureActiveSection();
    const node = emptyParagraph();
    setLayout((current) => appendToSection(current, sectionId, node));
    setSelection({ kind: "paragraph", nodeId: node.id });
  }

  function addField(type: CrmFormFieldType = "text", columnId?: string) {
    const field = { ...emptyField(fields.length), type };
    setFields((current) => [...current, field]);
    const node: FormContentNode = {
      type: "field",
      id: newId(),
      fieldKey: field.key,
    };
    if (columnId) {
      setLayout((current) => appendToColumn(current, columnId, node));
    } else {
      const sectionId = ensureActiveSection();
      setLayout((current) => appendToSection(current, sectionId, node));
    }
    setSelection({ kind: "field", fieldKey: field.key, nodeId: node.id });
  }

  function addRow(columnCount = 2) {
    const sectionId = ensureActiveSection();
    const row = emptyRow(columnCount);
    setLayout((current) => appendToSection(current, sectionId, row));
    setSelection({ kind: "row", nodeId: row.id });
  }

  function deleteSelected(nodeId: string, fieldKey?: string) {
    setLayout((current) => removeNode(current, nodeId));
    if (fieldKey) {
      setFields((current) =>
        current
          .filter((field) => field.key !== fieldKey)
          .map((field, order) => ({ ...field, order })),
      );
    }
    setSelection(undefined);
  }

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeData = active.data.current as
      | { type?: string; sectionId?: string; columnId?: string }
      | undefined;
    const overData = over.data.current as
      | { type?: string; sectionId?: string; columnId?: string }
      | undefined;

    if (activeData?.type === "section" && overData?.type === "section") {
      setLayout((current) =>
        reorderRootSections(current, String(active.id), String(over.id)),
      );
      return;
    }
    if (
      activeData?.type === "block" &&
      overData?.type === "block" &&
      activeData.sectionId &&
      activeData.sectionId === overData.sectionId
    ) {
      setLayout((current) =>
        reorderSectionChildren(
          current,
          activeData.sectionId!,
          String(active.id),
          String(over.id),
        ),
      );
      return;
    }
    if (
      activeData?.type === "content" &&
      overData?.type === "content" &&
      activeData.columnId &&
      activeData.columnId === overData.columnId
    ) {
      setLayout((current) =>
        reorderColumnChildren(
          current,
          activeData.columnId!,
          String(active.id),
          String(over.id),
        ),
      );
    }
  }

  if (formId && formQuery.isLoading && !hydrated) {
    return <p className="section-page text-muted">Loading form</p>;
  }
  if (formId && formQuery.error) {
    return (
      <div className="section-page">
        <Notice>{formQuery.error.message}</Notice>
      </div>
    );
  }

  const tabs: Array<{ value: Tab; label: string }> = [
    { value: "layout", label: "Layout" },
    { value: "preview", label: "Preview" },
    { value: "settings", label: "Settings" },
    { value: "implement", label: "Implement" },
    ...(formId
      ? [{ value: "submissions" as const, label: "Submissions" }]
      : []),
  ];

  return (
    <div className="section-builder">
      <div className="section-builder-header">
        <PageHeader
          eyebrow="CRM · Forms"
          title={formId ? name || "Edit form" : "New form"}
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() =>
                  router.push(`/org/${orgId}/project/${projectId}/crm/forms`)
                }
              >
                Back
              </Button>
              <Button
                disabled={save.isPending || name.trim().length < 2}
                onClick={() => save.mutate()}
              >
                {formId ? "Save" : "Create"}
              </Button>
              {formId ? (
                <>
                  <Button
                    variant="ghost"
                    disabled={publish.isPending}
                    onClick={() => publish.mutate()}
                  >
                    Publish
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={archive.isPending}
                    onClick={() => archive.mutate()}
                  >
                    Archive
                  </Button>
                </>
              ) : null}
            </div>
          }
        />
        {formQuery.data?.status ? (
          <p className="mb-4 text-sm text-muted">
            Status <span className="text-ink">{formQuery.data.status}</span> · v
            {formQuery.data.version}
          </p>
        ) : null}
        {error ? <p className="mb-4 text-sm text-magenta">{error}</p> : null}

        <TabSelect
          level={1}
          value={tab}
          onValueChange={(value) => setTab(value as Tab)}
          items={tabs}
        />
      </div>
      <div className="section-builder-body border-t border-line">
        {tab === "layout" ? (
          <div className="grid gap-0 lg:grid-cols-[16rem_minmax(0,1fr)_16rem] divide-x divide-line ">
            <aside className="grid h-fit gap-5 lg:p-4">
              <PaletteGroup label="Structure">
                <div className="grid grid-cols-2 gap-2">
                  <PaletteButton
                    icon={Plus}
                    label="Section"
                    onClick={addSection}
                  />
                </div>
              </PaletteGroup>
              <PaletteGroup label="Content">
                <div className="grid grid-cols-2 gap-2">
                  <PaletteButton
                    icon={Heading2}
                    label="Heading"
                    onClick={addHeading}
                  />
                  <PaletteButton
                    icon={TextIcon}
                    label="Paragraph"
                    onClick={addParagraph}
                  />
                </div>
              </PaletteGroup>
              <PaletteGroup label="Fields">
                <div className="grid grid-cols-2 gap-2">
                  {FIELD_TYPES.map((item) => (
                    <PaletteButton
                      key={item.type}
                      icon={item.icon}
                      label={item.label}
                      onClick={() => addField(item.type)}
                    />
                  ))}
                </div>
              </PaletteGroup>
            </aside>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            >
              <div className="grid gap-6 py-6 lg:px-6">
                <SortableContext
                  items={layout.map((section) => section.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {layout.map((section) => (
                    <SectionCanvas
                      key={section.id}
                      section={section}
                      fieldMap={fieldMap}
                      selectedId={selection?.nodeId}
                      onActivate={() => setActiveSectionId(section.id)}
                      onSelect={setSelection}
                      onDelete={deleteSelected}
                      onAddField={(columnId) => addField("text", columnId)}
                      onAddRow={() => {
                        setActiveSectionId(section.id);
                        addRow(2);
                      }}
                      onSetRowColumns={(rowId, count) =>
                        setLayout((current) =>
                          setRowColumns(current, rowId, count),
                        )
                      }
                      onDeleteSection={() => {
                        setLayout((current) => removeNode(current, section.id));
                        if (activeSectionId === section.id) {
                          setActiveSectionId(undefined);
                        }
                      }}
                    />
                  ))}
                </SortableContext>
                {!layout.length ? (
                  <div className="rounded-lg bg-panel px-6 py-10 text-center text-sm text-muted">
                    Add a section to start building.
                  </div>
                ) : null}
              </div>
              <DragOverlay>
                {activeId ? (
                  <div className="rounded-lg border border-accent bg-panel px-3 py-2 text-sm">
                    Moving block
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>

            <aside className="flex flex-col h-full gap-3 lg:p-4 bg-panel">
              <div className="flex flex-wrap h-fit items-baseline gap-2">
                <p className="text-xs tracking-wide text-muted uppercase">
                  Inspector
                </p>
                {selectionLabel ? (
                  <span className="text-xs text-accent">{selectionLabel}</span>
                ) : null}
              </div>
              <div className="h-fit">
                {selectedContent?.kind === "field" && selectedContent.field ? (
                  <FieldInspector
                    field={selectedContent.field}
                    onChange={(next) => {
                      setFields((current) =>
                        current.map((field) =>
                          field.key === selectedContent.field!.key
                            ? next
                            : field,
                        ),
                      );
                      if (next.key !== selectedContent.field!.key) {
                        setLayout((current) =>
                          renameFieldKey(
                            current,
                            selectedContent.field!.key,
                            next.key,
                          ),
                        );
                        setSelection({
                          kind: "field",
                          fieldKey: next.key,
                          nodeId: selection!.nodeId,
                        });
                      }
                    }}
                  />
                ) : selectedContent?.kind === "heading" &&
                  selectedContent.node?.type === "heading" ? (
                  <HeadingInspector
                    node={selectedContent.node}
                    onChange={(next) =>
                      setLayout((current) =>
                        updateContentNode(current, next.id, next),
                      )
                    }
                  />
                ) : selectedContent?.kind === "paragraph" &&
                  selectedContent.node?.type === "paragraph" ? (
                  <ParagraphInspector
                    node={selectedContent.node}
                    onChange={(next) =>
                      setLayout((current) =>
                        updateContentNode(current, next.id, next),
                      )
                    }
                  />
                ) : (
                  <p className="text-sm text-muted">
                    Select a block to edit its settings.
                  </p>
                )}
              </div>
            </aside>
          </div>
        ) : null}

        {tab !== "layout" ? (
          <div className="section-page">
            {tab === "preview" ? (
              <FormPreview
                layout={layout}
                fieldMap={fieldMap}
                successMessage={successMessage}
                message={previewMessage}
                onSubmit={(ok) =>
                  setPreviewMessage(
                    ok
                      ? successMessage || "Thanks — we received your message."
                      : "Fill required fields",
                  )
                }
              />
            ) : null}

            {tab === "settings" ? (
              <div className="mx-auto grid max-w-2xl gap-4">
                <TabSelect
                className=""
                  level={2}
                  value={settingsSection}
                  onValueChange={(value) =>
                    setSettingsSection(value as SettingsSection)
                  }
                  items={[
                    { value: "form", label: "Form" },
                    { value: "afterSubmit", label: "After submit" },
                    { value: "embedding", label: "Embedding" },
                    { value: "style", label: "Style" },
                    { value: "leads", label: "Leads" },
                  ]}
                />
                <section className="rounded-xl bg-panel p-4">
                  {settingsSection === "form" ? (
                    <div className="grid gap-3">
                      <Field label="Form name">
                        <Input
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                        />
                      </Field>
                      <Field label="Description">
                        <Textarea
                          value={description}
                          onChange={(event) =>
                            setDescription(event.target.value)
                          }
                        />
                      </Field>
                    </div>
                  ) : null}
                  {settingsSection === "afterSubmit" ? (
                    <div className="grid gap-3">
                      <Field label="Success message">
                        <Input
                          value={successMessage}
                          onChange={(event) =>
                            setSuccessMessage(event.target.value)
                          }
                        />
                      </Field>
                      <Field label="Redirect URL after submission">
                        <Input
                          value={submitRedirectUrl}
                          onChange={(event) =>
                            setSubmitRedirectUrl(event.target.value)
                          }
                          placeholder="https://www.example.com/thank-you"
                        />
                      </Field>
                    </div>
                  ) : null}
                  {settingsSection === "embedding" ? (
                    <div className="grid gap-3">
                      <Field label="Allowed origins (one per line)">
                        <Textarea
                          value={allowedOrigins}
                          onChange={(event) =>
                            setAllowedOrigins(event.target.value)
                          }
                          placeholder="https://www.example.com"
                        />
                      </Field>
                      <p className="text-xs text-muted">
                        Leave empty to allow any origin. Add origins to lock
                        submissions to those sites.
                      </p>
                    </div>
                  ) : null}
                  {settingsSection === "style" ? (
                    <div className="grid gap-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="radio" checked readOnly />
                        Inherit website styles
                      </label>
                      <p className="text-xs text-muted">
                        Styled themes are coming later.
                      </p>
                    </div>
                  ) : null}
                  {settingsSection === "leads" ? (
                    <div className="grid gap-3">
                      <CheckboxField
                        label="Create or attach a lead"
                        checked={createLead}
                        onCheckedChange={setCreateLead}
                      />
                      <Field label="Duplicate strategy">
                        <Select
                          value={duplicateStrategy}
                          onValueChange={(value) =>
                            setDuplicateStrategy(value as CrmDuplicateStrategy)
                          }
                          options={STRATEGY_LABELS.map((strategy) => ({
                            value: strategy.id,
                            label: strategy.label,
                          }))}
                        />
                      </Field>
                      <Field label="Pipeline">
                        <Select
                          value={pipelineId}
                          onValueChange={(nextPipelineId) => {
                            const pipeline = pipelines.data?.find(
                              (item) => item.id === nextPipelineId,
                            );
                            const stage = pipeline?.stages
                              .slice()
                              .sort((a, b) => a.order - b.order)[0];
                            setPipelineId(nextPipelineId);
                            setStageId(stage?.id ?? "");
                          }}
                          options={[
                            { value: "", label: "Default pipeline" },
                            ...(pipelines.data?.map((pipeline) => ({
                              value: pipeline.id,
                              label: pipeline.name,
                            })) ?? []),
                          ]}
                        />
                      </Field>
                      <Field label="Stage">
                        <Select
                          value={stageId}
                          onValueChange={setStageId}
                          options={[
                            { value: "", label: "First stage" },
                            ...stages.map((stage) => ({
                              value: stage.id,
                              label: stage.name,
                            })),
                          ]}
                        />
                      </Field>
                    </div>
                  ) : null}
                </section>
              </div>
            ) : null}

            {tab === "implement" ? (
              <ImplementPanel
                formId={formId}
                published={formQuery.data?.status === "published"}
                name={name || "Untitled form"}
                layout={layout}
                fields={fields}
                successMessage={successMessage}
                submitRedirectUrl={submitRedirectUrl}
                source={implementSource}
                onSourceChange={setImplementSource}
                integration={integration.data}
                loading={integration.isLoading}
                error={integration.error?.message}
              />
            ) : null}

            {tab === "submissions" && formQuery.data ? (
              <div className="grid gap-3">
                {submissions.isLoading ? (
                  <p className="text-muted">Loading submissions</p>
                ) : null}
                {submissions.error ? (
                  <Notice>{submissions.error.message}</Notice>
                ) : null}
                {submissions.data?.data.map((submission) => (
                  <article
                    key={submission.id}
                    className="rounded-xl bg-panel p-3 text-sm"
                  >
                    <p className="font-medium">
                      {submission.formSlug} · v{submission.formVersion}
                    </p>
                    <p className="text-muted">{submission.createdAt}</p>
                    <pre className="mt-2 overflow-x-auto rounded-xl bg-canvas p-3 text-xs">
                      {JSON.stringify(submission.payload, null, 2)}
                    </pre>
                  </article>
                ))}
                {submissions.data && !submissions.data.data.length ? (
                  <p className="text-muted">No submissions yet</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PaletteGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      {children}
    </div>
  );
}

function PaletteButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Type;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col w-full items-center gap-2 rounded-lg bg-panel px-3 py-4 text-left text-sm text-ink transition hover:bg-panel-2"
    >
      <Icon size={14} className="text-accent" />
      {label}
    </button>
  );
}

function SettingsCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-panel p-4">
      <h2 className="mb-3 text-xs tracking-wide text-muted uppercase">
        {title}
      </h2>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

function SoftAction({
  children,
  className,
  onClick,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-xs text-muted transition hover:text-accent",
        className,
      )}
    >
      {children}
    </button>
  );
}

function FieldInspector({
  field,
  onChange,
}: {
  field: CrmFormField;
  onChange: (field: CrmFormField) => void;
}) {
  return (
    <div className="grid gap-3">
      <Field label="Key">
        <Input
          value={field.key}
          onChange={(event) => onChange({ ...field, key: event.target.value })}
        />
      </Field>
      <Field label="Label">
        <Input
          value={field.label}
          onChange={(event) =>
            onChange({ ...field, label: event.target.value })
          }
        />
      </Field>
      <Field label="Type">
        <Select
          value={field.type}
          onValueChange={(value) =>
            onChange({ ...field, type: value as CrmFormFieldType })
          }
          options={FIELD_TYPES.map((item) => ({
            value: item.type,
            label: item.label,
          }))}
        />
      </Field>
      <Field label="Maps to">
        <Select
          value={field.mapsTo ?? ""}
          onValueChange={(value) =>
            onChange({
              ...field,
              mapsTo: (value as CrmFormMapsTo | "") || undefined,
            })
          }
          options={MAPS_TO.map((value) => ({
            value,
            label: value || "None",
          }))}
        />
      </Field>
      {field.type === "select" ? (
        <Field label="Options (comma separated)">
          <Input
            value={(field.options ?? []).join(", ")}
            onChange={(event) =>
              onChange({
                ...field,
                options: event.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean),
              })
            }
          />
        </Field>
      ) : null}
      <CheckboxField
        label="Required"
        checked={field.required}
        onCheckedChange={(required) => onChange({ ...field, required })}
      />
    </div>
  );
}

function HeadingInspector({
  node,
  onChange,
}: {
  node: Extract<FormContentNode, { type: "heading" }>;
  onChange: (node: Extract<FormContentNode, { type: "heading" }>) => void;
}) {
  return (
    <div className="grid gap-3">
      <Field label="Text">
        <Input
          value={node.text}
          onChange={(event) => onChange({ ...node, text: event.target.value })}
        />
      </Field>
      <Field label="HTML tag">
        <Select
          value={String(node.level)}
          onValueChange={(value) =>
            onChange({ ...node, level: Number(value) as FormHeadingLevel })
          }
          options={[1, 2, 3, 4, 5, 6].map((level) => ({
            value: String(level),
            label: `h${level}`,
          }))}
        />
      </Field>
    </div>
  );
}

function ParagraphInspector({
  node,
  onChange,
}: {
  node: Extract<FormContentNode, { type: "paragraph" }>;
  onChange: (node: Extract<FormContentNode, { type: "paragraph" }>) => void;
}) {
  return (
    <Field label="Text">
      <Textarea
        value={node.text}
        onChange={(event) => onChange({ ...node, text: event.target.value })}
      />
    </Field>
  );
}

function SectionCanvas({
  section,
  fieldMap,
  selectedId,
  onActivate,
  onSelect,
  onDelete,
  onAddField,
  onAddRow,
  onSetRowColumns,
  onDeleteSection,
}: {
  section: FormLayoutNode;
  fieldMap: Map<string, CrmFormField>;
  selectedId?: string;
  onActivate: () => void;
  onSelect: (selection: Selection) => void;
  onDelete: (nodeId: string, fieldKey?: string) => void;
  onAddField: (columnId?: string) => void;
  onAddRow: () => void;
  onSetRowColumns: (rowId: string, count: number) => void;
  onDeleteSection: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: section.id,
    data: { type: "section" },
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <section
      ref={setNodeRef}
      style={style}
      onClick={onActivate}
      className={cn(isDragging && "opacity-60")}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} /> Section
        </button>
        <SoftAction onClick={onDeleteSection} aria-label="Delete section">
          <Trash2 size={14} />
        </SoftAction>
      </div>
      <SortableContext
        items={section.children.map((child) => child.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="grid gap-2">
          {section.children.map((block) =>
            block.type === "row" ? (
              <RowBlock
                key={block.id}
                block={block}
                sectionId={section.id}
                fieldMap={fieldMap}
                selectedId={selectedId}
                onSelect={onSelect}
                onDelete={onDelete}
                onAddField={onAddField}
                onSetRowColumns={onSetRowColumns}
              />
            ) : (
              <ContentBlock
                key={block.id}
                block={block}
                sectionId={section.id}
                fieldMap={fieldMap}
                selected={selectedId === block.id}
                onSelect={onSelect}
                onDelete={onDelete}
              />
            ),
          )}
        </div>
      </SortableContext>
      <div className="mt-2 flex flex-wrap gap-3">
        <SoftAction onClick={() => onAddField()}>
          <Plus size={14} /> Add field
        </SoftAction>
        <SoftAction onClick={onAddRow}>Add 2-column row</SoftAction>
      </div>
    </section>
  );
}

function RowBlock({
  block,
  sectionId,
  fieldMap,
  selectedId,
  onSelect,
  onDelete,
  onAddField,
  onSetRowColumns,
}: {
  block: Extract<FormBlockNode, { type: "row" }>;
  sectionId: string;
  fieldMap: Map<string, CrmFormField>;
  selectedId?: string;
  onSelect: (selection: Selection) => void;
  onDelete: (nodeId: string, fieldKey?: string) => void;
  onAddField: (columnId?: string) => void;
  onSetRowColumns: (rowId: string, count: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
    data: { type: "block", sectionId },
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const selected = selectedId === block.id;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-lg border p-2",
        selected ? "border-accent bg-panel" : "border-transparent",
        isDragging && "opacity-60",
      )}
      onClick={(event) => {
        event.stopPropagation();
        onSelect({ kind: "row", nodeId: block.id });
      }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <button
          type="button"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-muted uppercase"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={12} /> Row
        </button>
        <div className="flex items-center gap-2">
          <Select
            className="w-28"
            size="sm"
            value={String(block.columns.length)}
            onValueChange={(value) => onSetRowColumns(block.id, Number(value))}
            options={[
              { value: "1", label: "1 col" },
              { value: "2", label: "2 col" },
              { value: "3", label: "3 col" },
              { value: "4", label: "4 col" },
            ]}
          />
          <SoftAction
            onClick={() => onDelete(block.id)}
            aria-label="Delete row"
          >
            <Trash2 size={12} />
          </SoftAction>
        </div>
      </div>
      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns: `repeat(${block.columns.length}, minmax(0, 1fr))`,
        }}
      >
        {block.columns.map((column) => (
          <ColumnDrop
            key={column.id}
            columnId={column.id}
            childrenNodes={column.children}
            fieldMap={fieldMap}
            selectedId={selectedId}
            onSelect={onSelect}
            onDelete={onDelete}
            onAddField={() => onAddField(column.id)}
          />
        ))}
      </div>
    </div>
  );
}

function ColumnDrop({
  columnId,
  childrenNodes,
  fieldMap,
  selectedId,
  onSelect,
  onDelete,
  onAddField,
}: {
  columnId: string;
  childrenNodes: FormContentNode[];
  fieldMap: Map<string, CrmFormField>;
  selectedId?: string;
  onSelect: (selection: Selection) => void;
  onDelete: (nodeId: string, fieldKey?: string) => void;
  onAddField: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${columnId}`,
    data: { type: "column", columnId },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn("min-h-16 p-0.5", isOver && "rounded-lg bg-panel-2")}
    >
      <SortableContext
        items={childrenNodes.map((node) => node.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="grid gap-2">
          {childrenNodes.map((child) => (
            <ContentBlock
              key={child.id}
              block={child}
              columnId={columnId}
              fieldMap={fieldMap}
              selected={selectedId === child.id}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
      <SoftAction
        className="mt-1 w-full justify-start py-1.5"
        onClick={onAddField}
      >
        {childrenNodes.length ? (
          <>
            <Plus size={12} /> Field
          </>
        ) : (
          <>
            <Plus size={12} /> Add field
          </>
        )}
      </SoftAction>
    </div>
  );
}

function ContentBlock({
  block,
  sectionId,
  columnId,
  fieldMap,
  selected,
  onSelect,
  onDelete,
}: {
  block: FormContentNode;
  sectionId?: string;
  columnId?: string;
  fieldMap: Map<string, CrmFormField>;
  selected: boolean;
  onSelect: (selection: Selection) => void;
  onDelete: (nodeId: string, fieldKey?: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
    data: columnId
      ? { type: "content", columnId }
      : { type: "block", sectionId },
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const field =
    block.type === "field" ? fieldMap.get(block.fieldKey) : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-start gap-2 rounded-lg border bg-panel px-3 py-2.5 text-sm transition",
        selected ? "border-accent" : "border-transparent hover:bg-panel-2",
        isDragging && "opacity-60",
      )}
      onClick={(event) => {
        event.stopPropagation();
        if (block.type === "field") {
          onSelect({
            kind: "field",
            fieldKey: block.fieldKey,
            nodeId: block.id,
          });
        } else if (block.type === "heading") {
          onSelect({ kind: "heading", nodeId: block.id });
        } else {
          onSelect({ kind: "paragraph", nodeId: block.id });
        }
      }}
    >
      <button
        type="button"
        className="mt-0.5 text-muted"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </button>
      <div className="min-w-0 flex-1">
        {block.type === "heading" ? (
          <>
            <p className="font-medium">{block.text || "Heading"}</p>
            <p className="text-xs text-muted">heading · h{block.level}</p>
          </>
        ) : null}
        {block.type === "paragraph" ? (
          <>
            <p className="line-clamp-2">{block.text || "Paragraph"}</p>
            <p className="text-xs text-muted">paragraph</p>
          </>
        ) : null}
        {block.type === "field" ? (
          <>
            <p className="font-medium">{field?.label ?? block.fieldKey}</p>
            <p className="text-xs text-muted">
              {field?.type ?? "field"}
              {field?.required ? " · required" : ""}
            </p>
          </>
        ) : null}
      </div>
      <SoftAction
        onClick={() =>
          onDelete(
            block.id,
            block.type === "field" ? block.fieldKey : undefined,
          )
        }
        aria-label="Delete block"
      >
        <Trash2 size={12} />
      </SoftAction>
    </div>
  );
}

function FormPreview({
  layout,
  fieldMap,
  successMessage,
  message,
  onSubmit,
}: {
  layout: FormLayoutNode[];
  fieldMap: Map<string, CrmFormField>;
  successMessage: string;
  message?: string;
  onSubmit: (ok: boolean) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});

  function renderContent(node: FormContentNode) {
    if (node.type === "heading") {
      const Tag = `h${node.level}` as keyof React.JSX.IntrinsicElements;
      return (
        <Tag key={node.id} className="font-display text-4xl leading-tight">
          {node.text}
        </Tag>
      );
    }
    if (node.type === "paragraph") {
      return (
        <p key={node.id} className="text-sm text-muted">
          {node.text}
        </p>
      );
    }
    const field = fieldMap.get(node.fieldKey);
    if (!field) return null;
    return (
      <label key={node.id} className="grid gap-1.5 text-sm">
        <span>
          {field.label}
          {field.required ? " *" : ""}
        </span>
        {field.type === "textarea" ? (
          <Textarea
            value={values[field.key] ?? ""}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                [field.key]: event.target.value,
              }))
            }
            placeholder="Enter value"
          />
        ) : field.type === "select" ? (
          <Select
            value={values[field.key] ?? ""}
            onValueChange={(value) =>
              setValues((current) => ({ ...current, [field.key]: value }))
            }
            placeholder="Select"
            options={[
              { value: "", label: "Select" },
              ...(field.options ?? []).map((option) => ({
                value: option,
                label: option,
              })),
            ]}
          />
        ) : field.type === "checkbox" ? (
          <Checkbox
            checked={values[field.key] === "true"}
            onCheckedChange={(checked) =>
              setValues((current) => ({
                ...current,
                [field.key]: checked ? "true" : "",
              }))
            }
            aria-label={field.label}
          />
        ) : (
          <Input
            type={
              field.type === "email"
                ? "email"
                : field.type === "phone"
                  ? "tel"
                  : field.type === "number"
                    ? "number"
                    : "text"
            }
            value={values[field.key] ?? ""}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                [field.key]: event.target.value,
              }))
            }
            placeholder={
              field.mapsTo === "fullName"
                ? "Jane Cooper"
                : field.mapsTo === "email"
                  ? "jane@company.com"
                  : "Enter value"
            }
          />
        )}
      </label>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-xl bg-panel p-5">
      <div className="grid gap-4">
        {layout.map((section) => (
          <div key={section.id} className="grid gap-4">
            {section.children.map((block) =>
              block.type === "row" ? (
                <div
                  key={block.id}
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: `repeat(${block.columns.length}, minmax(0, 1fr))`,
                  }}
                >
                  {block.columns.map((column) => (
                    <div key={column.id} className="grid gap-3">
                      {column.children.map((child) => renderContent(child))}
                    </div>
                  ))}
                </div>
              ) : (
                renderContent(block)
              ),
            )}
          </div>
        ))}
        {message ? <p className="text-sm text-muted">{message}</p> : null}
        <Button
          onClick={() => {
            const required = [...fieldMap.values()].filter(
              (field) => field.required,
            );
            const ok = required.every(
              (field) =>
                Boolean(values[field.key]?.trim()) || field.type === "checkbox",
            );
            onSubmit(ok);
            if (ok && successMessage) {
              // message already set by parent
            }
          }}
        >
          Submit form
        </Button>
      </div>
    </div>
  );
}

function ImplementPanel({
  formId,
  published,
  name,
  layout,
  fields,
  successMessage,
  submitRedirectUrl,
  source,
  onSourceChange,
  integration,
  loading,
  error,
}: {
  formId?: string;
  published: boolean;
  name: string;
  layout: FormLayoutNode[];
  fields: CrmFormField[];
  successMessage: string;
  submitRedirectUrl: string;
  source: ImplementSource;
  onSourceChange: (source: ImplementSource) => void;
  integration?: {
    formUrl: string;
    schemaUrl: string;
    submitUrl: string;
    embedScriptUrl: string;
    samplePayload: Record<string, unknown>;
    embedSnippet: string;
  };
  loading: boolean;
  error?: string;
}) {
  if (!formId) {
    return (
      <Notice>
        Create the form first. Implement uses the saved form API endpoint for
        schema and submit.
      </Notice>
    );
  }

  const headings = layout.flatMap((section) =>
    section.children.flatMap((block) => {
      if (block.type === "heading") return [block];
      if (block.type === "row") {
        return block.columns.flatMap((column) =>
          column.children.filter(
            (child): child is Extract<FormContentNode, { type: "heading" }> =>
              child.type === "heading",
          ),
        );
      }
      return [];
    }),
  );
  const paragraphs = layout.flatMap((section) =>
    section.children.flatMap((block) => {
      if (block.type === "paragraph") return [block];
      if (block.type === "row") {
        return block.columns.flatMap((column) =>
          column.children.filter(
            (child): child is Extract<FormContentNode, { type: "paragraph" }> =>
              child.type === "paragraph",
          ),
        );
      }
      return [];
    }),
  );

  const formUrl = integration?.formUrl ?? integration?.schemaUrl;
  const agentPrompt = [
    `Integrate the Figics CRM form "${name}" using its public API endpoint.`,
    published
      ? "The form is published and ready for public requests."
      : "Publish the form before using the public URL in production.",
    formUrl
      ? `Form URL (GET schema, POST submit): ${formUrl}`
      : "Form URL: create the form and open Implement again to load the endpoint.",
    'Request body must be JSON: { "payload": { ...fieldKeys }, "sourceMeta": { "pageUrl": "...", "referrer": "..." } }.',
    integration?.embedScriptUrl
      ? `Or drop in the embed script: ${integration.embedSnippet.replace(/\n/g, " ")}`
      : "",
    headings.length
      ? `Headings: ${headings.map((item) => `h${item.level} "${item.text}"`).join("; ")}`
      : "",
    paragraphs.length
      ? `Paragraphs: ${paragraphs.map((item) => `"${item.text}"`).join("; ")}`
      : "",
    `Fields: ${fields
      .map(
        (field) =>
          `${field.key} (${field.type}${field.required ? ", required" : ""}${field.mapsTo ? `, mapsTo ${field.mapsTo}` : ""})`,
      )
      .join("; ")}`,
    successMessage ? `On success show: ${successMessage}` : "",
    submitRedirectUrl ? `Or redirect to: ${submitRedirectUrl}` : "",
    "Build the UI to match the layout, then POST to the same form URL. Do not invent a different endpoint.",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="mx-auto grid grid-cols-2 max-w-5xl gap-4">
      <SettingsCard title="API endpoint">
        <p className="text-sm text-muted">
          One public URL: GET returns the schema, POST submits leads.
        </p>
        {!published ? (
          <p className="text-sm text-muted">
            Public URLs work after you publish the form.
          </p>
        ) : null}
        {loading ? (
          <p className="text-muted">Loading endpoint details</p>
        ) : null}
        {error ? <Notice>{error}</Notice> : null}
        {integration && formUrl ? (
          <>
            <Field label="Form URL">
              <Input readOnly value={formUrl} />
            </Field>
            <Field label="JSON body (POST)">
              <Textarea
                readOnly
                rows={8}
                value={JSON.stringify(
                  {
                    payload: integration.samplePayload,
                    sourceMeta: {
                      pageUrl: "https://example.com",
                      referrer: "",
                    },
                  },
                  null,
                  2,
                )}
              />
            </Field>
          </>
        ) : null}
      </SettingsCard>

      <SettingsCard title="Implementation source">
        <TabSelect
          level={2}
          value={source}
          onValueChange={(value) => onSourceChange(value as ImplementSource)}
          items={[
            { value: "manual", label: "Manual" },
            { value: "agent", label: "AI agent" },
          ]}
        />
        {source === "manual" ? (
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>Publish the form when you are ready for public traffic.</li>
            <li>
              Set allowed origins in Settings if you want to lock submissions to
              specific sites.
            </li>
            <li>GET the form URL to read field definitions and layout.</li>
            <li>
              POST to the same URL with `payload` and optional `sourceMeta`.
            </li>
            <li>
              Show the success message or follow the redirect URL from Settings.
            </li>
            <li>
              Optional: paste the short embed script tag into any page.
            </li>
          </ol>
        ) : (
          <div className="grid gap-3">
            <p className="text-sm text-muted">
              The agent integrates with this form&apos;s API endpoint. It does
              not replace the API.
            </p>
            <Field label="Prompt">
              <Textarea readOnly rows={14} value={agentPrompt} />
            </Field>
            <Button
              variant="ghost"
              onClick={() => navigator.clipboard.writeText(agentPrompt)}
              disabled={!integration}
            >
              Copy prompt
            </Button>
          </div>
        )}
        {source === "manual" && integration ? (
          <>
            <Field label="Embed snippet">
              <Textarea readOnly rows={8} value={integration.embedSnippet} />
            </Field>
            <Button
              variant="ghost"
              onClick={() =>
                navigator.clipboard.writeText(integration.embedSnippet)
              }
            >
              Copy snippet
            </Button>
          </>
        ) : null}
      </SettingsCard>
    </div>
  );
}
