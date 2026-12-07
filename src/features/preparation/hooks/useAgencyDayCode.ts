import { useIsFocused } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { preparationApi } from '@/api/preparation';

import { DRIVERS_TOUR_REFRESH_MS } from '../constants';

/**
 * Code du jour à donner en agence. Relu à chaque retour sur l'écran puis toutes les minutes tant qu'il
 * est affiché : le code de la veille ne reste jamais à l'écran après minuit.
 */
export function useAgencyDayCode() {
  const focused = useIsFocused();

  const query = useQuery({
    queryKey: ['hub-preparation', 'agency-day-code'],
    queryFn: () => preparationApi.getAgencyDayCode(),
    refetchInterval: focused ? DRIVERS_TOUR_REFRESH_MS : false,
    staleTime: 10_000,
  });

  return {
    code: query.data?.code ?? null,
    dayKey: query.data?.dayKey ?? null,
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
}
