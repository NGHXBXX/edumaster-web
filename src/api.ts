import type { ExportFormat, FormState, GenerationResponse, LoginResponse, SavedMaterial, SavedSummary } from './types';

/** 开发时走 vite 代理（同源），可在 .env 里用 VITE_API_BASE 指向独立后端域名 */
const BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: { message?: string } = {};
  if (text) {
    try {
      data = JSON.parse(text) as { message?: string };
    } catch {
      data = {};
    }
  }
  if (!response.ok) {
    throw new ApiError(data.message || `请求失败（${response.status}）`, response.status);
  }
  return data as T;
}

export interface GeneratePayload extends Omit<FormState, never> {}

export const api = {
  me: () => request<LoginResponse>('/api/auth/me'),

  login: (username: string, password: string) =>
    request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),

  generate: (payload: GeneratePayload) =>
    request<GenerationResponse>('/api/generations', {
      method: 'POST',
      body: JSON.stringify({ ...payload, objective: payload.objective || undefined }),
    }),

  /** 导出：后端返回二进制文件，这里拿 Blob 供下载 */
  async exportFile(payload: { content: string; format: ExportFormat; title: string }): Promise<Blob> {
    const response = await fetch(`${BASE}/api/exports`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      throw new ApiError(data.message || '导出失败', response.status);
    }
    return response.blob();
  },

  // ---- 已保存材料（题库）----
  listSaved: () => request<SavedSummary[]>('/api/saved'),

  getSaved: (id: string) => request<SavedMaterial>(`/api/saved/${id}`),

  saveSaved: (payload: {
    title: string;
    subject: string;
    grade: string;
    type: string;
    questions: string;
    answers: string;
  }) =>
    request<SavedMaterial>('/api/saved', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSaved: (id: string) => request<void>(`/api/saved/${id}`, { method: 'DELETE' }),
};
