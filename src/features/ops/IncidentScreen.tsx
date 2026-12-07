import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { canManageHubOps } from '@/auth/permissions';
import { Badge, Card } from '@/components/ui';
import { AccessDenied } from '@/features/preparation/components/AccessDenied';
import { ErrorBanner, ListSkeleton } from '@/features/preparation/components/ListState';
import { usePullToRefresh } from '@/features/preparation/hooks/usePullToRefresh';
import { formatDateTime } from '@/lib/format';
import { fontSize, makeStyles, monoFontFamily, spacing, typography, useTheme } from '@/theme';

import { ApprovalCard } from './components/ApprovalCard';
import { useOpsApprovals, useOpsIncident } from './hooks/useOps';
import { actionText, outcomeInfo, severityLabel, severityTone, statusInfo, toIso } from './labels';

const CONFIDENCE: Record<string, string> = { low: 'faible', medium: 'moyenne', high: 'élevée' };

/** Détail d'un incident : diagnostic de l'Enquêteur, actions tentées, et approbation à donner le cas échéant. */
export function IncidentScreen() {
  const { user } = useAuth();
  if (!user) return null;
  return canManageHubOps(user.role) ? (
    <Incident />
  ) : (
    <AccessDenied title="Accès réservé" text="L'exploitation des serveurs est réservée au compte Super Admin." />
  );
}

function Incident() {
  const styles = useStyles();
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const incidentId = Number(id);
  const query = useOpsIncident(incidentId);
  const approvals = useOpsApprovals();
  const { refreshing, onRefresh } = usePullToRefresh(async () => {
    await Promise.all([query.refetch(), approvals.refetch()]);
  });
  const incident = query.data;
  const pending = (approvals.data ?? []).filter((a) => a.incidentId === incidentId);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={t.accentText} />}
    >
      {query.isError ? (
        <ErrorBanner error={query.error} fallback="Impossible de charger l'incident" onRetry={() => void onRefresh()} />
      ) : null}
      {query.isPending ? <ListSkeleton rows={3} height={110} /> : null}

      {incident ? (
        <>
          <View style={styles.row}>
            <Badge label={severityLabel(incident.severity)} tone={severityTone(incident.severity)} />
            <Badge label={statusInfo(incident.status).label} tone={statusInfo(incident.status).tone} />
          </View>
          <Text style={styles.title}>{incident.summary ?? incident.alertname}</Text>
          <Text style={styles.muted}>
            {`VPS ${incident.vps} · ouvert le ${formatDateTime(toIso(incident.openedAt)) ?? '—'}`}
          </Text>

          {pending.map((approval) => (
            <ApprovalCard key={approval.id} approval={approval} />
          ))}

          {incident.diagnosis ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Diagnostic
              </Text>
              <Card contentStyle={styles.card}>
                {incident.diagnosis.degraded ? (
                  <Badge label="Sans modèle IA : collecte simple" tone="amber" />
                ) : null}
                <Text style={styles.text}>{incident.diagnosis.summary}</Text>
                <Text style={styles.muted}>
                  {`Cause probable : ${incident.diagnosis.probableCause} (confiance ${CONFIDENCE[incident.diagnosis.confidence] ?? incident.diagnosis.confidence})`}
                </Text>
                {incident.diagnosis.evidence.map((line, index) => (
                  <Text key={`${index}-${line}`} style={styles.muted}>
                    {`• ${line}`}
                  </Text>
                ))}
                {incident.diagnosis.humanNote ? <Text style={styles.text}>{incident.diagnosis.humanNote}</Text> : null}
              </Card>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Actions
            </Text>
            {incident.actions.length === 0 ? <Text style={styles.muted}>Aucune action tentée ou proposée.</Text> : null}
            {incident.actions.map((action) => {
              const info = outcomeInfo(action.outcome);
              return (
                <Card key={action.id} contentStyle={styles.card}>
                  <View style={styles.row}>
                    <Badge label={info.label} tone={info.tone} />
                    <Badge label={`Niveau ${action.level}`} tone="neutral" />
                    {action.automatic ? <Badge label="Automatique" tone="blue" /> : null}
                  </View>
                  <Text style={styles.text}>{actionText(action)}</Text>
                  {action.reason ? <Text style={styles.muted}>{action.reason}</Text> : null}
                  {action.output ? (
                    <Text style={styles.mono} selectable numberOfLines={12}>
                      {action.output}
                    </Text>
                  ) : null}
                </Card>
              );
            })}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Journal
            </Text>
            <Card contentStyle={styles.card}>
              {incident.events.map((event, index) => (
                <Text key={`${event.at}-${index}`} style={styles.muted}>
                  {`${formatDateTime(toIso(event.at)) ?? ''} · ${event.actor} · ${event.type}`}
                </Text>
              ))}
            </Card>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  scroll: { flex: 1, backgroundColor: t.bg },
  content: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing['4xl'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  title: { fontSize: fontSize.xl, fontWeight: '700', color: t.text },
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.label, color: t.textSubtle, paddingHorizontal: spacing.xs },
  card: { padding: spacing.lg, gap: spacing.sm },
  text: { fontSize: fontSize.sm, lineHeight: 20, color: t.text },
  muted: { fontSize: fontSize.xs, lineHeight: 17, color: t.textMuted },
  mono: { fontSize: 11, lineHeight: 15, color: t.textMuted, fontFamily: monoFontFamily },
}));
