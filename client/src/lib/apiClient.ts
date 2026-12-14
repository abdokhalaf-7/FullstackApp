export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(
  /\/+$/,
  '',
) || '/api';

function getCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let inMemoryCsrfToken: string | null = null;

export function setInMemoryCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCookie('csrf_token') ?? inMemoryCsrfToken;
  if (existing) return existing;

  try {
    const res = await fetch(`${API_BASE}/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return getCookie('csrf_token') ?? inMemoryCsrfToken;
    const json = (await res.json()) as { data?: { csrfToken?: string } };
    if (json.data?.csrfToken) {
      inMemoryCsrfToken = json.data.csrfToken;
    }
    return json.data?.csrfToken ?? getCookie('csrf_token') ?? inMemoryCsrfToken;
  } catch {
    return null;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (
    isMutating &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register')
  ) {
    const csrf = await ensureCsrfToken();
    if (csrf) {
      headers['x-csrf-token'] = csrf;
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    credentials: 'include',
    headers,
    body: isFormData
      ? (options.body as FormData)
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  if (
    response.status === 401 &&
    !options.skipAuthRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const csrf = await ensureCsrfToken();
    const refreshHeaders: Record<string, string> = {};
    if (csrf) refreshHeaders['x-csrf-token'] = csrf;
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: refreshHeaders,
    });
    if (refreshRes.ok) {
      try {
        const refreshJson = (await refreshRes.clone().json()) as {
          data?: { csrfToken?: string };
        };
        if (refreshJson.data?.csrfToken) {
          inMemoryCsrfToken = refreshJson.data.csrfToken;
        }
      } catch {
        // Ignore non-JSON refresh bodies
      }
      return apiRequest<T>(path, { ...options, skipAuthRefresh: true });
    }
  }

  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T & { csrfToken?: string };
    error?: { code?: string; message?: string; details?: unknown };
  } | null;

  if (payload?.data && typeof payload.data === 'object' && 'csrfToken' in payload.data && typeof payload.data.csrfToken === 'string') {
    inMemoryCsrfToken = payload.data.csrfToken;
  }

  if (!response.ok || !payload?.success) {
    const fallbackMessage =
      response.status === 404
        ? 'نقطة الاتصال المطلوبة غير موجودة على الخادم (404).'
        : 'حدث خطأ أثناء الاتصال بالخادم';

    throw new ApiClientError(
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      payload?.error?.message ?? fallbackMessage,
      payload?.error?.details,
    );
  }

  return payload.data as T;
}

export async function uploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress: (percent: number) => void,
): Promise<T> {
  const csrf = await ensureCsrfToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`);
    xhr.withCredentials = true;
    if (csrf) {
      xhr.setRequestHeader('x-csrf-token', csrf);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          success?: boolean;
          data?: T;
          error?: { code?: string; message?: string; details?: unknown };
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.success) {
          resolve(parsed.data as T);
        } else {
          reject(
            new ApiClientError(
              xhr.status,
              parsed.error?.code ?? 'UPLOAD_FAILED',
              parsed.error?.message ?? 'فشل رفع الملف',
              parsed.error?.details,
            ),
          );
        }
      } catch {
        reject(new ApiClientError(xhr.status, 'UPLOAD_FAILED', 'فشل رفع الملف'));
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiClientError(0, 'NETWORK_ERROR', 'تعذر الاتصال بالخادم أثناء الرفع'),
      );
    };

    xhr.send(formData);
  });
}
