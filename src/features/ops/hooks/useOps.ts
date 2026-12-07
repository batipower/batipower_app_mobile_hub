import { useIsFocused } from 'expo-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { hubOpsApi } from '@/api/hubOps';

import {
  OPS_APPROVALS_KEY,
  OPS_INCIDENTS_KEY,
  OPS_ROOT_KEY,
  OPS_STATUS_KEY,
  opsIncidentKey,
} from '../queryKeys';

/** Relecture rapide : en plein incident, l'état change à la minute. */
const REFRESH_MS = 15_000;

function useLive() {
  return useIsFocused() ? REFRESH_MS : false;
}

export function useOpsStatus() {
  const refetchInterval = useLive();
  return useQuery({
    queryKey: OPS_STATUS_KEY,
    queryFn: ({ signal }) => hubOpsApi.status({ signal }),
    placeholderData: keepPreviousData,
    refetchInterval,
    retry: 1,
  });
}

export function useOpsIncidents() {
  const refetchInterval = useLive();
  return useQuery({
    queryKey: OPS_INCIDENTS_KEY,
    queryFn: ({ signal }) => hubOpsApi.incidents({ signal }),
    placeholderData: keepPreviousData,
    refetchInterval,
    retry: 1,
  });
}

export function useOpsIncident(id: number) {
  const refetchInterval = useLive();
  return useQuery({
    queryKey: opsIncidentKey(id),
    queryFn: ({ signal }) => hubOpsApi.incident(id, { signal }),
    placeholderData: keepPreviousData,
    refetchInterval,
    enabled: Number.isInteger(id),
    retry: 1,
  });
}

export function useOpsApprovals() {
  const refetchInterval = useLive();
  return useQuery({
    queryKey: OPS_APPROVALS_KEY,
    queryFn: ({ signal }) => hubOpsApi.approvals({ signal }),
    placeholderData: keepPreviousData,
    refetchInterval,
    retry: 1,
  });
}

export function useDecideApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'approve' | 'reject' }) =>
      hubOpsApi.decide(id, decision),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OPS_ROOT_KEY }),
  });
}

export function useSetKillSwitch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (active: boolean) => hubOpsApi.setKillSwitch(active),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OPS_ROOT_KEY }),
  });
}
