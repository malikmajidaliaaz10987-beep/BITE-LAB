import { auth } from './firebase';

export async function getAuthHeader(): Promise<Record<string, string>> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error('Please sign in with Google first.');
  }
  const token = await current.getIdToken();
  return {
    'X-Firebase-Auth': token,
  };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.requireAuth !== false) {
    const authHeaders = await getAuthHeader();
    Object.assign(headers, authHeaders);
  }

  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const rawText = await res.text();
  const contentType = res.headers.get('content-type') || '';
  let data: ({ error?: string } & T) | null = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText) as { error?: string } & T;
    } catch {
      throw new Error(
        res.ok
          ? 'Unexpected non-JSON response from BITE LAB server. Please verify the backend API route is deployed and serving /api/*.'
          : `Server returned a non-JSON error (${res.status}${contentType ? `, ${contentType}` : ''}).`,
      );
    }
  }

  if (!res.ok) {
    throw new Error(data?.error || `Server request failed (${res.status})`);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('Unexpected empty response from BITE LAB server.');
  }
  return data;
}

export async function uploadAdminImage(file: File): Promise<{
  filename: string;
  url: string;
  bytes: number;
}> {
  const form = new FormData();
  form.append('image', file);
  return apiRequest<{ filename: string; url: string; bytes: number }>(
    '/api/admin/upload-image',
    {
      method: 'POST',
      body: form,
      requireAuth: true,
    },
  );
}
