import { useMemo } from 'react';
import { convertDecisionTreeToNodesAndEdges } from '../utils/convertDecisionTreeToNodesAndEdges';
import { getDecisionTreeLayout } from '../utils/getDecisionTreeLayout';
import { DecisionTree } from './api/useGetDecisionTree';
import { useDecisionTreeSettings } from './useDecisionTreeSettings';
import { useSelectedDecisionTreePath } from './useSelectedDecisionTreePath';

export const useDecisionTree = (
	decisionTree: DecisionTree | undefined,
	treeType: 'decision' | 'solution',
) => {
	const { selectedPath } = useSelectedDecisionTreePath(treeType);
	const { settings } = useDecisionTreeSettings();
	const { nodes, edges } = useMemo(() => {
		if (!decisionTree) {
			return { nodes: [], edges: [] };
		}
		const { nodes, edges } = convertDecisionTreeToNodesAndEdges({
			tree: decisionTree,
			selectedPath,
		});
		return getDecisionTreeLayout(nodes, edges, settings);
	}, [decisionTree, selectedPath, settings]);

	return {
		nodes,
		edges,
	};
};
