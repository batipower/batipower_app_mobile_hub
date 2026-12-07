import { Pressable, Text, View } from 'react-native';
import { Copy, KeyRound } from 'lucide-react-native';

import { Card } from '@/components/ui/Card';
import { copyToClipboard } from '@/lib/clipboard';
import { fontSize, makeStyles, monoFontFamily, spacing, useTheme } from '@/theme';

type AgencyDayCodeCardProps = {
  code: string | null;
  /** Jour Europe/Paris `YYYY-MM-DD`. */
  dayKey: string | null;
  loading: boolean;
  error: unknown;
};

/** `2026-12-07` -> `07/12/2026`. */
function formatDayKey(dayKey: string): string {
  const [year, month, day] = dayKey.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Code à donner au vendeur de l'agence : il le saisit en référence de la commande passée au comptoir,
 * ce qui permet de reconnaître ces commandes dans le contrôle des BL.
 */
export function AgencyDayCodeCard({ code, dayKey, loading, error }: AgencyDayCodeCardProps) {
  const styles = useStyles();
  const t = useTheme();

  return (
    <Card>
      <View style={styles.header}>
        <KeyRound size={16} color={t.accentText} />
        <Text style={styles.label}>Code à donner en agence</Text>
        {dayKey ? <Text style={styles.day}>{formatDayKey(dayKey)}</Text> : null}
      </View>

      {code ? (
        <Pressable
          style={({ pressed }) => [styles.codeRow, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Code du jour ${code.split('').join(' ')}. Toucher pour copier.`}
          onPress={() => void copyToClipboard(code, 'Code')}
        >
          <Text style={styles.code} selectable>
            {code}
          </Text>
          <Copy size={18} color={t.textMuted} />
        </Pressable>
      ) : loading ? (
        <View style={styles.skeleton} />
      ) : (
        <Text style={styles.error}>
          {error instanceof Error && error.message
            ? error.message
            : 'Code du jour indisponible pour le moment.'}
        </Text>
      )}

      <Text style={styles.hint}>À saisir en référence de la commande passée en agence.</Text>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: {
    flex: 1,
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color: t.textMuted,
  },
  day: { fontSize: fontSize.xs, color: t.textMuted },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  code: {
    fontFamily: monoFontFamily,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 6,
    color: t.text,
  },
  skeleton: {
    height: 42,
    width: 170,
    marginTop: spacing.sm,
    borderRadius: 8,
    backgroundColor: t.border,
  },
  error: { marginTop: spacing.sm, fontSize: fontSize.sm, color: t.danger },
  hint: { marginTop: spacing.xs, fontSize: fontSize.xs, color: t.textMuted },
}));
