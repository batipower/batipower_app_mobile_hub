import { router } from 'expo-router';

/** Page Exploitation (incidents et approbations). */
export function openOps() {
  router.push('/hub/exploitation');
}

/** Détail d'un incident ; la liste est posée dessous pour que le retour natif reste cohérent, y compris à froid. */
export function openOpsIncident(id: number) {
  router.navigate('/hub/exploitation');
  router.push({ pathname: '/hub/exploitation/[id]', params: { id: String(id) } });
}
