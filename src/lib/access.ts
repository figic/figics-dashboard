import type { Organization, OrgRole } from './api/types';

/** CMS is parked while CRM is the active product focus. */
export const CMS_UI_ENABLED = false;

export function canUseCrm(role: OrgRole | undefined) {
  return role === 'superAdmin' || role === 'admin' || role === 'support';
}

export function canUseCms(role: OrgRole | undefined) {
  return CMS_UI_ENABLED && canUseCrm(role);
}

export function canManageTeam(role: OrgRole | undefined) {
  return role === 'superAdmin' || role === 'admin';
}

export function canViewBilling(role: OrgRole | undefined) {
  return role === 'superAdmin' || role === 'admin' || role === 'billing';
}

export function canViewProjects(role: OrgRole | undefined) {
  return role !== 'billing';
}

export function canCreateProjects(role: OrgRole | undefined) {
  return role === 'superAdmin' || role === 'admin';
}

export function homeFor(org: Organization, projectId?: string) {
  if (org.role === 'billing') return `/org/${org.id}/billing`;
  if (!projectId || org.role === 'member') return `/org/${org.id}/projects`;
  if (org.enabledModules.crm && canUseCrm(org.role)) {
    return `/org/${org.id}/project/${projectId}/crm`;
  }
  if (CMS_UI_ENABLED && org.enabledModules.cms && canUseCms(org.role)) {
    return `/org/${org.id}/project/${projectId}/cms`;
  }
  return `/org/${org.id}/projects`;
}

export function inviteRoles(role: OrgRole | undefined): OrgRole[] {
  if (role === 'superAdmin') return ['superAdmin', 'admin', 'support', 'billing', 'member'];
  if (role === 'admin') return ['support', 'billing', 'member'];
  return [];
}
