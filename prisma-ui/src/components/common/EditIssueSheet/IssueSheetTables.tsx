import { Button } from '@equinor/eds-core-react';
import { useCallback } from 'react';
import { cn } from '../../../utils/cn';
import { Issue } from '../../../validators';
import { PolicyTable } from '../../ProjectPage/InfluenceDiagram/PolicyTable/PolicyTable';
import { ProbabilityTable } from '../../ProjectPage/InfluenceDiagram/ProbabilityTable/ProbabilityTable';
import { UtilityTable } from '../../ProjectPage/InfluenceDiagram/UtilityTable/UtilityTable';
import { SheetView, useIssueTableState } from './useIssueSheetTable';

export const SheetViewToggle = ({
	issue,
	view,
	onChange,
}: {
	issue: Issue;
	view: SheetView;
	onChange: (view: SheetView) => void;
}) => {
	const { label, disabled } = useIssueTableState(issue);
	if (!label) return null;
	return (
		<Button.Toggle selectedIndexes={[view === 'table' ? 1 : 0]} className='self-start'>
			<Button onClick={() => onChange('details')}>Details</Button>
			<Button
				onClick={() => onChange('table')}
				disabled={disabled}
				title={disabled ? 'Connect 2+ parent nodes to enable utility table' : undefined}
			>
				{label}
			</Button>
		</Button.Toggle>
	);
};

/**
 * The table the sheet shows in its Table view. Reports the width it needs so the sheet can grow.
 * The probability table scrolls sideways inside the sheet, so its wrapper can't tell how wide the
 * table wants to be: measure the tables themselves. The width only grows while the table is open,
 * so switching to a model's smaller definition view keeps the width the full table needs.
 */
export const IssueSheetTable = ({
	issue,
	onClose,
	onWidthChange,
	className,
}: {
	issue: Issue;
	onClose: () => void;
	onWidthChange: (width: number) => void;
	className?: string;
}) => {
	const measureTables = issue.type === 'Uncertainty';
	const measureRef = useCallback(
		(node: HTMLDivElement | null) => {
			if (!node) return;
			// A table's own width plus the vertical scrollbar of the area it scrolls in
			const tableWidth = (table: HTMLTableElement) => {
				const scroller = table.closest<HTMLElement>('.overflow-auto');
				return (
					table.offsetWidth + (scroller ? scroller.offsetWidth - scroller.clientWidth : 0)
				);
			};
			let widest = 0;
			const measure = () => {
				if (!measureTables) return onWidthChange(node.offsetWidth);
				widest = Math.max(widest, ...[...node.querySelectorAll('table')].map(tableWidth));
				onWidthChange(widest);
			};
			const resize = new ResizeObserver(measure);
			const observe = () => {
				resize.disconnect();
				resize.observe(node);
				node.querySelectorAll('table').forEach(table => resize.observe(table));
				measure();
			};
			const mutation = new MutationObserver(observe);
			if (measureTables) mutation.observe(node, { childList: true, subtree: true });
			observe();
			return () => {
				resize.disconnect();
				mutation.disconnect();
			};
		},
		[measureTables, onWidthChange],
	);

	return (
		<div
			ref={measureRef}
			className={cn(className, {
				'w-max': !measureTables,
				'min-h-0 w-full min-w-0 flex-1': measureTables,
			})}
		>
			{issue.type === 'Decision' && (
				<PolicyTable issue={issue} selected={false} onClose={onClose} />
			)}
			{issue.type === 'Uncertainty' && (
				<ProbabilityTable issue={issue} selected={false} onClose={onClose} embedded />
			)}
			{issue.type === 'Utility' && (
				<UtilityTable issue={issue} selected={false} onClose={onClose} />
			)}
		</div>
	);
};
