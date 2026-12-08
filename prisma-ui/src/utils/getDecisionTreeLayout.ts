import dagre from '@dagrejs/dagre';
import { Edge, Node } from '@xyflow/react';
import {
	DEFAULT_DECISION_TREE_SETTINGS,
	DecisionTreeSettings,
} from '../hooks/useDecisionTreeSettings';

// The layout box is slightly wider than the card, as it always was (354 for a 350 card).
const layoutMargin = 4;
// Expand and end nodes are laid out 80 high, or as high as the card when that is lower.
const maxPlainNodeHeight = 80;

export const getDecisionTreeLayout = (
	nodes: Node[],
	edges: Edge[],
	settings: DecisionTreeSettings = DEFAULT_DECISION_TREE_SETTINGS,
	direction = 'LR',
) => {
	const { cardWidth, cardHeight, horizontalSpacing, verticalSpacing } = settings;
	const nodeWidth = cardWidth + layoutMargin;
	const heightOf = (node: Node) =>
		node.type === 'treeNode' ? cardHeight : Math.min(cardHeight, maxPlainNodeHeight);
	const dagreGraph = new dagre.graphlib.Graph()
		.setDefaultEdgeLabel(() => ({}))
		.setGraph({
			rankdir: direction,
			edgesep: 150,
			nodesep: verticalSpacing,
			ranksep: horizontalSpacing,
		});

	nodes.forEach(node => {
		dagreGraph.setNode(node.id, { width: nodeWidth, height: heightOf(node) });
	});

	edges.forEach(edge => {
		dagreGraph.setEdge(edge.source, edge.target);
	});

	dagre.layout(dagreGraph, {
		disableOptimalOrderHeuristic: true,
	});

	const newNodes = nodes.map(node => {
		const nodeWithPosition = dagreGraph.node(node.id);
		const newNode = {
			...node,
			height: heightOf(node),
			width: node.type === 'treeNode' ? cardWidth : node.width,
			position: {
				x: nodeWithPosition.x - nodeWidth / 2,
				y: nodeWithPosition.y - heightOf(node) / 2,
			},
		};

		return newNode;
	});

	const newEdges = edges.map(edge => {
		return {
			...edge,
			targetHandle: 'left',
			sourceHandle: 'right',
		};
	});

	return { nodes: newNodes, edges: newEdges };
};
