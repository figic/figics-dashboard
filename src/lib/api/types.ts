export type PlatformRole = 'figicsAdmin' | 'figicsSupport' | null;
export type OrgRole = 'superAdmin' | 'admin' | 'support' | 'billing' | 'member';
export type Permission =
  | 'org:read'
  | 'org:update'
  | 'org:delete'
  | 'billing:read'
  | 'billing:transfer'
  | 'members:read'
  | 'members:invite'
  | 'members:update'
  | 'members:remove'
  | 'projects:read'
  | 'projects:create'
  | 'projects:update'
  | 'projects:delete'
  | 'crm:read'
  | 'crm:write'
  | 'crm:delete'
  | 'cms:read'
  | 'cms:write'
  | 'cms:delete'
  | 'cms:models:write'
  | 'cms:models:delete'
  | 'media:read'
  | 'media:write'
  | 'media:delete'
  | 'apiKeys:read'
  | 'apiKeys:write';

export type ApiKeyScope = Extract<
  Permission,
  | 'projects:read'
  | 'crm:read'
  | 'crm:write'
  | 'crm:delete'
  | 'cms:read'
  | 'cms:write'
  | 'cms:delete'
  | 'cms:models:write'
  | 'cms:models:delete'
  | 'media:read'
  | 'media:write'
  | 'media:delete'
>;

export interface OrgPlan {
  type: 'predefined' | 'other';
  planId?: string;
  name?: string;
  allowlist: Permission[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  platformRole: PlatformRole;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface EnabledModules {
  crm: boolean;
  cms: boolean;
  connect: boolean;
  workforce: boolean;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  enabledModules: EnabledModules;
  plan: OrgPlan;
  billingStatus: string;
  role?: OrgRole;
  createdAt?: string;
}

export interface CursorPage<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface Project {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  status: 'active' | 'archived';
}

export interface Member {
  id: string;
  userId: string;
  role: OrgRole;
  user: Pick<User, 'id' | 'name' | 'email'> | null;
  createdAt?: string;
}

export interface Invoice {
  id: string;
  number: string;
  amountCents: number;
  currency: string;
  status: string;
}

export interface BillingSummary {
  organization: Pick<Organization, 'id' | 'name' | 'slug'>;
  plan: OrgPlan;
  billingStatus: string;
  invoices: CursorPage<Invoice>;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  allowlist: Permission[];
  enabledModules: EnabledModules;
  archived: boolean;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: ApiKeyScope[];
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string | null;
}

export interface IssuedApiKey extends ApiKey {
  key: string;
}

export interface Stage {
  id: string;
  name: string;
  order: number;
  color?: string;
  isWon?: boolean;
  isLost?: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  isDefault: boolean;
  stages: Stage[];
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'won' | 'lost' | 'archived';
export type LeadSource = 'manual' | 'website_form' | 'website_lead' | 'import' | 'api';

export interface ContactSnapshot {
  fullName: string;
  email?: string;
  phone?: string;
  company?: string;
}

export interface LeadSourceMeta {
  formSlug?: string;
  pageUrl?: string;
  eventName?: string;
  utm?: Record<string, unknown>;
}

export interface Lead {
  id: string;
  contactId: string;
  contactSnapshot: ContactSnapshot;
  title: string;
  status: LeadStatus;
  stageId: string;
  pipelineId: string;
  source: LeadSource;
  sourceMeta?: LeadSourceMeta;
  assignedToUserId?: string;
  estimatedValue?: number;
  lastActivityAt?: string;
  createdAt?: string;
}

export interface Contact {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  company?: string;
  tags: string[];
  customFields: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactDetail extends Contact {
  leads: Lead[];
  submissions: FormSubmission[];
  activities: Activity[];
}

export interface Board {
  pipeline: Pipeline;
  columns: Array<{ stage: Stage; leads: Lead[] }>;
  truncated: boolean;
}

export type ActivityType =
  | 'note'
  | 'form_submitted'
  | 'website_event'
  | 'stage_changed'
  | 'status_changed'
  | 'created';

export interface Activity {
  id: string;
  leadId?: string;
  contactId?: string;
  type: ActivityType;
  summary: string;
  details?: Record<string, unknown>;
  createdByUserId?: string;
  createdAt?: string;
}

export type CrmFormStatus = 'draft' | 'published' | 'archived';
export type CrmFormFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'number';
export type CrmFormMapsTo = 'fullName' | 'email' | 'phone' | 'company' | 'title' | 'customField';
export type CrmDuplicateStrategy =
  | 'attach_to_open_lead'
  | 'always_create_lead'
  | 'update_contact_only';

export interface CrmFormField {
  key: string;
  label: string;
  type: CrmFormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  mapsTo?: CrmFormMapsTo;
  order: number;
}

export type FormHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type FormContentNode =
  | { type: 'heading'; id: string; text: string; level: FormHeadingLevel }
  | { type: 'paragraph'; id: string; text: string }
  | { type: 'field'; id: string; fieldKey: string };

export type FormBlockNode =
  | FormContentNode
  | { type: 'row'; id: string; columns: FormLayoutColumn[] };

export type FormLayoutNode = {
  type: 'section';
  id: string;
  children: FormBlockNode[];
};

export interface FormLayoutColumn {
  id: string;
  width: number;
  children: FormContentNode[];
}

export interface CrmForm {
  id: string;
  name: string;
  slug: string;
  description?: string;
  status: CrmFormStatus;
  version: number;
  allowedOrigins: string[];
  submitRedirectUrl?: string;
  successMessage?: string;
  style: { type: 'inherit' | 'styled' };
  fields: CrmFormField[];
  layout: FormLayoutNode[];
  leadSettings: {
    createLead: boolean;
    pipelineId?: string;
    stageId?: string;
    duplicateStrategy: CrmDuplicateStrategy;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CrmStats {
  leadsTotal: number;
  leadsOpen: number;
  leadsWon: number;
  contactsTotal: number;
  formsTotal: number;
  formsPublished: number;
  submissionsTotal: number;
  submissionsLast24h: number;
  recentActivity: Activity[];
}

export interface FormsStats {
  formsTotal: number;
  formsPublished: number;
  formsDraft: number;
  formsArchived: number;
  submissionsTotal: number;
  submissionsLast24h: number;
  submissionsByDay: Array<{ date: string; count: number }>;
}

export interface FormIntegration {
  formUrl: string;
  schemaUrl: string;
  submitUrl: string;
  embedScriptUrl: string;
  samplePayload: Record<string, unknown>;
  embedSnippet: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formSlug: string;
  formVersion: number;
  payload: Record<string, unknown>;
  sourceMeta?: { pageUrl?: string; referrer?: string; utm?: Record<string, unknown> };
  contactId?: string;
  leadId?: string;
  createdAt?: string;
}

export interface ContentField {
  key: string;
  label: string;
  type: 'string' | 'text' | 'number' | 'boolean' | 'date' | 'richText';
  required: boolean;
}

export interface ContentModel {
  id: string;
  name: string;
  slug: string;
  fields: ContentField[];
}

export interface ContentEntry {
  id: string;
  slug: string;
  status: 'draft' | 'published';
  data: Record<string, unknown>;
  projectId?: string;
  publishedAt?: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  status: 'pending' | 'ready';
  key: string;
}

export interface PresignResponse {
  assetId: string;
  key: string;
  uploadUrl: string;
  expiresIn: number;
  headers: { 'Content-Type': string };
}
