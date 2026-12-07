import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricResult = { ok: true } | { ok: false; reason: string; cancelled: boolean };

/**
 * Demande Face ID / empreinte (ou, à défaut, le code de l'appareil) avant une action sensible.
 *
 * Garde-fou côté téléphone uniquement : le serveur ne voit pas cette vérification. Elle protège contre un téléphone
 * déverrouillé laissé à quelqu'un, pas contre un jeton volé (voir les limites dans README d'ops-sentinel).
 */
export async function confirmWithBiometrics(message: string): Promise<BiometricResult> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  if (level === LocalAuthentication.SecurityLevel.NONE) {
    return {
      ok: false,
      cancelled: false,
      reason: "Configurez un code, Face ID ou une empreinte sur l'appareil pour valider une action d'exploitation.",
    };
  }
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: message,
    cancelLabel: 'Annuler',
    fallbackLabel: 'Utiliser le code',
  });
  if (result.success) return { ok: true };
  const cancelled = ['user_cancel', 'app_cancel', 'system_cancel'].includes(result.error);
  return {
    ok: false,
    cancelled,
    reason: cancelled ? 'Validation annulée.' : 'Authentification refusée ou indisponible.',
  };
}
