import { Node } from '@xyflow/react';
import { DraggableToolbar } from '../../common/DraggableToolbar/DraggableToolbar';
import { ToolbarGroup, ToolbarSeparator } from '../../common/DraggableToolbar/Toolbar';
import { ZoomControls } from '../../common/DraggableToolbar/ZoomControls';
import { BarMetrics } from '../InfluenceDiagram/InfluenceDiagramToolbar';
import { DecisionProblemStats } from './DecisionProblemStats';
import { DecisionTreeLayoutControls } from './DecisionTreeLayoutControls';
import { DecisionTreeModeToggles } from './DecisionTreeModeToggles';
import {
	CollapseAllDecisionTreeNodes,
	ExpandAllDecisionTreeNodes,
} from './ExpandAllDecisionTreeNodes';

type TreeType = 'decision' | 'solution' | 'compact';

type DecisionTreeToolbarProps = {
	treeType: TreeType;
	/** The rendered tree nodes; the compact tree has nothing to expand. */
	nodes?: Node[];
	isFetching?: boolean;
};

const labels: Record<TreeType, string> = {
	decision: 'Decision tree toolbar',
	solution: 'Solution tree toolbar',
	compact: 'Compact tree toolbar',
};

/** The tool box of the decision, compact and solution tree views. Must render inside ReactFlow. */
export const DecisionTreeToolbar = ({
	treeType,
	nodes = [],
	isFetching = false,
}: DecisionTreeToolbarProps) => (
	<DraggableToolbar aria-label={labels[treeType]}>
		<ToolbarGroup aria-label='Viewport controls'>
			<ZoomControls />
			<DecisionTreeLayoutControls />
		</ToolbarGroup>
		<ToolbarSeparator />
		{treeType !== 'compact' && (
			<>
				<ToolbarGroup aria-label='Tree controls'>
					<ExpandAllDecisionTreeNodes
						nodes={nodes}
						treeType={treeType}
						isFetching={isFetching}
					/>
					<CollapseAllDecisionTreeNodes treeType={treeType} />
				</ToolbarGroup>
				<ToolbarSeparator />
			</>
		)}
		<DecisionTreeModeToggles />
		<ToolbarSeparator />
		<ToolbarGroup aria-label='Problem size'>
			<DecisionProblemStats />
		</ToolbarGroup>
		<ToolbarSeparator />
		<ToolbarGroup aria-label='Expected value metrics'>
			<BarMetrics />
		</ToolbarGroup>
	</DraggableToolbar>
);
