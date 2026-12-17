import createClient from 'openapi-fetch';
import type { paths } from './schema';
import type {
  Activity,
  ApiKey,
  ApiKeyScope,
  AuthResponse,
  BillingSummary,
  Board,
  Contact,
  ContactDetail,
  ContentEntry,
  ContentModel,
  CrmDuplicateStrategy,
  CrmForm,
  CrmFormField,
  CrmStats,
  CursorPage,
  EnabledModules,
  FormIntegration,
  FormLayoutNode,
  FormsStats,
  FormSubmission,
  IssuedApiKey,
  Lead,
  LeadSource,
  LeadStatus,
  MediaAsset,
  Member,
  Organization,
  Permission,
  Plan,
  Pipeline,
  PresignResponse,
  Project,
  User,
} from './types';

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4100';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createFigicsClient(token?: string | null) {
  return createClient<paths>({
    baseUrl: apiBaseUrl,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

type ApiResult<T> = {
  data?: T;
  error?: unknown;
  response: Response;
};

export async function unwrap<T>(result: ApiResult<T> | Promise<ApiResult<T>>): Promise<T> {
  const resolved = await result;
  if (!resolved.response.ok || resolved.data === undefined) {
    throw new ApiError(messageFrom(resolved.error) ?? 'Request failed', resolved.response.status);
  }
  return resolved.data;
}

export function messageFrom(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const message = (error as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.map(String).join(' ');
  return undefined;
}

async function typed<T>(result: ApiResult<unknown> | Promise<ApiResult<unknown>>): Promise<T> {
  return unwrap(result) as Promise<T>;
}

export function createApi(token: string) {
  const client = createFigicsClient(token);
  return {
    me: () => typed<User>(client.GET('/v1/auth/me')),
    login: (body: { email: string; password: string }) =>
      typed<AuthResponse>(client.POST('/v1/auth/login', { body })),
    signup: (body: { name: string; email: string; password: string }) =>
      typed<AuthResponse>(client.POST('/v1/auth/signup', { body })),
    orgs: () => typed<Organization[]>(client.GET('/v1/orgs')),
    createOrg: (body: { name: string; slug?: string }) =>
      typed<Organization>(client.POST('/v1/orgs', { body })),
    updateOrg: (orgId: string, body: { name?: string }) =>
      typed<Organization>(client.PATCH('/v1/orgs/{orgId}', { params: { path: { orgId } }, body })),
    members: (orgId: string) =>
      typed<Member[]>(client.GET('/v1/orgs/{orgId}/members', { params: { path: { orgId } } })),
    invite: (
      orgId: string,
      body: { email: string; role: 'superAdmin' | 'admin' | 'support' | 'billing' | 'member' },
    ) => typed<Member>(client.POST('/v1/orgs/{orgId}/members', { params: { path: { orgId } }, body })),
    billing: (orgId: string) =>
      typed<BillingSummary>(client.GET('/v1/orgs/{orgId}/billing', { params: { path: { orgId } } })),
    apiKeys: (orgId: string) =>
      typed<ApiKey[]>(client.GET('/v1/orgs/{orgId}/api-keys', { params: { path: { orgId } } })),
    createApiKey: (orgId: string, body: { name: string; scopes: ApiKeyScope[] }) =>
      typed<IssuedApiKey>(client.POST('/v1/orgs/{orgId}/api-keys', { params: { path: { orgId } }, body })),
    revokeApiKey: (orgId: string, keyId: string) =>
      typed<{ revoked: boolean }>(
        client.DELETE('/v1/orgs/{orgId}/api-keys/{keyId}', { params: { path: { orgId, keyId } } }),
      ),
    projects: (orgId: string) =>
      typed<CursorPage<Project>>(client.GET('/v1/orgs/{orgId}/projects', { params: { path: { orgId } } })),
    createProject: (orgId: string, body: { name: string }) =>
      typed<Project>(client.POST('/v1/orgs/{orgId}/projects', { params: { path: { orgId } }, body })),
    pipelines: (orgId: string, projectId: string) =>
      typed<Pipeline[]>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/pipelines', {
          params: { path: { orgId, projectId } },
        }),
      ),
    board: (orgId: string, projectId: string) =>
      typed<Board>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/board', {
          params: { path: { orgId, projectId } },
        }),
      ),
    leads: (
      orgId: string,
      projectId: string,
      query?: { source?: LeadSource; status?: LeadStatus; stageId?: string; q?: string },
    ) =>
      typed<CursorPage<Lead>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/leads', {
          params: { path: { orgId, projectId }, query },
        }),
      ),
    createLead: (
      orgId: string,
      projectId: string,
      body: {
        fullName?: string;
        email?: string;
        company?: string;
        phone?: string;
        title?: string;
        contactId?: string;
        pipelineId: string;
        stageId: string;
      },
    ) =>
      typed<Lead>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/leads', {
          params: { path: { orgId, projectId } },
          body,
        }),
      ),
    moveLead: (orgId: string, projectId: string, leadId: string, stageId: string) =>
      typed<Lead>(
        client.PATCH('/v1/orgs/{orgId}/projects/{projectId}/crm/leads/{leadId}', {
          params: { path: { orgId, projectId, leadId } },
          body: { stageId },
        }),
      ),
    updateLead: (
      orgId: string,
      projectId: string,
      leadId: string,
      body: { stageId?: string; status?: LeadStatus; title?: string },
    ) =>
      typed<Lead>(
        client.PATCH('/v1/orgs/{orgId}/projects/{projectId}/crm/leads/{leadId}', {
          params: { path: { orgId, projectId, leadId } },
          body,
        }),
      ),
    activities: (orgId: string, projectId: string, leadId: string) =>
      typed<CursorPage<Activity>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/leads/{leadId}/activities', {
          params: { path: { orgId, projectId, leadId } },
        }),
      ),
    addNote: (orgId: string, projectId: string, leadId: string, summary: string) =>
      typed<Activity>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/leads/{leadId}/activities', {
          params: { path: { orgId, projectId, leadId } },
          body: { type: 'note', summary },
        }),
      ),
    contacts: (orgId: string, projectId: string, query?: { q?: string }) =>
      typed<CursorPage<Contact>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/contacts', {
          params: { path: { orgId, projectId }, query },
        }),
      ),
    createContact: (
      orgId: string,
      projectId: string,
      body: { fullName: string; email?: string; phone?: string; company?: string },
    ) =>
      typed<Contact>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/contacts', {
          params: { path: { orgId, projectId } },
          body,
        }),
      ),
    contact: (orgId: string, projectId: string, contactId: string) =>
      typed<ContactDetail>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/contacts/{contactId}', {
          params: { path: { orgId, projectId, contactId } },
        }),
      ),
    crmStats: (orgId: string, projectId: string) =>
      typed<CrmStats>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/stats' as never, {
          params: { path: { orgId, projectId } },
        } as never),
      ),
    formsStats: (orgId: string, projectId: string) =>
      typed<FormsStats>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/stats' as never, {
          params: { path: { orgId, projectId } },
        } as never),
      ),
    forms: (orgId: string, projectId: string) =>
      typed<CursorPage<CrmForm>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/forms', {
          params: { path: { orgId, projectId } },
        }),
      ),
    form: (orgId: string, projectId: string, formId: string) =>
      typed<CrmForm>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/{formId}', {
          params: { path: { orgId, projectId, formId } },
        }),
      ),
    createForm: (
      orgId: string,
      projectId: string,
      body: {
        name: string;
        slug?: string;
        description?: string;
        allowedOrigins?: string[];
        submitRedirectUrl?: string;
        successMessage?: string;
        style?: { type: 'inherit' | 'styled' };
        fields: CrmFormField[];
        layout?: FormLayoutNode[];
        leadSettings: {
          createLead: boolean;
          pipelineId?: string;
          stageId?: string;
          duplicateStrategy: CrmDuplicateStrategy;
        };
      },
    ) =>
      typed<CrmForm>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/forms', {
          params: { path: { orgId, projectId } },
          body: body as never,
        }),
      ),
    updateForm: (
      orgId: string,
      projectId: string,
      formId: string,
      body: {
        name?: string;
        description?: string;
        allowedOrigins?: string[];
        submitRedirectUrl?: string;
        successMessage?: string;
        style?: { type: 'inherit' | 'styled' };
        fields?: CrmFormField[];
        layout?: FormLayoutNode[];
        leadSettings?: {
          createLead: boolean;
          pipelineId?: string;
          stageId?: string;
          duplicateStrategy: CrmDuplicateStrategy;
        };
      },
    ) =>
      typed<CrmForm>(
        client.PATCH('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/{formId}', {
          params: { path: { orgId, projectId, formId } },
          body: body as never,
        }),
      ),
    publishForm: (orgId: string, projectId: string, formId: string) =>
      typed<CrmForm>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/{formId}/publish', {
          params: { path: { orgId, projectId, formId } },
        }),
      ),
    archiveForm: (orgId: string, projectId: string, formId: string) =>
      typed<CrmForm>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/{formId}/archive', {
          params: { path: { orgId, projectId, formId } },
        }),
      ),
    formIntegration: (orgId: string, projectId: string, formId: string) =>
      typed<FormIntegration>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/forms/{formId}/integration', {
          params: { path: { orgId, projectId, formId } },
        }),
      ),
    formSubmissions: (
      orgId: string,
      projectId: string,
      query?: { formSlug?: string; contactId?: string; leadId?: string },
    ) =>
      typed<CursorPage<FormSubmission>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/crm/form-submissions', {
          params: { path: { orgId, projectId }, query },
        }),
      ),
    models: (orgId: string, projectId: string) =>
      typed<ContentModel[]>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/cms/models', {
          params: { path: { orgId, projectId } },
        }),
      ),
    createModel: (
      orgId: string,
      projectId: string,
      body: { name: string; fields: Array<{ key: string; label: string; type: 'string'; required: boolean }> },
    ) =>
      typed<ContentModel>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/cms/models', {
          params: { path: { orgId, projectId } },
          body,
        }),
      ),
    entries: (orgId: string, projectId: string, modelId: string) =>
      typed<CursorPage<ContentEntry>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/cms/models/{modelId}/entries', {
          params: { path: { orgId, projectId, modelId } },
        }),
      ),
    createEntry: (
      orgId: string,
      projectId: string,
      modelId: string,
      body: { slug: string; data: Record<string, unknown> },
    ) =>
      typed<ContentEntry>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/cms/models/{modelId}/entries', {
          params: { path: { orgId, projectId, modelId } },
          body,
        }),
      ),
    publishEntry: (orgId: string, projectId: string, modelId: string, entryId: string) =>
      typed<ContentEntry>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/cms/models/{modelId}/entries/{entryId}/publish', {
          params: { path: { orgId, projectId, modelId, entryId } },
        }),
      ),
    media: (orgId: string, projectId: string) =>
      typed<CursorPage<MediaAsset>>(
        client.GET('/v1/orgs/{orgId}/projects/{projectId}/media', {
          params: { path: { orgId, projectId } },
        }),
      ),
    presign: (
      orgId: string,
      projectId: string,
      body: { filename: string; contentType: string; module: 'cms'; size: number },
    ) =>
      typed<PresignResponse>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/media/presign', {
          params: { path: { orgId, projectId } },
          body,
        }),
      ),
    confirmMedia: (orgId: string, projectId: string, assetId: string) =>
      typed<MediaAsset>(
        client.POST('/v1/orgs/{orgId}/projects/{projectId}/media/{assetId}/confirm', {
          params: { path: { orgId, projectId, assetId } },
        }),
      ),
    adminOrgs: () => typed<CursorPage<Organization>>(client.GET('/v1/admin/organizations')),
    adminUsers: () => typed<CursorPage<User>>(client.GET('/v1/admin/users')),
    plans: () => typed<Plan[]>(client.GET('/v1/admin/plans')),
    createPlan: (body: { name: string; allowlist: Permission[]; enabledModules?: EnabledModules }) =>
      typed<Plan>(client.POST('/v1/admin/plans', { body })),
    assignPlan: (
      orgId: string,
      body:
        | { type: 'predefined'; planId: string }
        | { type: 'other'; allowlist: Permission[]; enabledModules?: EnabledModules },
    ) =>
      typed<Organization>(
        client.PATCH('/v1/admin/organizations/{orgId}/plan', { params: { path: { orgId } }, body }),
      ),
  };
}

export type FigicsApi = ReturnType<typeof createApi>;
