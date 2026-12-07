import * as SecureStore from 'expo-secure-store';

/**
 * Session d'exploitation (ops-sentinel), gardée dans le Keychain à côté des jetons du Hub.
 *
 * Elle est délivrée par ops-sentinel en échange d'un jeton Hub valide et dure 24 h. Elle existe parce que le jeton Hub
 * ne peut plus être renouvelé quand le back est en panne, alors que c'est précisément là qu'il faut pouvoir approuver
 * une action. Effacée à la déconnexion (`clearTokens`).
 */
const KEY = 'bp.ops.session';

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export interface OpsSession {
  token: string;
  /** Expiration (ms epoch). */
  expiresAt: number;
  userId: string;
}

let cache: OpsSession | null = null;
let loaded = false;

export async function getOpsSession(): Promise<OpsSession | null> {
  if (loaded) return cache;
  const raw = await SecureStore.getItemAsync(KEY, OPTIONS);
  loaded = true;
  cache = null;
  if (raw) {
    try {
      const value = JSON.parse(raw) as Partial<OpsSession>;
      if (
        typeof value.token === 'string' &&
        typeof value.expiresAt === 'number' &&
        typeof value.userId === 'string'
      ) {
        cache = { token: value.token, expiresAt: value.expiresAt, userId: value.userId };
      }
    } catch {
      cache = null;
    }
  }
  return cache;
}

export async function setOpsSession(session: OpsSession): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session), OPTIONS);
  cache = session;
  loaded = true;
}

export async function clearOpsSession(): Promise<void> {
  cache = null;
  loaded = true;
  await SecureStore.deleteItemAsync(KEY, OPTIONS);
}
