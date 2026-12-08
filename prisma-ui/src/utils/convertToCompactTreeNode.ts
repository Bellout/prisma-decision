import {
	DEFAULT_DECISION_TREE_SETTINGS,
	DecisionTreeSettings,
} from '../hooks/useDecisionTreeSettings';
import { Issue } from '../validators';

// The compact tree places a card and its branch stubs in one column; with the default
// settings this is the 500 px column the view always had.
export const getCompactTreeColumnWidth = ({ cardWidth, horizontalSpacing }: DecisionTreeSettings) =>
	cardWidth + horizontalSpacing - 150;

export const convertToCompactTreeNode = (
	issues: Issue[],
	settings: DecisionTreeSettings = DEFAULT_DECISION_TREE_SETTINGS,
) => {
	return issues.map((issue, index) => ({
		id: issue?.id,
		type: 'treeNode',
		height: settings.cardHeight,
		width: settings.cardWidth,
		position: {
			x: index * getCompactTreeColumnWidth(settings),
			y: 100,
		},
		data: {
			issueId: issue.id,
			issue: issue,
		},
	}));
};
