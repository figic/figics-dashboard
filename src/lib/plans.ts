import type { ApiKeyScope, EnabledModules, Permission } from './api/types';

export const FEATURE_GROUPS: Array<{ id: string; label: string; permissions: Permission[] }> = [
  { id: 'organization', label: 'Organization', permissions: ['org:read', 'org:update', 'org:delete'] },
  { id: 'billing', label: 'Billing', permissions: ['billing:read', 'billing:transfer'] },
  {
    id: 'members',
    label: 'Members',
    permissions: ['members:read', 'members:invite', 'members:update', 'members:remove'],
  },
  {
    id: 'projects',
    label: 'Projects',
    permissions: ['projects:read', 'projects:create', 'projects:update', 'projects:delete'],
  },
  { id: 'crm', label: 'CRM', permissions: ['crm:read', 'crm:write', 'crm:delete'] },
  {
    id: 'cms',
    label: 'CMS',
    permissions: ['cms:read', 'cms:write', 'cms:delete', 'cms:models:write', 'cms:models:delete'],
  },
  { id: 'media', label: 'Media', permissions: ['media:read', 'media:write', 'media:delete'] },
  { id: 'api', label: 'API keys', permissions: ['apiKeys:read', 'apiKeys:write'] },
];

export const PLAN_MODULES: Array<{ id: keyof EnabledModules; label: string }> = [
  { id: 'crm', label: 'CRM' },
  { id: 'cms', label: 'CMS' },
  { id: 'connect', label: 'Connect' },
  { id: 'workforce', label: 'Workforce' },
];

export const DEFAULT_PLAN_MODULES: EnabledModules = {
  crm: true,
  cms: false,
  connect: false,
  workforce: false,
};

export const API_KEY_SCOPES: ApiKeyScope[] = [
  'projects:read',
  'crm:read',
  'crm:write',
  'crm:delete',
  'cms:read',
  'cms:write',
  'cms:delete',
  'cms:models:write',
  'cms:models:delete',
  'media:read',
  'media:write',
  'media:delete',
];

const SCOPE_LABELS: Record<ApiKeyScope, string> = {
  'projects:read': 'Read projects',
  'crm:read': 'Read CRM',
  'crm:write': 'Write CRM',
  'crm:delete': 'Delete CRM',
  'cms:read': 'Read CMS',
  'cms:write': 'Write CMS',
  'cms:delete': 'Delete CMS',
  'cms:models:write': 'Edit content models',
  'cms:models:delete': 'Delete content models',
  'media:read': 'Read media',
  'media:write': 'Upload media',
  'media:delete': 'Delete media',
};

export function coveredGroups(allowlist: readonly string[]) {
  const granted = new Set(allowlist);
  return FEATURE_GROUPS.filter((group) => group.permissions.some((permission) => granted.has(permission)));
}

export function permissionsForGroups(groupIds: readonly string[]): Permission[] {
  const selected = new Set(groupIds);
  return FEATURE_GROUPS.filter((group) => selected.has(group.id)).flatMap((group) => group.permissions);
}

export function scopeLabel(scope: ApiKeyScope) {
  return SCOPE_LABELS[scope];
}

export function moduleLabels(modules: EnabledModules) {
  return PLAN_MODULES.filter((module) => modules[module.id]).map((module) => module.label);
}

export function planLabel(plan: { type: 'predefined' | 'other'; name?: string }) {
  if (plan.type === 'other') return 'Custom';
  return plan.name ?? 'Plan';
}
