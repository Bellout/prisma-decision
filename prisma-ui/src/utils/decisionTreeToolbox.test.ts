import { Edge, Node } from '@xyflow/react';
import { describe, expect, test } from 'vitest';
import { DecisionTree } from '../hooks/api/useGetDecisionTree';
import { DEFAULT_DECISION_TREE_SETTINGS } from '../hooks/useDecisionTreeSettings';
import { convertDecisionTreeToNodesAndEdges } from './convertDecisionTreeToNodesAndEdges';
import { convertToCompactTreeNode, getCompactTreeColumnWidth } from './convertToCompactTreeNode';
import { getDecisionTreeLayout } from './getDecisionTreeLayout';
import { Issue } from '../validators';

const utility = (optionId: string | null, outcomeId: string | null = null) => ({
	option_id: optionId,
	option_name: optionId,
	outcome_id: outcomeId,
	outcome_name: outcomeId,
	utility_value: 0,
	pruned: false,
});

const branch = (
	id: string,
	type: 'Decision' | 'Uncertainty',
	parentStateId: string | null,
	expectedValue: number,
	children: DecisionTree[] = [],
): DecisionTree => ({
	id,
	type,
	issue_id: `issue-${id}`,
	parent_state_id: parentStateId,
	expected_value: expectedValue,
	probabilities: [],
	utilities: children.map(child =>
		type === 'Decision' ? utility(child.parent_state_id) : utility(null, child.parent_state_id),
	),
	children,
});

const bestOptions = (tree: DecisionTree) =>
	convertDecisionTreeToNodesAndEdges({ tree, selectedPath: null })
		.nodes.filter(node => node.type === 'treeNode' && node.data.isBestOption)
		.map(node => node.id);

describe('best option at a decision', () => {
	test('is the child whose expected value equals the decision', () => {
		const tree = branch('root', 'Decision', null, 77.5, [
			branch('drill', 'Uncertainty', 'drill', 77.5),
			branch('skip', 'Uncertainty', 'skip', -10),
		]);
		expect(bestOptions(tree)).toEqual(['drill']);
	});

	test('marks every tied option and never the root', () => {
		const tree = branch('root', 'Decision', null, 20, [
			branch('a', 'Uncertainty', 'a', 20),
			branch('b', 'Uncertainty', 'b', 20),
		]);
		expect(bestOptions(tree)).toEqual(['a', 'b']);
	});

	test('does not mark the outcomes of an uncertainty', () => {
		const tree = branch('root', 'Uncertainty', null, 30, [
			branch('high', 'Decision', 'high', 30),
			branch('low', 'Decision', 'low', 30),
		]);
		expect(bestOptions(tree)).toEqual([]);
	});
});

const treeNode = (id: string): Node => ({
	id,
	type: 'treeNode',
	position: { x: 0, y: 0 },
	data: {},
	height: 100,
	width: 350,
});
const plainNode = (id: string): Node => ({
	id,
	type: 'outputNode',
	position: { x: 0, y: 0 },
	data: {},
	height: 80,
	width: 1,
});
const edge = (source: string, target: string): Edge => ({
	id: `${source}-${target}`,
	source,
	target,
});

describe('tree layout follows the card settings', () => {
	const nodes = [treeNode('a'), treeNode('b'), plainNode('end')];
	const edges = [edge('a', 'b'), edge('b', 'end')];
	const byId = (laidOut: Node[]) => Object.fromEntries(laidOut.map(node => [node.id, node]));

	test('the defaults are the size the cards had before the settings existed', () => {
		const laidOut = byId(getDecisionTreeLayout(nodes, edges).nodes);
		expect([laidOut.a.width, laidOut.a.height]).toEqual([350, 100]);
		expect(laidOut.end.height).toBe(80);
		// 354 layout box + 300 between ranks
		expect(laidOut.b.position.x - laidOut.a.position.x).toBe(654);
	});

	test('a wider, lower card moves the next rank and shrinks every node', () => {
		const settings = { ...DEFAULT_DECISION_TREE_SETTINGS, cardWidth: 400, cardHeight: 60 };
		const laidOut = byId(getDecisionTreeLayout(nodes, edges, settings).nodes);
		expect([laidOut.a.width, laidOut.a.height]).toEqual([400, 60]);
		expect(laidOut.end.height).toBe(60);
		expect(laidOut.b.position.x - laidOut.a.position.x).toBe(704);
	});
});

test('the compact tree keeps its 500 px column at the defaults and follows the card width', () => {
	expect(getCompactTreeColumnWidth(DEFAULT_DECISION_TREE_SETTINGS)).toBe(500);

	const issues = [{ id: 'one' }, { id: 'two' }] as Issue[];
	const settings = { ...DEFAULT_DECISION_TREE_SETTINGS, cardWidth: 450, cardHeight: 120 };
	const [first, second] = convertToCompactTreeNode(issues, settings);
	expect([first.width, first.height]).toEqual([450, 120]);
	expect(second.position.x - first.position.x).toBe(600);
});
