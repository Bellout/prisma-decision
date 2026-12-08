import { useMemo } from 'react';
import { useSelectedProject } from '../components/ProjectPage/ProjectContext';
import { useGetEdges } from './api/useGetEdges';
import { useGetPartialOrder } from './api/useGetPartialOrder';
import { useSelectedProjectIssues } from './useSelectedProjectIssues';

/** Above this many decision and uncertainty nodes, "Expand All" is disabled. */
export const MAX_NODES_FOR_EXPAND_ALL = 7;

export type DecisionProblemStats = {
	/** Decision nodes in the tree (the partial order). */
	decisions: number;
	/** Uncertainty nodes in the tree (the partial order). */
	uncertainties: number;
	/** Influence diagram edges between the project's decision, uncertainty and utility nodes. */
	edges: number;
	/** Endpoints of the full, symmetric tree: the product of the state counts. Pruning and
	 * restrictions can only make the real tree smaller. */
	endpoints: number;
	isLoading: boolean;
};

export const useDecisionProblemStats = (): DecisionProblemStats => {
	const project = useSelectedProject();
	const issues = useSelectedProjectIssues();
	const { edges } = useGetEdges();
	const { data: partialOrder, isLoading } = useGetPartialOrder(project.id);

	return useMemo(() => {
		const treeIssues = (partialOrder ?? [])
			.map(id => issues.find(issue => issue.id === id))
			.filter(issue => issue !== undefined);
		const decisions = treeIssues.filter(issue => issue.type === 'Decision');
		const uncertainties = treeIssues.filter(issue => issue.type === 'Uncertainty');
		const endpoints = treeIssues.reduce((product, issue) => {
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
			endpoints: treeIssues.length > 0 ? endpoints : 0,
			isLoading,
		};
	}, [partialOrder, issues, edges, project.id, isLoading]);
};
