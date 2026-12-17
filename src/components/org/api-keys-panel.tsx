'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/checkbox';
import { Field, Input } from '@/components/ui/field';
import { Notice } from '@/components/ui/page-header';
import { ApiError, createApi } from '@/lib/api/client';
import type { ApiKeyScope } from '@/lib/api/types';
import { API_KEY_SCOPES, scopeLabel } from '@/lib/plans';

export function ApiKeysPanel({
  orgId,
  token,
  allowlist,
}: {
  orgId: string;
  token: string;
  allowlist: readonly string[];
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<ApiKeyScope[]>(['crm:read', 'cms:read']);
  const [issued, setIssued] = useState<string>();
  const [error, setError] = useState<string>();
  const available = API_KEY_SCOPES.filter((scope) => allowlist.includes(scope));
  const keys = useQuery({
    queryKey: ['api-keys', orgId],
    queryFn: () => createApi(token).apiKeys(orgId),
  });
  const createKey = useMutation({
    mutationFn: () =>
      createApi(token).createApiKey(orgId, {
        name,
        scopes: scopes.filter((scope) => available.includes(scope)),
      }),
    onSuccess: async (created) => {
      setIssued(created.key);
      setName('');
      setError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['api-keys', orgId] });
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Could not create the key'),
  });
  const revoke = useMutation({
    mutationFn: (keyId: string) => createApi(token).revokeApiKey(orgId, keyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['api-keys', orgId] }),
  });

  if (!allowlist.includes('apiKeys:write')) {
    return (
      <section className="grid gap-3">
        <h2 className="font-display text-3xl">API keys</h2>
        <p className="text-sm text-muted">This plan does not include API keys for external systems.</p>
      </section>
    );
  }

  function toggle(scope: ApiKeyScope) {
    setScopes((current) =>
      current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
    );
  }

  return (
    <section className="grid max-w-xl gap-4">
      <div>
        <h2 className="font-display text-3xl">API keys</h2>
        <p className="mt-1 text-sm text-muted">
          External systems send the key as <span className="text-ink">Authorization: Bearer fgk_…</span>. The full
          key is shown once.
        </p>
      </div>
      {issued ? (
        <Notice>
          <span className="block">Copy this key now. It will not be shown again.</span>
          <code className="mt-2 block break-all text-ink">{issued}</code>
        </Notice>
      ) : null}
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setIssued(undefined);
          setError(undefined);
          createKey.mutate();
        }}
      >
        <Field label="Name">
          <Input value={name} minLength={2} required onChange={(event) => setName(event.target.value)} />
        </Field>
        <fieldset className="grid gap-2">
          <legend className="text-sm text-muted">Scopes</legend>
          {available.map((scope) => (
            <CheckboxField
              key={scope}
              label={scopeLabel(scope)}
              checked={scopes.includes(scope)}
              onCheckedChange={() => toggle(scope)}
            />
          ))}
        </fieldset>
        {error ? <p className="text-sm text-magenta">{error}</p> : null}
        <Button
          type="submit"
          disabled={
            createKey.isPending ||
            name.trim().length < 2 ||
            scopes.filter((scope) => available.includes(scope)).length === 0
          }
        >
          Create key
        </Button>
      </form>
      {keys.isLoading ? <p className="text-muted">Loading keys</p> : null}
      {keys.error ? <Notice>{keys.error.message}</Notice> : null}
      <ul className="divide-y divide-line border border-line">
        {keys.data?.map((key) => (
          <li key={key.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <p>{key.name}</p>
              <p className="text-sm text-muted">
                {key.prefix}… · {key.scopes.length} scopes
                {key.revokedAt ? ' · revoked' : ''}
              </p>
            </div>
            {key.revokedAt ? null : (
              <Button type="button" variant="danger" size="sm" onClick={() => revoke.mutate(key.id)}>
                Revoke
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
