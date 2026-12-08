import { Tooltip } from '@equinor/eds-core-react/next';
import { useDecisionProblemStats } from '../../../hooks/useDecisionProblemStats';

const formatCount = (value: number) =>
	value >= 10_000
		? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(
				value,
			)
		: value.toString();

/** Size of the decision problem, abbreviated: D decisions, U uncertainties, E edges, EP endpoints. */
export const DecisionProblemStats = () => {
	const { decisions, uncertainties, edges, endpoints, isLoading } = useDecisionProblemStats();
	const summary = isLoading
		? '...'
		: `D:${decisions} U:${uncertainties} E:${edges} EP:${formatCount(endpoints)}`;
	const title = [
		`D: ${decisions} decision nodes in the tree`,
		`U: ${uncertainties} uncertainty nodes in the tree`,
		`E: ${edges} edges in the influence diagram`,
		`EP: ${endpoints.toLocaleString('en')} endpoints of the full tree, before pruning and restrictions`,
	].join(' · ');

	return (
		<Tooltip title={title}>
			<div className='flex flex-col items-start justify-center px-1'>
				<p className='text-text-tertiary text-[10px] uppercase'>Problem</p>
				<p className='text-xs font-medium whitespace-nowrap'>{summary}</p>
			</div>
		</Tooltip>
	);
};
