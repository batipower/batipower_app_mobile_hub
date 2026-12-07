import { useState } from 'react';
import { Text, View } from 'react-native';
import { toast } from 'sonner-native';

import type { OpsApproval } from '@/api/hubOps';
import { Badge, Button, Card } from '@/components/ui';
import { confirmWithBiometrics } from '@/lib/biometricConfirm';
import { fontSize, makeStyles, spacing, useTheme } from '@/theme';

import { useDecideApproval } from '../hooks/useOps';
import { actionText, remaining, severityLabel, severityTone } from '../labels';

/**
 * Demande d'approbation d'une action de niveau 2. « Approuver » exige Face ID / empreinte (ou le code de l'appareil) ;
 * « Refuser » n'exécute rien et n'en demande pas.
 */
export function ApprovalCard({ approval }: { approval: OpsApproval }) {
  const styles = useStyles();
  const t = useTheme();
  const decide = useDecideApproval();
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);

  const run = async (decision: 'approve' | 'reject') => {
    setBusy(decision);
    try {
      if (decision === 'approve') {
        const check = await confirmWithBiometrics(`Autoriser : ${actionText(approval)}`);
        if (!check.ok) {
          if (!check.cancelled) toast.error(check.reason);
          return;
        }
      }
      await decide.mutateAsync({ id: approval.id, decision });
      toast.success(
        decision === 'approve' ? 'Action approuvée : exécution en cours.' : 'Action refusée : rien ne sera exécuté.',
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La décision a échoué.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card contentStyle={styles.card}>
      <View style={styles.header}>
        <Badge label={severityLabel(approval.severity)} tone={severityTone(approval.severity)} />
        <Badge label={`Niveau ${approval.level}`} tone="purple" />
        <Text style={[styles.expiry, { color: t.textMuted }]}>expire dans {remaining(approval.expiresAt)}</Text>
      </View>
      <Text style={styles.action} selectable>
        {actionText(approval)}
      </Text>
      {approval.description ? <Text style={styles.description}>{approval.description}</Text> : null}
      {approval.reason ? <Text style={styles.reason}>{approval.reason}</Text> : null}
      {approval.incidentTitle ? <Text style={styles.reason}>Incident : {approval.incidentTitle}</Text> : null}
      <View style={styles.buttons}>
        <Button
          label="Refuser"
          variant="outline"
          onPress={() => void run('reject')}
          disabled={busy !== null}
          loading={busy === 'reject'}
          style={styles.button}
        />
        <Button
          label="Approuver"
          onPress={() => void run('approve')}
          disabled={busy !== null}
          loading={busy === 'approve'}
          style={styles.button}
        />
      </View>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  card: { padding: spacing.lg, gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  expiry: { fontSize: fontSize.xs, marginLeft: 'auto' },
  action: { fontSize: fontSize.base, fontWeight: '700', color: t.text },
  description: { fontSize: fontSize.sm, color: t.text },
  reason: { fontSize: fontSize.xs, lineHeight: 17, color: t.textMuted },
  buttons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  button: { flex: 1 },
}));
