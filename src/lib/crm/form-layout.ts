import type {
  CrmFormField,
  FormBlockNode,
  FormContentNode,
  FormHeadingLevel,
  FormLayoutColumn,
  FormLayoutNode,
} from '@/lib/api/types';

export function newId() {
  return crypto.randomUUID();
}

export function defaultFields(): CrmFormField[] {
  return [
    { key: 'full_name', label: 'Full name', type: 'text', required: true, mapsTo: 'fullName', order: 0 },
    { key: 'email', label: 'Email', type: 'email', required: true, mapsTo: 'email', order: 1 },
  ];
}

export function emptyHeading(text = 'Heading', level: FormHeadingLevel = 2): Extract<FormContentNode, { type: 'heading' }> {
  return { type: 'heading', id: newId(), text, level };
}

export function emptyParagraph(text = 'Add supporting copy for this form.'): Extract<FormContentNode, { type: 'paragraph' }> {
  return { type: 'paragraph', id: newId(), text };
}

export function emptyField(order: number): CrmFormField {
  return {
    key: `field_${order + 1}_${newId().slice(0, 6)}`,
    label: `Field ${order + 1}`,
    type: 'text',
    required: false,
    order,
  };
}

export function emptyRow(columnCount = 2): Extract<FormBlockNode, { type: 'row' }> {
  const widths =
    columnCount === 3 ? [4, 4, 4] : columnCount === 4 ? [3, 3, 3, 3] : columnCount === 1 ? [12] : [6, 6];
  return {
    type: 'row',
    id: newId(),
    columns: widths.map((width) => ({ id: newId(), width, children: [] })),
  };
}

export function emptySection(): FormLayoutNode {
  return {
    type: 'section',
    id: newId(),
    children: [],
  };
}

export function layoutFromFields(fields: CrmFormField[]): FormLayoutNode[] {
  return [
    {
      type: 'section',
      id: newId(),
      children: [
        emptyHeading('Heading', 2),
        emptyParagraph('Tell us about your team and we will follow up within one business day.'),
        ...fields.map((field) => ({
          type: 'field' as const,
          id: newId(),
          fieldKey: field.key,
        })),
      ],
    },
  ];
}

export function ensureLayout(layout: FormLayoutNode[] | undefined, fields: CrmFormField[]): FormLayoutNode[] {
  if (layout?.length) return normalizeLayout(layout);
  return layoutFromFields(fields);
}

/** Accept new shape and legacy `{ section, columns }` trees from older saves. */
export function normalizeLayout(layout: unknown): FormLayoutNode[] {
  if (!Array.isArray(layout) || !layout.length) return [];
  return layout.map((node) => normalizeSection(node)).filter(Boolean) as FormLayoutNode[];
}

function normalizeSection(node: unknown): FormLayoutNode | null {
  if (!node || typeof node !== 'object') return null;
  const item = node as Record<string, unknown>;
  if (item.type !== 'section') return null;

  if (Array.isArray(item.children)) {
    return {
      type: 'section',
      id: String(item.id ?? newId()),
      children: item.children.map((child) => normalizeBlock(child)).filter(Boolean) as FormBlockNode[],
    };
  }

  const columns = Array.isArray(item.columns) ? (item.columns as unknown[]) : [];
  if (columns.length <= 1) {
    const only = columns[0] as Record<string, unknown> | undefined;
    const kids = Array.isArray(only?.children) ? only.children : [];
    return {
      type: 'section',
      id: String(item.id ?? newId()),
      children: kids.map((child) => normalizeContentOrPromote(child)).filter(Boolean) as FormBlockNode[],
    };
  }

  return {
    type: 'section',
    id: String(item.id ?? newId()),
    children: [
      {
        type: 'row',
        id: newId(),
        columns: columns.map((column) => normalizeColumn(column)).filter(Boolean) as FormLayoutColumn[],
      },
    ],
  };
}

function normalizeBlock(node: unknown): FormBlockNode | null {
  if (!node || typeof node !== 'object') return null;
  const item = node as Record<string, unknown>;
  if (item.type === 'row') {
    const columns = Array.isArray(item.columns) ? item.columns : [];
    return {
      type: 'row',
      id: String(item.id ?? newId()),
      columns: columns.map((column) => normalizeColumn(column)).filter(Boolean) as FormLayoutColumn[],
    };
  }
  return normalizeContent(node);
}

function normalizeContentOrPromote(node: unknown): FormBlockNode | null {
  if (!node || typeof node !== 'object') return null;
  const item = node as Record<string, unknown>;
  if (item.type === 'section') {
    // Nested legacy section → flatten children into a row if multi-column, else flatten
    const nested = normalizeSection(item);
    if (!nested) return null;
    if (nested.children.length === 1 && nested.children[0].type === 'row') {
      return nested.children[0];
    }
    return {
      type: 'row',
      id: newId(),
      columns: [{ id: newId(), width: 12, children: nested.children.filter(isContent) }],
    };
  }
  return normalizeBlock(node);
}

function normalizeColumn(node: unknown): FormLayoutColumn | null {
  if (!node || typeof node !== 'object') return null;
  const col = node as Record<string, unknown>;
  const width = Number(col.width ?? 12);
  const children = Array.isArray(col.children) ? col.children : [];
  return {
    id: String(col.id ?? newId()),
    width: Number.isFinite(width) && width > 0 && width <= 12 ? width : 12,
    children: children.map((child) => normalizeContent(child)).filter(Boolean) as FormContentNode[],
  };
}

function normalizeContent(node: unknown): FormContentNode | null {
  if (!node || typeof node !== 'object') return null;
  const item = node as Record<string, unknown>;
  if (item.type === 'heading') {
    const level = Number(item.level ?? 2);
    return {
      type: 'heading',
      id: String(item.id ?? newId()),
      text: String(item.text ?? 'Heading'),
      level: (level >= 1 && level <= 6 ? level : 2) as FormHeadingLevel,
    };
  }
  if (item.type === 'paragraph') {
    return {
      type: 'paragraph',
      id: String(item.id ?? newId()),
      text: String(item.text ?? ''),
    };
  }
  if (item.type === 'field') {
    return {
      type: 'field',
      id: String(item.id ?? newId()),
      fieldKey: String(item.fieldKey ?? ''),
    };
  }
  return null;
}

function isContent(node: FormBlockNode): node is FormContentNode {
  return node.type === 'heading' || node.type === 'paragraph' || node.type === 'field';
}

export function collectFieldKeys(layout: FormLayoutNode[]): string[] {
  const keys: string[] = [];
  const walkContent = (nodes: FormContentNode[]) => {
    for (const node of nodes) {
      if (node.type === 'field') keys.push(node.fieldKey);
    }
  };
  for (const section of layout) {
    for (const child of section.children) {
      if (child.type === 'field') keys.push(child.fieldKey);
      else if (child.type === 'row') {
        for (const column of child.columns) walkContent(column.children);
      }
    }
  }
  return keys;
}

export function findNode(
  layout: FormLayoutNode[],
  nodeId: string,
):
  | { kind: 'section'; section: FormLayoutNode }
  | { kind: 'block'; sectionId: string; block: FormBlockNode }
  | { kind: 'column'; sectionId: string; rowId: string; column: FormLayoutColumn }
  | { kind: 'content'; sectionId: string; rowId?: string; columnId?: string; content: FormContentNode }
  | null {
  for (const section of layout) {
    if (section.id === nodeId) return { kind: 'section', section };
    for (const block of section.children) {
      if (block.id === nodeId) return { kind: 'block', sectionId: section.id, block };
      if (block.type === 'heading' || block.type === 'paragraph' || block.type === 'field') {
        if (block.id === nodeId) {
          return { kind: 'content', sectionId: section.id, content: block };
        }
      }
      if (block.type === 'row') {
        for (const column of block.columns) {
          if (column.id === nodeId) {
            return { kind: 'column', sectionId: section.id, rowId: block.id, column };
          }
          for (const content of column.children) {
            if (content.id === nodeId) {
              return {
                kind: 'content',
                sectionId: section.id,
                rowId: block.id,
                columnId: column.id,
                content,
              };
            }
          }
        }
      }
    }
  }
  return null;
}

export function removeNode(layout: FormLayoutNode[], nodeId: string): FormLayoutNode[] {
  return layout
    .filter((section) => section.id !== nodeId)
    .map((section) => ({
      ...section,
      children: section.children
        .filter((block) => block.id !== nodeId)
        .map((block) => {
          if (block.type !== 'row') return block;
          return {
            ...block,
            columns: block.columns.map((column) => ({
              ...column,
              children: column.children.filter((child) => child.id !== nodeId),
            })),
          };
        }),
    }));
}

export function updateSectionChildren(
  layout: FormLayoutNode[],
  sectionId: string,
  children: FormBlockNode[],
): FormLayoutNode[] {
  return layout.map((section) => (section.id === sectionId ? { ...section, children } : section));
}

export function updateColumnChildren(
  layout: FormLayoutNode[],
  columnId: string,
  children: FormContentNode[],
): FormLayoutNode[] {
  return layout.map((section) => ({
    ...section,
    children: section.children.map((block) => {
      if (block.type !== 'row') return block;
      return {
        ...block,
        columns: block.columns.map((column) =>
          column.id === columnId ? { ...column, children } : column,
        ),
      };
    }),
  }));
}

export function appendToSection(
  layout: FormLayoutNode[],
  sectionId: string,
  block: FormBlockNode,
): FormLayoutNode[] {
  return layout.map((section) =>
    section.id === sectionId ? { ...section, children: [...section.children, block] } : section,
  );
}

export function appendToColumn(
  layout: FormLayoutNode[],
  columnId: string,
  content: FormContentNode,
): FormLayoutNode[] {
  return updateColumnChildren(
    layout,
    columnId,
    (findNode(layout, columnId)?.kind === 'column'
      ? (findNode(layout, columnId) as { kind: 'column'; column: FormLayoutColumn }).column.children
      : []
    ).concat(content),
  );
}

export function reorderSectionChildren(
  layout: FormLayoutNode[],
  sectionId: string,
  activeId: string,
  overId: string,
): FormLayoutNode[] {
  const section = layout.find((item) => item.id === sectionId);
  if (!section) return layout;
  const children = [...section.children];
  const oldIndex = children.findIndex((item) => item.id === activeId);
  const newIndex = children.findIndex((item) => item.id === overId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return layout;
  const [moved] = children.splice(oldIndex, 1);
  children.splice(newIndex, 0, moved);
  return updateSectionChildren(layout, sectionId, children);
}

export function reorderColumnChildren(
  layout: FormLayoutNode[],
  columnId: string,
  activeId: string,
  overId: string,
): FormLayoutNode[] {
  const found = findNode(layout, columnId);
  if (found?.kind !== 'column') return layout;
  const children = [...found.column.children];
  const oldIndex = children.findIndex((item) => item.id === activeId);
  const newIndex = children.findIndex((item) => item.id === overId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return layout;
  const [moved] = children.splice(oldIndex, 1);
  children.splice(newIndex, 0, moved);
  return updateColumnChildren(layout, columnId, children);
}

export function reorderRootSections(layout: FormLayoutNode[], activeId: string, overId: string) {
  const oldIndex = layout.findIndex((node) => node.id === activeId);
  const newIndex = layout.findIndex((node) => node.id === overId);
  if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return layout;
  const next = [...layout];
  const [moved] = next.splice(oldIndex, 1);
  next.splice(newIndex, 0, moved);
  return next;
}

export function setRowColumns(
  layout: FormLayoutNode[],
  rowId: string,
  columnCount: number,
): FormLayoutNode[] {
  const widths =
    columnCount === 3 ? [4, 4, 4] : columnCount === 4 ? [3, 3, 3, 3] : columnCount === 1 ? [12] : [6, 6];
  return layout.map((section) => ({
    ...section,
    children: section.children.map((block) => {
      if (block.type !== 'row' || block.id !== rowId) return block;
      const existing = block.columns;
      const nextColumns: FormLayoutColumn[] = widths.map((width, index) => {
        const prior = existing[index];
        return prior ? { ...prior, width } : { id: newId(), width, children: [] };
      });
      if (existing.length > widths.length) {
        const overflow = existing.slice(widths.length).flatMap((column) => column.children);
        nextColumns[nextColumns.length - 1] = {
          ...nextColumns[nextColumns.length - 1],
          children: [...nextColumns[nextColumns.length - 1].children, ...overflow],
        };
      }
      return { ...block, columns: nextColumns };
    }),
  }));
}

export function renameFieldKey(layout: FormLayoutNode[], from: string, to: string): FormLayoutNode[] {
  const mapContent = (nodes: FormContentNode[]): FormContentNode[] =>
    nodes.map((node) =>
      node.type === 'field' && node.fieldKey === from ? { ...node, fieldKey: to } : node,
    );
  return layout.map((section) => ({
    ...section,
    children: section.children.map((block) => {
      if (block.type === 'field' && block.fieldKey === from) return { ...block, fieldKey: to };
      if (block.type === 'row') {
        return {
          ...block,
          columns: block.columns.map((column) => ({
            ...column,
            children: mapContent(column.children),
          })),
        };
      }
      return block;
    }),
  }));
}

export function updateContentNode(
  layout: FormLayoutNode[],
  nodeId: string,
  next: FormContentNode,
): FormLayoutNode[] {
  return layout.map((section) => ({
    ...section,
    children: section.children.map((block) => {
      if (block.id === nodeId && block.type !== 'row') return next;
      if (block.type !== 'row') return block;
      return {
        ...block,
        columns: block.columns.map((column) => ({
          ...column,
          children: column.children.map((child) => (child.id === nodeId ? next : child)),
        })),
      };
    }),
  }));
}

export function firstSectionId(layout: FormLayoutNode[]): string | null {
  return layout[0]?.id ?? null;
}
