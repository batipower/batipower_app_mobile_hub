import type { OpsAction, OpsIncidentStatus } from '@/api/hubOps';
import type { BadgeTone } from '@/components/ui';

export function severityTone(severity: string): BadgeTone {
  if (severity === 'critical') return 'red';
  if (severity === 'warning') return 'amber';
  return 'neutral';
}

export function severityLabel(severity: string): string {
  if (severity === 'critical') return 'Critique';
  if (severity === 'warning') return 'Avertissement';
  return 'Info';
}

const STATUS: Record<OpsIncidentStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Ouvert', tone: 'red' },
  investigating: { label: 'Enquête', tone: 'blue' },
  awaiting_approval: { label: 'Approbation requise', tone: 'amber' },
  mitigated: { label: 'Action exécutée', tone: 'purple' },
  resolved: { label: 'Résolu', tone: 'green' },
};

export function statusInfo(status: string): { label: string; tone: BadgeTone } {
  return STATUS[status as OpsIncidentStatus] ?? { label: status, tone: 'neutral' };
}

const OUTCOME: Record<string, { label: string; tone: BadgeTone }> = {
  running: { label: 'En cours', tone: 'blue' },
  simulated: { label: 'Simulée (shadow)', tone: 'neutral' },
  blocked: { label: 'Bloquée', tone: 'amber' },
  pending_approval: { label: "En attente d'approbation", tone: 'amber' },
  executed: { label: 'Exécutée', tone: 'green' },
  failed: { label: 'Échec', tone: 'red' },
  rejected: { label: 'Refusée', tone: 'neutral' },
  expired: { label: 'Expirée', tone: 'neutral' },
};

export function outcomeInfo(outcome: string): { label: string; tone: BadgeTone } {
  return OUTCOME[outcome] ?? { label: outcome, tone: 'neutral' };
}

export function actionText(a: Pick<OpsAction, 'action' | 'args' | 'vps'>): string {
  return `${a.action}${a.args.length ? ` ${a.args.join(' ')}` : ''} sur ${a.vps}`;
}

/** « 12 min », « 45 s » ; « expirée » une fois le délai dépassé. */
export function remaining(expiresAt: number, now = Date.now()): string {
  const ms = expiresAt - now;
  if (ms <= 0) return 'expirée';
  const minutes = Math.floor(ms / 60_000);
  return minutes >= 1 ? `${minutes} min` : `${Math.max(1, Math.round(ms / 1000))} s`;
}

export function toIso(ms: number | null): string | null {
  return ms === null ? null : new Date(ms).toISOString();
}
