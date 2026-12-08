import { Node } from '@xyflow/react';
import { useAtom } from 'jotai';
import { useEffect, useState } from 'react';
import {
	MAX_NODES_FOR_EXPAND_ALL,
	useDecisionProblemStats,
} from '../../../hooks/useDecisionProblemStats';
import { expandedDecisionTreeNodes, isSameDecisionPath } from '../../../hooks/useExpandedTreeNodes';
import { ToolbarButton } from '../../common/DraggableToolbar/Toolbar';
import { useSelectedProject } from '../ProjectContext';

type ExpandNodeData = {
	statePath?: string[];
	expandPathSegment?: string;
};

type TreeType = 'decision' | 'solution';

const getExpandablePaths = (nodes: Node[]) =>
	nodes.flatMap(node => {
		if (node.type !== 'expandNode') return [];

		const { statePath, expandPathSegment } = node.data as ExpandNodeData;
		if (!statePath || !expandPathSegment) return [];

		return [[...statePath, expandPathSegment]];
	});

/**
 * Expands the whole tree: every expand node is opened, the next level is fetched, and its
 * expand nodes are opened in turn until none are left. Disabled above
 * MAX_NODES_FOR_EXPAND_ALL decision and uncertainty nodes, where the full tree is too large.
 */
export const ExpandAllDecisionTreeNodes = ({
	nodes,
	treeType,
	isFetching,
}: {
	nodes: Node[];
	treeType: TreeType;
	isFetching: boolean;
}) => {
	const project = useSelectedProject();
	const [expandedPaths, setExpandedPaths] = useAtom(
		expandedDecisionTreeNodes({ projectId: project.id, treeType }),
	);
	const { decisions, uncertainties, isLoading } = useDecisionProblemStats();
	const [isExpandingAll, setIsExpandingAll] = useState(false);

	const nodeCount = decisions + uncertainties;
	const tooLarge = nodeCount > MAX_NODES_FOR_EXPAND_ALL;
	const newPaths = getExpandablePaths(nodes).filter(
		path => !expandedPaths.some(expandedPath => isSameDecisionPath(expandedPath, path)),
	);

	useEffect(() => {
		if (!isExpandingAll || isFetching) return;
		if (newPaths.length === 0) {
			setIsExpandingAll(false);
			return;
		}
		setExpandedPaths(currentPaths => [...currentPaths, ...newPaths]);
	}, [isExpandingAll, isFetching, newPaths, setExpandedPaths]);

	const disabled = isLoading || tooLarge || isExpandingAll || newPaths.length === 0;
	const tooltip = tooLarge
		? `Expand All is available for trees with at most ${MAX_NODES_FOR_EXPAND_ALL} decision and uncertainty nodes (this one has ${nodeCount})`
		: 'Expand every branch of the tree';

	return (
		<ToolbarButton
			tooltip={tooltip}
			onClick={() => setIsExpandingAll(true)}
			disabled={disabled}
		>
			{isExpandingAll ? 'Expanding…' : 'Expand All'}
		</ToolbarButton>
	);
};

export const CollapseAllDecisionTreeNodes = ({ treeType }: { treeType: TreeType }) => {
	const project = useSelectedProject();
	const [expandedPaths, setExpandedPaths] = useAtom(
		expandedDecisionTreeNodes({ projectId: project.id, treeType }),
	);
	return (
		<ToolbarButton
			tooltip='Collapse every branch of the tree'
			onClick={() => setExpandedPaths([])}
			disabled={expandedPaths.length === 0}
		>
			Collapse All
		</ToolbarButton>
	);
};
