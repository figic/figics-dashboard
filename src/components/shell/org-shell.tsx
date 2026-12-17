'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronsUpDown, CreditCard, FolderKanban, LogOut, Settings, Shield } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { canManageTeam, canUseCrm, canViewBilling, canViewProjects, homeFor } from '@/lib/access';
import { clearSession } from '@/lib/auth/session';
import type { Organization } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from './use-workspace';

export function OrgShell({ orgId, children }: { orgId: string; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const workspace = useWorkspace(orgId);
  const { session, org, orgs, projects, isLoading, error } = workspace;
  const projectMatch = pathname.match(/\/project\/([^/]+)/);
  const projectId = projectMatch?.[1];
  const activeProject = projects.find((project) => project.id === projectId) ?? projects[0];

  useEffect(() => {
    if (!workspace.ready) return;
    if (!session) {
      router.replace('/login');
      return;
    }
    if (isLoading || !org) return;
    if (org.role === 'billing' && !pathname.startsWith(`/org/${orgId}/billing`)) {
      router.replace(`/org/${orgId}/billing`);
    }
    if (org.role === 'member' && /\/(crm|cms|billing|settings)(\/|$)/.test(pathname)) {
      router.replace(`/org/${orgId}/projects`);
    }
  }, [workspace.ready, session, isLoading, org, pathname, orgId, router]);

  if (!workspace.ready || !session || isLoading) {
    return <Pending message="Opening workspace">{children}</Pending>;
  }
  if (error) return <Pending message={error.message}>{children}</Pending>;
  if (!org) return <Pending message="This workspace is not on your account.">{children}</Pending>;

  const moduleHref = (module: 'crm' | 'cms') =>
    activeProject ? `/org/${orgId}/project/${activeProject.id}/${module}` : `/org/${orgId}/projects`;
  const crmBase = activeProject ? `/org/${orgId}/project/${activeProject.id}/crm` : null;

  function switchOrg(next: Organization) {
    queryClient.removeQueries({ queryKey: ['projects'] });
    router.push(`/org/${next.id}`);
  }

  function switchProject(nextId: string) {
    if (projectId) {
      router.push(pathname.replace(/\/project\/[^/]+/, `/project/${nextId}`));
      return;
    }
    router.push(homeFor(org!, nextId));
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-panel md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex items-center gap-2 px-4 py-5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-display text-xl text-accent-ink">
            F
          </span>
          <div>
            <p className="font-display text-2xl leading-none">Figics</p>
            <p className="text-xs tracking-wide text-muted uppercase">OS</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 md:grid md:px-3">
          {canViewProjects(org.role) ? (
            <NavLink href={`/org/${orgId}/projects`} active={pathname.includes('/projects')}>
              <FolderKanban size={16} /> Projects
            </NavLink>
          ) : null}
          {canUseCrm(org.role) ? (
            org.enabledModules.crm && crmBase ? (
              <div className="grid gap-1">
                <p className="px-3 py-2 text-xs tracking-wide text-muted uppercase">CRM</p>
                <div className="ml-1 grid gap-0.5 border-l border-line pl-3">
                  <NavLink
                    href={crmBase}
                    active={pathname === crmBase || /\/crm\/?$/.test(pathname)}
                  >
                    Dashboard
                  </NavLink>
                  <NavLink href={`${crmBase}/leads`} active={pathname.includes('/crm/leads')}>
                    Leads
                  </NavLink>
                  <NavLink href={`${crmBase}/contacts`} active={pathname.includes('/crm/contacts')}>
                    Contacts
                  </NavLink>
                  <NavLink href={`${crmBase}/forms`} active={pathname.includes('/crm/forms')}>
                    Forms
                  </NavLink>
                </div>
              </div>
            ) : (
              <ModuleLink
                href={moduleHref('crm')}
                label="CRM"
                enabled={org.enabledModules.crm}
                active={pathname.includes('/crm')}
              />
            )
          ) : null}
          <Soon label="CMS" enabled={false} />
          <Soon label="Connect" enabled={org.enabledModules.connect} />
          <Soon label="Workforce" enabled={org.enabledModules.workforce} />
          {canViewBilling(org.role) ? (
            <NavLink href={`/org/${orgId}/billing`} active={pathname.includes('/billing')}>
              <CreditCard size={16} /> Billing
            </NavLink>
          ) : null}
          {canManageTeam(org.role) ? (
            <NavLink href={`/org/${orgId}/settings`} active={pathname.includes('/settings')}>
              <Settings size={16} /> Team
            </NavLink>
          ) : null}
          {session.user.platformRole ? (
            <NavLink href="/admin" active={pathname.startsWith('/admin')}>
              <Shield size={16} /> Staff
            </NavLink>
          ) : null}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-8">
          <Switcher
            label="Organization"
            value={org.name}
            items={orgs.map((item) => ({ id: item.id, label: item.name }))}
            onSelect={(id) => {
              const next = orgs.find((item) => item.id === id);
              if (next) switchOrg(next);
            }}
          />
          {canViewProjects(org.role) ? (
            <Switcher
              label="Project"
              value={activeProject?.name ?? 'No project'}
              items={projects.map((project) => ({ id: project.id, label: project.name }))}
              onSelect={switchProject}
            />
          ) : null}
          <button
            className="ml-auto inline-flex items-center gap-2 px-3 py-2 text-sm text-muted hover:text-ink"
            onClick={() => {
              clearSession();
              router.replace('/login');
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </header>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm',
        active ? 'bg-panel-2 text-ink' : 'text-muted hover:text-ink',
      )}
    >
      {children}
    </Link>
  );
}

function ModuleLink({
  href,
  label,
  enabled,
  active,
}: {
  href: string;
  label: string;
  enabled: boolean;
  active: boolean;
}) {
  if (!enabled) return <Soon label={label} enabled={false} />;
  return (
    <NavLink href={href} active={active}>
      {label}
    </NavLink>
  );
}

function Soon({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted">
      {label}
      <em className="rounded-md border border-line px-1.5 py-0.5 text-[10px] not-italic tracking-wide uppercase">
        {enabled ? 'On' : 'Soon'}
      </em>
    </span>
  );
}

function Switcher({
  label,
  value,
  items,
  onSelect,
}: {
  label: string;
  value: string;
  items: Array<{ id: string; label: string }>;
  onSelect: (id: string) => void;
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-left text-sm hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        <span className="text-muted">{label}</span>
        <span className="max-w-40 truncate">{value}</span>
        <ChevronsUpDown size={14} className="text-muted" />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content className="z-50 min-w-52 rounded-lg border border-line bg-panel p-1 shadow-xl" sideOffset={8}>
          {items.length === 0 ? (
            <div className="px-3 py-2 text-sm text-muted">Nothing here yet</div>
          ) : (
            items.map((item) => (
              <Dropdown.Item
                key={item.id}
                className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-panel-2"
                onSelect={() => onSelect(item.id)}
              >
                {item.label}
              </Dropdown.Item>
            ))
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

function Pending({ message, children }: { message: string; children: React.ReactNode }) {
  return (
    <>
      <div className="grid min-h-screen place-items-center px-6 text-muted">{message}</div>
      <div hidden>{children}</div>
    </>
  );
}
