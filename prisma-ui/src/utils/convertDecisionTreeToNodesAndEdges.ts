import { DecisionPath, DecisionTree } from '../hooks/api/useGetDecisionTree';
import { isDecisionPathSelected } from '../hooks/useExpandedTreeNodes';
import { buildDecisionTreeEdge } from './buildDecisionTreeEdge';
import { convertToDecisionTreeNode } from './convertToDecisionTreeNode';
import { convertToOutputNode } from './convertToOutputNode';
import { Node, Edge } from '@xyflow/react';

// A decision node's expected value is the maximum over its options, so the option whose
// expected value equals its parent's is the best one. Known from the parent alone: the
// sibling branches need not be loaded.
const isSameExpectedValue = (a: number, b: number) =>
	Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

export const convertDecisionTreeToNodesAndEdges = ({
	selectedPath,
	tree,
	depth = 0,
}: ConvertDecisionTreeToNodesAndEdgesArgs) => {
	const nodes: Node[] = [];
	const edges: Edge[] = [];
	const walk = (
		node: DecisionTree,
		depth = 0,
		statePath: string[] = [],
		parentDecisionExpectedValue?: number,
	) => {
		const expectedValue = node.expected_value;
		const nodeId = node.id;
		const isEndPoint = node.type === 'End';

		if (isEndPoint) {
			const newNode = convertToOutputNode(
				{
					cumulative_probability: node.cumulative_probability,
					id: node.id,
					value: node.endpoint_value,
				},
				node.id,
				statePath,
			);
			return nodes.push(newNode);
		}

		const isBestOption =
			typeof parentDecisionExpectedValue === 'number' &&
			typeof expectedValue === 'number' &&
			isSameExpectedValue(expectedValue, parentDecisionExpectedValue);
		const newNode = convertToDecisionTreeNode(
			node.issue_id,
			'treeNode',
			nodeId,
			statePath,
			expectedValue,
			undefined,
			isBestOption,
		);
		nodes.push(newNode);

		node.utilities.forEach(utility => {
			const stateId = utility.option_id || utility.outcome_id;
			if (!stateId) return;
			const branchPath = [...statePath, stateId];
			const animated = isDecisionPathSelected(selectedPath, branchPath);
			if (utility.pruned) {
				const prunedNodeId = `pruned:${node.id}:${stateId}`;
				const newEdge = buildDecisionTreeEdge(node, prunedNodeId, stateId, animated);
				const prunedNode = convertToDecisionTreeNode(
					node.issue_id,
					'prunedNode',
					prunedNodeId,
					branchPath,
				);
				if (!newEdge) return;
				nodes.push(prunedNode);
				edges.push(newEdge);
				return;
			}

			const matchingChild = node.children.find(c => c.parent_state_id === stateId);

			if (matchingChild) {
				const newEdge = buildDecisionTreeEdge(node, matchingChild.id, stateId, animated);
				if (!newEdge) return;
				edges.push(newEdge);
				walk(
					matchingChild,
					depth + 1,
					branchPath,
					node.type === 'Decision' ? expectedValue : undefined,
				);
				return;
			}
			const expandNodeId = `expand:${node.id}:${stateId}`;
			const newEdge = buildDecisionTreeEdge(node, expandNodeId, stateId, animated);
			const expandNode = convertToDecisionTreeNode(
				node.issue_id,
				'expandNode',
				expandNodeId,
				statePath,
				expectedValue,
				stateId,
			);
			if (!newEdge) return;
			nodes.push(expandNode);
			edges.push(newEdge);
		});
	};
	walk(tree, depth);
	return { nodes, edges };
};

type ConvertDecisionTreeToNodesAndEdgesArgs = {
	tree: DecisionTree;
	selectedPath: DecisionPath | null;
	depth?: number;
	expandable?: boolean;
};
