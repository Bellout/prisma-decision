import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api';

/**
 * Answer of the endpoint-count route: the number of endpoints of the decision tree once
 * the branches that can never occur are removed. Counted outside Prisma by the standalone
 * dtcount procedure (eqx_prisma F019); `ep` is a decimal string because it can exceed
 * Number.MAX_SAFE_INTEGER.
 */
export type EndpointCount = {
	status: 'ok' | 'too_large' | 'timeout' | 'invalid';
	ep: string | null;
	ep_float?: string | null;
	exact?: boolean;
	ep_sym?: string | null;
	reason?: string;
};

/** Under the 'decisionTree' key, so every model edit that refreshes the tree refreshes it. */
export const getEndpointCountQueryKey = (projectId: string) =>
	['decisionTree', 'endpointCount', projectId] as const;

export const useGetEndpointCount = (projectId: string, enabled: boolean) =>
	useQuery({
		queryKey: getEndpointCountQueryKey(projectId),
		queryFn: async () => {
			const response = await apiClient.get<EndpointCount>(
				`/structure/${projectId}/endpoint_count`,
			);
			return response.data;
		},
		enabled,
		retry: false,
	});
