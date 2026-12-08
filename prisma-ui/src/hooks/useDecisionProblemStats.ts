import { useMemo } from 'react';
import { useSelectedProject } from '../components/ProjectPage/ProjectContext';
import { useGetEdges } from './api/useGetEdges';
import { useGetEndpointCount } from './api/useGetEndpointCount';
import { useGetPartialOrder } from './api/useGetPartialOrder';
import { useSelectedProjectIssues } from './useSelectedProjectIssues';

/** Above this many decision and uncertainty nodes, "Expand All" is disabled. */
export const MAX_NODES_FOR_EXPAND_ALL = 7;

/**
 * Above this many decision and uncertainty nodes the endpoint count is not requested.
 * floor(ln E / ln 2.38) with E = 9.4e8, the endpoints enumeration covers in 3 s, and 2.38
 * states per node, the mean over the research stack's projects (eqx_prisma
 * scripts/dtcount/bench/results/2026-10-16-fastapi-container.md). Below it the counter
 * still refuses, and the field shows "–", when its own prediction exceeds 3 s.
 */
export const MAX_NODES_FOR_ENDPOINT_COUNT = 23;

/** The endpoint count after structural pruning, or why there is none. */
export type EndpointsAfterPruning =
	| { state: 'loading' }
	| { state: 'ok'; value: string; approximate: boolean }
	| { state: 'unavailable'; reason: string };

export type DecisionProblemStats = {
	/** Decision nodes in the tree (the partial order). */
	decisions: number;
	/** Uncertainty nodes in the tree (the partial order). */
	uncertainties: number;
	/** Influence diagram edges between the project's decision, uncertainty and utility nodes. */
	edges: number;
	/** Endpoints of the full, symmetric tree: the product of the state counts. An upper
	 * bound for the count after pruning. */
	symmetricEndpoints: number;
	/** Endpoints once the branches that can never occur are removed (restricted options,
	 * impossible outcomes, N/A states of totally restricted nodes, dead ends). */
	endpoints: EndpointsAfterPruning;
	isLoading: boolean;
};

export const useDecisionProblemStats = (): DecisionProblemStats => {
	const project = useSelectedProject();
	const issues = useSelectedProjectIssues();
	const { edges } = useGetEdges();
	const { data: partialOrder, isLoading } = useGetPartialOrder(project.id);
	const treeNodeCount = partialOrder?.length ?? 0;
	const countable = treeNodeCount > 0 && treeNodeCount <= MAX_NODES_FOR_ENDPOINT_COUNT;
	const endpointCount = useGetEndpointCount(project.id, countable);

	const endpoints = useMemo((): EndpointsAfterPruning => {
		if (treeNodeCount > MAX_NODES_FOR_ENDPOINT_COUNT)
			return {
				state: 'unavailable',
				reason: `the tree has ${treeNodeCount} decision and uncertainty nodes, more than the ${MAX_NODES_FOR_ENDPOINT_COUNT} it is counted for`,
			};
		if (endpointCount.isError)
			return { state: 'unavailable', reason: 'the endpoint counter is unavailable' };
		const data = endpointCount.data;
		if (!data) return { state: 'loading' };
		if (data.status === 'ok' && data.ep !== null)
			return { state: 'ok', value: data.ep, approximate: false };
		if (data.status === 'ok' && data.ep_float)
			return { state: 'ok', value: data.ep_float, approximate: true };
		if (data.status === 'too_large' || data.status === 'timeout')
			return { state: 'unavailable', reason: 'counting would take longer than 3 seconds' };
		return { state: 'unavailable', reason: data.reason ?? 'the model cannot be counted' };
	}, [treeNodeCount, endpointCount.isError, endpointCount.data]);

	return useMemo(() => {
		const treeIssues = (partialOrder ?? [])
			.map(id => issues.find(issue => issue.id === id))
			.filter(issue => issue !== undefined);
		const decisions = treeIssues.filter(issue => issue.type === 'Decision');
		const uncertainties = treeIssues.filter(issue => issue.type === 'Uncertainty');
		const symmetricEndpoints = treeIssues.reduce((product, issue) => {
			const states =
				issue.type === 'Decision'
					? issue.decision.options.length
					: issue.uncertainty.outcomes.length;
			return product * Math.max(states, 1);
		}, 1);

		const diagramIssueIds = new Set(
			issues
				.filter(issue => ['Decision', 'Uncertainty', 'Utility'].includes(issue.type))
				.map(issue => issue.id),
		);
		const diagramEdges = edges.filter(
			edge =>
				edge.project_id === project.id &&
				!!edge.tail_issue_id &&
				!!edge.head_issue_id &&
				diagramIssueIds.has(edge.tail_issue_id) &&
				diagramIssueIds.has(edge.head_issue_id),
		);

		return {
			decisions: decisions.length,
			uncertainties: uncertainties.length,
			edges: diagramEdges.length,
			symmetricEndpoints: treeIssues.length > 0 ? symmetricEndpoints : 0,
			endpoints,
			isLoading,
		};
	}, [partialOrder, issues, edges, project.id, isLoading, endpoints]);
};
