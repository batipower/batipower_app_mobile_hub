import { Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ServerCog, ShieldCheck } from 'lucide-react-native';
import { toast } from 'sonner-native';

import { useAuth } from '@/auth/AuthProvider';
import { canManageHubOps } from '@/auth/permissions';
import { Badge, Card } from '@/components/ui';
import { AccessDenied } from '@/features/preparation/components/AccessDenied';
import { EmptyState, ErrorBanner, ListSkeleton } from '@/features/preparation/components/ListState';
import { usePullToRefresh } from '@/features/preparation/hooks/usePullToRefresh';
import { formatRelative } from '@/lib/format';
import { fontSize, makeStyles, spacing, typography, useTheme } from '@/theme';

import { ApprovalCard } from './components/ApprovalCard';
import { useOpsApprovals, useOpsIncidents, useOpsStatus, useSetKillSwitch } from './hooks/useOps';
import { severityLabel, severityTone, statusInfo, toIso } from './labels';

const MODE_LABEL: Record<string, string> = {
  shadow: 'Shadow (observe, n’exécute rien)',
  assist: 'Assist (tout est soumis à approbation)',
  auto: 'Auto (niveau 1 seul, niveau 2 approuvé)',
};

/** Exploitation des serveurs (SUPERADMIN) : état, demandes d'approbation, incidents récents, kill switch. */
export function OpsScreen() {
  const { user } = useAuth();
  if (!user) return null;
  return canManageHubOps(user.role) ? (
    <Ops />
  ) : (
    <AccessDenied title="Accès réservé" text="L'exploitation des serveurs est réservée au compte Super Admin." />
  );
}

function Ops() {
  const styles = useStyles();
  const t = useTheme();
  const status = useOpsStatus();
  const approvals = useOpsApprovals();
  const incidents = useOpsIncidents();
  const killSwitch = useSetKillSwitch();
  const { refreshing, onRefresh } = usePullToRefresh(async () => {
    await Promise.all([status.refetch(), approvals.refetch(), incidents.refetch()]);
  });

  const error = status.error ?? approvals.error ?? incidents.error;
  const pending = approvals.data ?? [];
  const s = status.data;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={t.accentText} />}
    >
      {error && !s ? (
        <ErrorBanner error={error} fallback="Impossible de joindre ops-sentinel" onRetry={() => void onRefresh()} />
      ) : null}
      {status.isPending ? <ListSkeleton rows={3} height={90} /> : null}

      {s ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            État
          </Text>
          <Card contentStyle={styles.card}>
            <View style={styles.row}>
              <Badge label={s.ok ? 'Chaîne d’alerte OK' : 'Dégradé'} tone={s.ok ? 'green' : 'red'} />
              <Text style={styles.muted}>{s.openIncidents} incident(s) ouvert(s)</Text>
            </View>
            <Text style={styles.text}>Mode : {MODE_LABEL[s.mode] ?? s.mode}</Text>
            {s.problems.map((problem) => (
              <Text key={problem} style={[styles.text, { color: t.danger }]}>
                {problem}
              </Text>
            ))}
            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={styles.switchLabel}>Kill switch</Text>
                <Text style={styles.muted}>Actif : plus aucune action, diagnostic seul (y compris pour les actions déjà approuvées).</Text>
              </View>
              <Switch
                value={s.killSwitch}
                disabled={killSwitch.isPending}
                onValueChange={(active) =>
                  killSwitch.mutate(active, {
                    onError: (e) => toast.error(e instanceof Error ? e.message : 'Changement refusé.'),
                  })
                }
                accessibilityLabel="Kill switch des agents d'exploitation"
              />
            </View>
          </Card>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {`Approbations en attente${pending.length ? ` (${pending.length})` : ''}`}
        </Text>
        {approvals.isPending ? <ListSkeleton rows={1} height={140} /> : null}
        {approvals.data && pending.length === 0 ? (
          <EmptyState icon={<ShieldCheck size={24} color={t.textMuted} />} title="Rien à approuver" />
        ) : null}
        {pending.map((approval) => (
          <ApprovalCard key={approval.id} approval={approval} />
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Incidents récents
        </Text>
        {incidents.isPending ? <ListSkeleton rows={3} height={80} /> : null}
        {incidents.data && incidents.data.length === 0 ? (
          <EmptyState icon={<ServerCog size={24} color={t.textMuted} />} title="Aucun incident" />
        ) : null}
        {incidents.data?.map((incident) => {
          const info = statusInfo(incident.status);
          return (
            <Pressable
              key={incident.id}
              accessibilityRole="button"
              accessibilityLabel={`Incident ${incident.id} : ${incident.summary ?? incident.alertname}`}
              onPress={() => router.push({ pathname: '/hub/exploitation/[id]', params: { id: String(incident.id) } })}
            >
              <Card contentStyle={styles.card}>
                <View style={styles.row}>
                  <Badge label={severityLabel(incident.severity)} tone={severityTone(incident.severity)} />
                  <Badge label={info.label} tone={info.tone} />
                  <Text style={[styles.muted, styles.right]}>{formatRelative(toIso(incident.openedAt))}</Text>
                </View>
                <Text style={styles.incidentTitle} numberOfLines={2}>
                  {incident.summary ?? incident.alertname}
                </Text>
                <Text style={styles.muted}>VPS : {incident.vps}</Text>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  scroll: { flex: 1, backgroundColor: t.bg },
  content: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing['4xl'] },
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.label, color: t.textSubtle, paddingHorizontal: spacing.xs },
  card: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  right: { marginLeft: 'auto' },
  text: { fontSize: fontSize.sm, color: t.text },
  muted: { fontSize: fontSize.xs, lineHeight: 17, color: t.textMuted },
  incidentTitle: { fontSize: fontSize.sm, fontWeight: '600', color: t.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  switchText: { flex: 1, gap: 2 },
  switchLabel: { fontSize: fontSize.sm, fontWeight: '600', color: t.text },
}));
