export const OPS_ROOT_KEY = ['hub-ops'] as const;
export const OPS_STATUS_KEY = [...OPS_ROOT_KEY, 'status'] as const;
export const OPS_INCIDENTS_KEY = [...OPS_ROOT_KEY, 'incidents'] as const;
export const OPS_APPROVALS_KEY = [...OPS_ROOT_KEY, 'approvals'] as const;
export const opsIncidentKey = (id: number) => [...OPS_ROOT_KEY, 'incident', id] as const;
