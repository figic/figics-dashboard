import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

for (const file of ['.env.local', '.env']) {
  try {
    const text = readFileSync(file, 'utf8');
    for (const line of text.split('\n')) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].trim();
      }
    }
  } catch {
    // Optional env files.
  }
}

const base = process.env.NEXT_PUBLIC_API_URL;
if (!base) {
  console.error('Set NEXT_PUBLIC_API_URL to the figics-api origin.');
  process.exit(1);
}

const result = spawnSync(
  'npx',
  ['openapi-typescript', `${base.replace(/\/$/, '')}/api/docs-json`, '-o', 'src/lib/api/schema.d.ts'],
  { stdio: 'inherit', shell: true },
);

process.exit(result.status ?? 1);
