import { useGetPartialOrder } from '../../../hooks/api/useGetPartialOrder';
import { useSelectedProjectIssues } from '../../../hooks/useSelectedProjectIssues';
import { useDecisionTreeSettings } from '../../../hooks/useDecisionTreeSettings';
import { buildEdgesForNodeBranches } from '../../../utils/buildEdgesForNodeBranches';
import { convertToCompactTreeNode } from '../../../utils/convertToCompactTreeNode';
import { useSelectedProject } from '../ProjectContext';

export const useCompactTree = () => {
	const project = useSelectedProject();
	const issues = useSelectedProjectIssues();
	const { data: partialOrder = [], isError } = useGetPartialOrder(project.id);
	const { settings } = useDecisionTreeSettings();
	const partialOrderIssues = partialOrder
		.map(id => issues.find(issue => issue.id === id))
		.filter(x => x !== undefined);
	const partialOrderNodes = convertToCompactTreeNode(partialOrderIssues, settings);
	const { nodes: anchorNodes, edges } = buildEdgesForNodeBranches(partialOrderNodes, settings);

	return {
		nodes: [...partialOrderNodes, ...anchorNodes],
		edges,
		isError,
	};
};
