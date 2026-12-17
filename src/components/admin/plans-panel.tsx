'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/checkbox';
import { Field, Input, Select } from '@/components/ui/field';
import { Notice } from '@/components/ui/page-header';
import { ApiError, createApi } from '@/lib/api/client';
import type { EnabledModules, Organization } from '@/lib/api/types';
import {
  DEFAULT_PLAN_MODULES,
  FEATURE_GROUPS,
  PLAN_MODULES,
  coveredGroups,
  moduleLabels,
  permissionsForGroups,
  planLabel,
} from '@/lib/plans';

export function PlansPanel({
  token,
  canWrite,
  orgs,
}: {
  token: string;
  canWrite: boolean;
  orgs: Organization[];
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [groups, setGroups] = useState<string[]>(['organization', 'crm', 'cms', 'media', 'api']);
  const [modules, setModules] = useState<EnabledModules>(DEFAULT_PLAN_MODULES);
  const [error, setError] = useState<string>();
  const plans = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => createApi(token).plans(),
  });
  const createPlan = useMutation({
    mutationFn: () =>
      createApi(token).createPlan({ name, allowlist: permissionsForGroups(groups), enabledModules: modules }),
    onSuccess: async () => {
      setName('');
      setError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Could not create the plan'),
  });

  function toggle(groupId: string) {
    setGroups((current) =>
      current.includes(groupId) ? current.filter((item) => item !== groupId) : [...current, groupId],
    );
  }

  return (
    <section className="grid gap-4">
      <h2 className="font-display text-4xl">Plans</h2>
      {plans.error ? <Notice>{plans.error.message}</Notice> : null}
      <ul className="divide-y divide-line border border-line">
        {plans.data?.map((plan) => (
          <li key={plan.id} className="flex justify-between gap-4 px-4 py-3 text-sm">
            <span>
              {plan.name}
              {plan.archived ? ' · archived' : ''}
            </span>
            <span className="text-right text-muted">
              {moduleLabels(plan.enabledModules).join(', ') || 'No modules'}
              {' · '}
              {coveredGroups(plan.allowlist).map((group) => group.label).join(', ')}
            </span>
          </li>
        ))}
      </ul>
      {canWrite ? (
        <form
          className="grid max-w-xl gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createPlan.mutate();
          }}
        >
          <Field label="New plan">
            <Input value={name} minLength={2} required onChange={(event) => setName(event.target.value)} />
          </Field>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            {FEATURE_GROUPS.map((group) => (
              <CheckboxField
                key={group.id}
                label={group.label}
                checked={groups.includes(group.id)}
                onCheckedChange={() => toggle(group.id)}
              />
            ))}
          </fieldset>
          <ModuleChecks modules={modules} onChange={setModules} />
          {error ? <p className="text-sm text-magenta">{error}</p> : null}
          <Button type="submit" disabled={createPlan.isPending || name.trim().length < 2 || groups.length === 0}>
            Create plan
          </Button>
        </form>
      ) : null}
      <ul className="grid gap-3">
        {orgs.map((org) => (
          <OrgPlanRow key={org.id} org={org} token={token} canWrite={canWrite} plans={plans.data ?? []} />
        ))}
      </ul>
    </section>
  );
}

function OrgPlanRow({
  org,
  token,
  canWrite,
  plans,
}: {
  org: Organization;
  token: string;
  canWrite: boolean;
  plans: Array<{ id: string; name: string; archived: boolean }>;
}) {
  const queryClient = useQueryClient();
  const [planId, setPlanId] = useState(org.plan.planId ?? '');
  const [custom, setCustom] = useState(false);
  const [groups, setGroups] = useState<string[]>(
    FEATURE_GROUPS.filter((group) => group.permissions.some((permission) => org.plan.allowlist.includes(permission))).map(
      (group) => group.id,
    ),
  );
  const [modules, setModules] = useState<EnabledModules>(org.enabledModules);
  const [error, setError] = useState<string>();
  const assign = useMutation({
    mutationFn: (
      body:
        | { type: 'predefined'; planId: string }
        | { type: 'other'; allowlist: Organization['plan']['allowlist']; enabledModules: EnabledModules },
    ) => createApi(token).assignPlan(org.id, body),
    onSuccess: async () => {
      setError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['admin-orgs'] });
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Could not assign the plan'),
  });
  const activePlans = plans.filter((plan) => !plan.archived);

  return (
    <li className="grid gap-3 border border-line px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          {org.name}{' '}
          <span className="text-muted">
            {planLabel(org.plan)}
          </span>
        </span>
        {canWrite && !custom ? (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              assign.mutate({ type: 'predefined', planId });
            }}
          >
            <Select
              className="w-48"
              value={planId}
              onValueChange={setPlanId}
              placeholder="Choose a plan"
              options={[
                { value: '', label: 'Choose a plan' },
                ...activePlans.map((plan) => ({ value: plan.id, label: plan.name })),
              ]}
            />
            <Button type="submit" size="sm" disabled={!planId || assign.isPending}>
              Assign
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setCustom(true)}>
              Custom
            </Button>
          </form>
        ) : null}
        {canWrite && custom ? (
          <Button type="button" size="sm" variant="ghost" onClick={() => setCustom(false)}>
            Use a saved plan
          </Button>
        ) : null}
      </div>
      {canWrite && custom ? (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            assign.mutate({ type: 'other', allowlist: permissionsForGroups(groups), enabledModules: modules });
          }}
        >
          <fieldset className="grid gap-2 sm:grid-cols-2">
            {FEATURE_GROUPS.map((group) => (
              <CheckboxField
                key={group.id}
                label={group.label}
                checked={groups.includes(group.id)}
                onCheckedChange={() =>
                  setGroups((current) =>
                    current.includes(group.id)
                      ? current.filter((item) => item !== group.id)
                      : [...current, group.id],
                  )
                }
              />
            ))}
          </fieldset>
          <ModuleChecks modules={modules} onChange={setModules} />
          <Button type="submit" size="sm" disabled={assign.isPending}>
            Save custom allowlist
          </Button>
        </form>
      ) : null}
      {error ? <p className="text-magenta">{error}</p> : null}
    </li>
  );
}

function ModuleChecks({
  modules,
  onChange,
}: {
  modules: EnabledModules;
  onChange: (modules: EnabledModules) => void;
}) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="mb-2 text-sm text-muted">Modules</legend>
      {PLAN_MODULES.map((module) => (
        <CheckboxField
          key={module.id}
          label={module.label}
          checked={modules[module.id]}
          onCheckedChange={(checked) => onChange({ ...modules, [module.id]: checked })}
        />
      ))}
    </fieldset>
  );
}
