import { Background, ReactFlow } from '@xyflow/react';
import { useAtomValue } from 'jotai';
import { EDGE_TYPES, NODE_TYPES, REACT_FLOW_CONFIG } from '../../../config/decisionTree';
import { useGetDecisionTree } from '../../../hooks/api/useGetDecisionTree';
import { useDecisionTree } from '../../../hooks/useDecisionTree';
import { useDecisionTreeInteractionMode } from '../../../hooks/useDecisionTreeInteractionMode';
import { expandedDecisionTreeNodes } from '../../../hooks/useExpandedTreeNodes';
import { useHasInfluenceDiagramError } from '../../../hooks/useHasInfluenceDiagramError';
import { InvalidDiagramDialog } from '../../common/DecisionTree/InvalidDiagramDialog';
import { useSelectedProject } from '../ProjectContext';
import { DecisionTreeToolbar } from './DecisionTreeToolbar';

export const DecisionTree = () => {
	const project = useSelectedProject();
	const expanded = useAtomValue(
		expandedDecisionTreeNodes({ projectId: project.id, treeType: 'decision' }),
	);

	const { data: decisionTree, isFetching } = useGetDecisionTree(project.id, expanded);
	const { reactFlowProps } = useDecisionTreeInteractionMode();

	const { hasError: hasValidationError } = useHasInfluenceDiagramError();
	const { nodes, edges } = useDecisionTree(decisionTree, 'decision');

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
				{hasValidationError && <InvalidDiagramDialog />}
				<Background />
				<DecisionTreeToolbar treeType='decision' nodes={nodes} isFetching={isFetching} />
			</ReactFlow>
		</div>
	);
};
