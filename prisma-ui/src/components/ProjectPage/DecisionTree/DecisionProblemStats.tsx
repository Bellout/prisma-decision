import { Tooltip } from '@equinor/eds-core-react/next';
import { useDecisionProblemStats } from '../../../hooks/useDecisionProblemStats';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/** Short form for the tool box: exact below 10,000, compact (e.g. 1.2M, 3.4e+30) above. */
const formatCount = (value: number) => {
	if (value < 10_000) return value.toString();
	if (value < 1e15) return compact.format(value);
	return value.toExponential(1);
};

/** Full form for the tooltip: every digit of an exact count, however large. */
const formatExact = (value: string) => {
	try {
		return BigInt(value).toLocaleString('en');
	} catch {
		return value;
	}
};

/** Size of the decision problem, abbreviated: D decisions, U uncertainties, E edges, EP endpoints. */
export const DecisionProblemStats = () => {
	const { decisions, uncertainties, edges, endpoints, symmetricEndpoints, isLoading } =
		useDecisionProblemStats();

	const upperBound = symmetricEndpoints.toLocaleString('en');
	let ep: string;
	let epTitle: string;
	switch (endpoints.state) {
		case 'ok':
			ep = `${endpoints.approximate ? '≈' : ''}${formatCount(Number(endpoints.value))}`;
			epTitle = `EP: ${endpoints.approximate ? 'about ' : ''}${formatExact(endpoints.value)} endpoints of the tree once the branches that can never occur are removed (restricted options, impossible outcomes, not-applicable nodes); ${upperBound} if every branch could occur`;
			break;
		case 'loading':
			ep = `≤${formatCount(symmetricEndpoints)}`;
			epTitle = `EP: counting the endpoints after removing the branches that can never occur; at most ${upperBound}`;
			break;
		default:
			ep = '–';
			epTitle = `EP: not counted, because ${endpoints.reason}; at most ${upperBound} endpoints if every branch could occur`;
	}

	const summary = isLoading ? '...' : `D:${decisions} U:${uncertainties} E:${edges} EP:${ep}`;
	const title = [
		`D: ${decisions} decision nodes in the tree`,
		`U: ${uncertainties} uncertainty nodes in the tree`,
		`E: ${edges} edges in the influence diagram`,
		epTitle,
	].join(' · ');

	return (
		<Tooltip title={title}>
			<div className='flex flex-col items-start justify-center px-1'>
				<p className='text-text-tertiary text-[10px] uppercase'>Problem</p>
				<p
					className={`text-xs font-medium whitespace-nowrap ${endpoints.state === 'loading' ? 'opacity-60' : ''}`}
				>
					{summary}
				</p>
			</div>
		</Tooltip>
	);
};
