import { useEffect } from 'react';
import { AppState } from 'react-native';

import { ensureOpsSession } from '@/api/hubOps';

/**
 * Garde une session d'exploitation fraîche pour le SUPERADMIN : à l'ouverture et à chaque retour au premier plan,
 * on l'échange en tâche de fond tant que le back répond. Ainsi, le jour où il tombe, la session déjà obtenue permet
 * encore d'approuver une action. Les échecs sont silencieux (ops-sentinel absent, hors ligne…) : c'est de l'anticipation.
 */
export function useOpsSessionWarmup(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const warm = () => void ensureOpsSession().catch(() => undefined);
    warm();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') warm();
    });
    return () => subscription.remove();
  }, [enabled]);
}
