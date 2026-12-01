import { useEffect, useState } from 'react';
import { useSelectedProjectEdges } from '../../../hooks/useSelectedProjectEdges';
import { Issue } from '../../../validators';

export type SheetView = 'details' | 'table';

const tableLabels: Partial<Record<Issue['type'], string>> = {
	Decision: 'Policy table',
	Uncertainty: 'Probability table',
	Utility: 'Utility table',
};

export const useIssueTableState = (issue: Issue) => {
	const { edges } = useSelectedProjectEdges();
	const parentCount = edges.filter(edge => edge.head_id === issue.node.id).length;
	return {
		label: tableLabels[issue.type],
		disabled: issue.type === 'Utility' && parentCount < 2,
	};
};

/** Right edge of the side navigation: a wide table lets the sheet grow up to it, not over it */
export const useSideNavEdge = () => {
	const [edge, setEdge] = useState(0);
	useEffect(() => {
		const sideNav = document.querySelector('[data-side-nav]');
		if (!sideNav) return;
		const observer = new ResizeObserver(() => setEdge(sideNav.getBoundingClientRect().right));
		observer.observe(sideNav);
		return () => observer.disconnect();
	}, []);
	return edge;
};
