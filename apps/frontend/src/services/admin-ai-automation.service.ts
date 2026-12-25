import api from "@/lib/admin-api";
import type {
  TAiAuditLogsResponse,
  TAiCommandResponse,
  TAiRunResponse,
  TAiRunsResponse,
  TAiSettingPayload,
  TAiSettingResponse,
  TAiSourceConfig,
  TAiSourcePayload,
  TAiSourceResponse,
  TAiSourcesResponse,
} from "@/types/admin-ai-automation.type";
import type { Response } from "@/types/response.type";

type TQuery = Record<string, unknown>;

// Reading is open to editors; everything that changes something to admins only.

export async function fetchAiSetting(): Promise<TAiSettingResponse> {
  return (await api.get("/api/ai-setting")).data;
}

export async function updateAiSetting(
  payload: TAiSettingPayload,
): Promise<TAiSettingResponse> {
  return (await api.patch("/api/ai-setting", payload)).data;
}

/** Switches the automation off and breaks off the run that is going on. */
export async function stopAiAutomation(): Promise<TAiSettingResponse> {
  return (await api.post("/api/ai-setting/stop", {})).data;
}

export async function fetchAiSources(
  params: TQuery,
): Promise<TAiSourcesResponse> {
  return (await api.get("/api/ai-source", { params })).data;
}

export async function fetchAiSource(id: string): Promise<TAiSourceResponse> {
  return (await api.get(`/api/ai-source/${id}`)).data;
}

export async function createAiSource(
  payload: TAiSourcePayload,
): Promise<TAiSourceResponse> {
  return (await api.post("/api/ai-source", payload)).data;
}

export async function updateAiSource(
  id: string,
  payload: TAiSourcePayload,
): Promise<TAiSourceResponse> {
  return (await api.patch(`/api/ai-source/${id}`, payload)).data;
}

/** Records who read the outlet's terms; a source needs it before it is used. */
export async function reviewAiSourceTerms(
  id: string,
  note: string,
): Promise<TAiSourceResponse> {
  return (await api.post(`/api/ai-source/${id}/terms`, { note })).data;
}

export async function deleteAiSource(id: string): Promise<Response> {
  return (await api.delete(`/api/ai-source/${id}`)).data;
}

export async function restoreAiSource(id: string): Promise<TAiSourceResponse> {
  return (await api.post(`/api/ai-source/${id}/restore`)).data;
}

export async function deleteAiSourcePermanent(id: string): Promise<Response> {
  return (await api.delete(`/api/ai-source/${id}/permanent`)).data;
}

/** Tries settings without saving them. The answer comes through the command. */
export async function testAiSource(
  config: TAiSourceConfig,
): Promise<Response<{ command_id: string }>> {
  return (await api.post("/api/ai-source/test", config)).data;
}

export async function fetchAiCommand(id: string): Promise<TAiCommandResponse> {
  return (await api.get(`/api/ai-command/${id}`)).data;
}

export async function fetchAiRuns(params: TQuery): Promise<TAiRunsResponse> {
  return (await api.get("/api/ai-run", { params })).data;
}

export async function fetchAiRun(id: string): Promise<TAiRunResponse> {
  return (await api.get(`/api/ai-run/${id}`)).data;
}

export async function startAiRun(): Promise<TAiRunResponse> {
  return (await api.post("/api/ai-run", {})).data;
}

export async function cancelAiRun(id: string): Promise<TAiRunResponse> {
  return (await api.post(`/api/ai-run/${id}/cancel`, {})).data;
}

export async function fetchAiAuditLogs(
  params: TQuery,
): Promise<TAiAuditLogsResponse> {
  return (await api.get("/api/ai-audit-log", { params })).data;
}
