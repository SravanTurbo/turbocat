// Typed API client for the turbocat orchestrator REST API.
// Base URL and auth token are read from env vars at call time (no module-level caching).

export type ConnectionStatus = "untested" | "active" | "failed";

export interface Connection {
  connection_id: string;
  account_id: string;
  name: string;
  source: string;
  status: ConnectionStatus;
  last_tested_at: string | null;
}

export interface TableEntry {
  connector: string;
  table_name: string;
}

export interface TestConnectionResponse {
  success: boolean;
  error: string | null;
}

export interface Pipeline {
  pipeline_id: string;
  account_id: string;
  agent_id: string;
  connection_id: string;
  connector: string;
  table_name: string;
  schedule: string;
  params: Record<string, unknown>;
  is_active: boolean;
}

export interface JobRun {
  job_id: string;
  pipeline_id: string;
  status: "pending" | "dispatched" | "running" | "success" | "failed";
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  rows_synced: number | null;
  error: string | null;
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_ORCHESTRATOR_URL ?? "http://localhost:8000";
}

function authHeader(): Record<string, string> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("turbocat_token") ?? ""
      : "";
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeader(),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

// ---- Connections ----

export const api = {
  connections: {
    list: () => request<Connection[]>("/connections/"),

    create: (body: {
      name: string;
      source: string;
      credentials: Record<string, string>;
    }) =>
      request<Connection>("/connections/", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    test: (body: {
      source: string;
      credentials: Record<string, string>;
    }) =>
      request<TestConnectionResponse>("/connections/test", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    retest: (connectionId: string) =>
      request<TestConnectionResponse>(`/connections/${connectionId}/test`, {
        method: "POST",
      }),

    schema: (connectionId: string) =>
      request<TableEntry[]>(`/connections/${connectionId}/schema`),
  },

  pipelines: {
    list: () => request<Pipeline[]>("/pipelines/"),

    get: (pipelineId: string) =>
      request<Pipeline>(`/pipelines/${pipelineId}`),

    bulkCreate: (body: {
      agent_id: string;
      connection_id: string;
      tables: Array<{
        connector: string;
        table_name: string;
        schedule: string;
        params: Record<string, unknown>;
      }>;
    }) =>
      request<Pipeline[]>("/pipelines/bulk", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    deactivate: (pipelineId: string) =>
      request<Pipeline>(`/pipelines/${pipelineId}/deactivate`, {
        method: "PATCH",
      }),
  },
};
