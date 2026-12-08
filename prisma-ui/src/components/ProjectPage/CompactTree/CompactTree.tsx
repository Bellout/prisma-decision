import { Background, ReactFlow } from '@xyflow/react';
import { InvalidDiagramDialog } from '../../common/DecisionTree/InvalidDiagramDialog';
import { useCompactTree } from './useCompactTree';
import { useDecisionTreeInteractionMode } from '../../../hooks/useDecisionTreeInteractionMode';
import { DecisionTreeToolbar } from '../DecisionTree/DecisionTreeToolbar';
import { EDGE_TYPES, NODE_TYPES, REACT_FLOW_CONFIG } from '../../../config/compactTree';

export const CompactTree = () => {
	const { nodes, edges, isError } = useCompactTree();
	const { reactFlowProps } = useDecisionTreeInteractionMode();
	return (
		<div className='bg-background-light absolute inset-0 rounded-sm'>
			<ReactFlow
				nodes={nodes}
				edges={edges}
				{...REACT_FLOW_CONFIG}
				{...reactFlowProps}
				nodeTypes={NODE_TYPES}
				edgeTypes={EDGE_TYPES}
			>
				<Background />
				{isError && <InvalidDiagramDialog />}
				<DecisionTreeToolbar treeType='compact' />
			</ReactFlow>
		</div>
	);
};
