import { Background, ReactFlow } from '@xyflow/react';
import { useAtomValue } from 'jotai';
import { EDGE_TYPES, NODE_TYPES, REACT_FLOW_CONFIG } from '../../../config/decisionTree';
import { useGetSolutionTree } from '../../../hooks/api/useGetSolutionTree';
import { expandedDecisionTreeNodes } from '../../../hooks/useExpandedTreeNodes';
import { useHasInfluenceDiagramError } from '../../../hooks/useHasInfluenceDiagramError';
import { InvalidDiagramDialog } from '../../common/DecisionTree/InvalidDiagramDialog';
import { useDecisionTree } from '../../../hooks/useDecisionTree';
import { useDecisionTreeInteractionMode } from '../../../hooks/useDecisionTreeInteractionMode';
import { DecisionTreeToolbar } from '../DecisionTree/DecisionTreeToolbar';
import { useSelectedProject } from '../ProjectContext';

export const SolutionTree = () => {
	const project = useSelectedProject();
	const expanded = useAtomValue(
		expandedDecisionTreeNodes({ projectId: project.id, treeType: 'solution' }),
	);

	const { data: decisionTree, isFetching } = useGetSolutionTree(project.id, expanded);
	const { reactFlowProps } = useDecisionTreeInteractionMode();

	const { hasError: hasValidationError } = useHasInfluenceDiagramError();
	const { nodes, edges } = useDecisionTree(decisionTree, 'solution');

	return (
		<div className='bg-background-light absolute inset-0 rounded-sm'>
			<ReactFlow
				{...REACT_FLOW_CONFIG}
				{...reactFlowProps}
				nodes={nodes}
				edges={edges}
				nodeTypes={NODE_TYPES}
				edgeTypes={EDGE_TYPES}
			>
				<Background />
				{hasValidationError && <InvalidDiagramDialog />}
				<DecisionTreeToolbar treeType='solution' nodes={nodes} isFetching={isFetching} />
			</ReactFlow>
		</div>
	);
};
