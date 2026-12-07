import { ApiError, apiClient, apiRequest } from '@/api/client';
import { clearOpsSession, getOpsSession, setOpsSession, type OpsSession } from '@/auth/opsSession';
import { env } from '@/config/env';

/** Pendant mobile de l'API d'ops-sentinel (`/api/*`) : incidents, approbations d'actions, kill switch. */

export type OpsSeverity = 'critical' | 'warning' | 'info' | string;
export type OpsIncidentStatus = 'open' | 'investigating' | 'awaiting_approval' | 'mitigated' | 'resolved';

export interface OpsStatus {
  ok: boolean;
  watchdogAgeSeconds: number | null;
  prometheus: boolean;
  mode: 'shadow' | 'assist' | 'auto' | string;
  killSwitch: boolean;
  openIncidents: number;
  approvalsPending: number;
  problems: string[];
}

export interface OpsIncident {
  id: number;
  alertname: string;
  vps: string;
  severity: OpsSeverity;
  status: OpsIncidentStatus;
  summary: string | null;
  openedAt: number;
  updatedAt: number;
  resolvedAt: number | null;
}

export interface OpsAction {
  id: number;
  at: number;
  vps: string;
  action: string;
  args: string[];
  level: number;
  automatic: boolean;
  outcome: string;
  reason: string | null;
  output: string | null;
  approvalId: number | null;
}

export interface OpsDiagnosis {
  summary: string;
  probableCause: string;
  confidence: 'low' | 'medium' | 'high';
  evidence: string[];
  needsHuman: boolean;
  humanNote: string;
  degraded?: boolean;
}

export interface OpsIncidentDetail extends OpsIncident {
  diagnosis: OpsDiagnosis | null;
  actions: OpsAction[];
  events: { at: number; actor: string; type: string }[];
}

export interface OpsApproval {
  id: number;
  incidentId: number | null;
  incidentTitle: string | null;
  severity: OpsSeverity;
  vps: string;
  action: string;
  args: string[];
  level: number;
  reason: string | null;
  description: string | null;
  createdAt: number;
  expiresAt: number;
}

interface SessionResponse {
  token: string;
  expiresAt: number;
  user: { id: string; email: string | null };
}

/** Une session est réutilisée tant qu'il lui reste plus de 12 h ; en dessous, on la renouvelle si le back répond. */
const RENEW_BELOW_MS = 12 * 3600_000;
/** Marge avant l'expiration réelle : on ne présente pas un jeton qui expire dans la minute. */
const EXPIRY_MARGIN_MS = 60_000;

let exchangeInFlight: Promise<OpsSession> | null = null;

/** Échange le jeton Hub du SUPERADMIN (avec son refresh habituel) contre une session ops. */
function exchangeSession(): Promise<OpsSession> {
  exchangeInFlight ??= (async () => {
    const res = await apiClient.post<SessionResponse>('api/session', undefined, {
      baseUrl: env.opsApiBaseUrl,
      asAdmin: true,
    });
    const session = { token: res.token, expiresAt: res.expiresAt, userId: res.user.id };
    await setOpsSession(session);
    return session;
  })().finally(() => {
    exchangeInFlight = null;
  });
  return exchangeInFlight;
}

/**
 * Session ops utilisable. Si le back est en panne (échange impossible) mais qu'une session encore valide est
 * en mémoire, on l'utilise : c'est le scénario visé.
 */
export async function ensureOpsSession(): Promise<OpsSession> {
  const stored = await getOpsSession();
  const now = Date.now();
  const usable = stored && stored.expiresAt - now > EXPIRY_MARGIN_MS ? stored : null;
  if (usable && usable.expiresAt - now > RENEW_BELOW_MS) return usable;
  try {
    return await exchangeSession();
  } catch (error) {
    if (usable) return usable;
    throw error;
  }
}

async function opsRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const call = (session: OpsSession) =>
    apiRequest<T>(path, {
      method: options.method ?? 'GET',
      body: options.body,
      signal: options.signal,
      baseUrl: env.opsApiBaseUrl,
      auth: false,
      headers: { Authorization: `Bearer ${session.token}` },
    });

  const session = await ensureOpsSession();
  try {
    return await call(session);
  } catch (error) {
    // Session refusée (expirée, compte retiré de la liste blanche) : un seul nouvel essai avec une session neuve.
    if (error instanceof ApiError && error.status === 401) {
      await clearOpsSession();
      return call(await exchangeSession());
    }
    throw error;
  }
}

export const hubOpsApi = {
  status: ({ signal }: { signal?: AbortSignal } = {}) => opsRequest<OpsStatus>('api/status', { signal }),
  incidents: ({ signal }: { signal?: AbortSignal } = {}) =>
    opsRequest<{ incidents: OpsIncident[] }>('api/incidents?scope=recent', { signal }).then((r) => r.incidents),
  incident: (id: number, { signal }: { signal?: AbortSignal } = {}) =>
    opsRequest<OpsIncidentDetail>(`api/incidents/${id}`, { signal }),
  approvals: ({ signal }: { signal?: AbortSignal } = {}) =>
    opsRequest<{ approvals: OpsApproval[] }>('api/approvals', { signal }).then((r) => r.approvals),
  decide: (id: number, decision: 'approve' | 'reject') =>
    opsRequest<{ id: number; status: string; executing?: boolean }>(`api/approvals/${id}/decision`, {
      method: 'POST',
      body: { decision },
    }),
  setKillSwitch: (active: boolean) =>
    opsRequest<{ killSwitch: boolean }>('api/kill-switch', { method: 'POST', body: { active } }),
};
