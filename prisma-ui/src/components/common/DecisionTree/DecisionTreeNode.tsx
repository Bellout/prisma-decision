import { Handle, Node, NodeProps, Position } from '@xyflow/react';
import { Fragment } from 'react';
import { useLocation } from 'react-router';
import { isDecisionPathSelected } from '../../../hooks/useExpandedTreeNodes';
import { useSelectedDecisionTreePath } from '../../../hooks/useSelectedDecisionTreePath';
import { useSelectedProjectIssues } from '../../../hooks/useSelectedProjectIssues';
import { useDecisionTreeSettings } from '../../../hooks/useDecisionTreeSettings';
import { cn } from '../../../utils/cn';
import {
	IssueCard,
	IssueCardContent,
	IssueCardDeleteMenuItem,
	IssueCardEditMenuItem,
	IssueCardHeader,
	IssueCardMenu,
} from '../Cards/IssueCard';

const handlePositions = [Position.Left, Position.Right];

export const DecisionTreeNode = ({
	data,
	id,
}: NodeProps<
	Node<{
		issueId: string;
		statePath?: string[];
		expectedValue?: number | null;
		isBestOption?: boolean;
	}>
>) => {
	const location = useLocation();
	const treeType = location.pathname.includes('solution') ? 'solution' : 'decision';
	const issues = useSelectedProjectIssues();
	const issue = issues.find(issue => issue.id === data.issueId);
	const { selectedPath, selectPath } = useSelectedDecisionTreePath(treeType);
	const statePath = data.statePath || [];
	const selected = isDecisionPathSelected(selectedPath, statePath);
	const { settings } = useDecisionTreeSettings();
	if (!issue) return null;
	return (
		<>
			<div
				onClick={() => {
					selectPath(statePath.length > 0 ? statePath : null);
				}}
			>
				{handlePositions.map(position => (
					<Fragment key={`${id}-${position}`}>
						<Handle
							type='source'
							position={position}
							id={position}
							className='bg-primary-resting! z-1 mr-1.5! h-3! w-3! opacity-0!'
							isConnectable={false}
						/>
						<Handle
							type='target'
							position={position}
							id={position}
							className='bg-primary-resting! z-1 h-3! w-3! opacity-0!'
							isConnectable={false}
						/>
					</Fragment>
				))}
				<div
					className='overflow-hidden'
					style={{ width: settings.cardWidth, height: settings.cardHeight }}
				>
					<IssueCard
						issue={issue}
						className='h-full min-w-0!'
						includeBorder
						selected={selected}
					>
						<IssueCardHeader>
							<IssueCardMenu>
								<IssueCardEditMenuItem dialog={false} />
								<IssueCardDeleteMenuItem />
							</IssueCardMenu>
						</IssueCardHeader>
						<IssueCardContent nameClassName='truncate' />
					</IssueCard>
				</div>
			</div>
			{typeof data.expectedValue === 'number' && (
				<div className='absolute top-1/2 -right-3 translate-x-full -translate-y-full'>
					<p
						title={
							data.isBestOption
								? 'Best option: the maximum expected value'
								: undefined
						}
						className={cn('text-text-danger whitespace-nowrap dark:text-red-400', {
							'border-text-danger rounded-xs border px-1 dark:border-red-400':
								data.isBestOption,
						})}
					>
						<span className='font-semibold'>EV = </span>
						{parseFloat(data.expectedValue.toFixed(3))}
					</p>
				</div>
			)}
		</>
	);
};
