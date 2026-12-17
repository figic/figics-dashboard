import { createApi } from '../api/client';

export async function uploadToR2(input: {
  token: string;
  orgId: string;
  projectId: string;
  file: File;
}) {
  const api = createApi(input.token);
  const presign = await api.presign(input.orgId, input.projectId, {
    filename: input.file.name,
    contentType: input.file.type || 'application/octet-stream',
    module: 'cms',
    size: input.file.size,
  });

  const uploaded = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: presign.headers,
    body: input.file,
  });
  if (!uploaded.ok) {
    throw new Error('Direct upload to Cloudflare R2 failed');
  }

  return api.confirmMedia(input.orgId, input.projectId, presign.assetId);
}
