let memoryToken: string | null = null;
let onUnauthorizedCallback: ((message: string) => void) | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function registerUnauthorizedHandler(handler: ((message: string) => void) | null): void {
  onUnauthorizedCallback = handler;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Permintaan gagal (HTTP ${res.status})`;
    try {
      const json = (await res.json()) as { error?: string };
      if (json?.error) errMsg = json.error;
    } catch {
      // ignore json parse error
    }
    if (res.status === 401 && !url.startsWith('/api/auth/login') && !url.startsWith('/api/auth/claim-admin')) {
      memoryToken = null;
      onUnauthorizedCallback?.(errMsg);
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url, { method: 'GET' }),
  post: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(url: string) => request<T>(url, { method: 'DELETE' }),
};

export async function downloadTextFile(url: string, fallbackFilename: string): Promise<void> {
  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (res.status === 401) {
      memoryToken = null;
      onUnauthorizedCallback?.('Sesi Anda telah berakhir. Silakan masuk kembali.');
    }
    throw new Error(`Gagal mengunduh berkas (HTTP ${res.status})`);
  }
  const text = await res.text();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}

export async function downloadBinaryFile(url: string, fallbackFilename: string): Promise<void> {
  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (res.status === 401) {
      memoryToken = null;
      onUnauthorizedCallback?.('Sesi Anda telah berakhir. Silakan masuk kembali.');
    }
    throw new Error(`Gagal mengunduh berkas (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}
