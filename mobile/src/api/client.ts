import { create, isAxiosError, type AxiosError } from 'axios';
import { Platform } from 'react-native';
import { API_URL } from '@/config';

export const api = create({ baseURL: `${API_URL}/api`, timeout: 20000 });

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

/** AuthContext registers a callback so an expired token logs the user out everywhere. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

// Attach the JWT to every request (this is what makes protected routes work)
api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401 && authToken) onUnauthorized?.();
    return Promise.reject(error);
  },
);

/** Error shape every screen can display: a message plus optional per-field messages. */
export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(message: string, status = 0, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (isAxiosError(err)) {
    if (!err.response) {
      return new ApiError(
        err.code === 'ECONNABORTED'
          ? 'The server took too long to respond. Please try again.'
          : `Can't reach CampusFlow servers. Check your connection.`,
      );
    }
    const data = err.response.data as { message?: string; errors?: Record<string, string> } | undefined;
    return new ApiError(data?.message ?? 'Something went wrong', err.response.status, data?.errors ?? {});
  }
  return new ApiError(err instanceof Error ? err.message : 'Something went wrong');
}

type Envelope<T> = { success: boolean; message?: string; data: T };

/** Unwraps the { success, data } envelope and normalises errors. */
export async function request<T>(promise: Promise<{ data: Envelope<T> }>): Promise<T> {
  try {
    const res = await promise;
    return res.data.data;
  } catch (e) {
    throw toApiError(e);
  }
}

// ---------- Multipart helpers ----------
export interface LocalImage {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
}

type FormValue = string | number | boolean | string[] | null | undefined;

/** Builds multipart/form-data from plain fields plus picked images. */
export async function buildFormData(fields: Record<string, FormValue>, files: Record<string, LocalImage | LocalImage[] | null | undefined> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    form.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
  }
  for (const [key, value] of Object.entries(files)) {
    const list = Array.isArray(value) ? value : value ? [value] : [];
    for (const [i, img] of list.entries()) {
      const type = img.mimeType ?? guessMime(img.uri);
      const name = img.name ?? `${key}-${i}.${type.split('/')[1] ?? 'jpg'}`;
      if (Platform.OS === 'web') {
        const blob = await (await fetch(img.uri)).blob();
        form.append(key, blob, name);
      } else {
        // React Native's FormData accepts this { uri, name, type } descriptor and streams the file.
        form.append(key, { uri: img.uri, name, type } as unknown as Blob);
      }
    }
  }
  return form;
}

export const multipartConfig = {
  headers: { 'Content-Type': 'multipart/form-data' },
  transformRequest: (d: unknown) => d, // stop axios from JSON-serialising FormData
};

function guessMime(uri: string) {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic') return 'image/heic';
  return 'image/jpeg';
}
