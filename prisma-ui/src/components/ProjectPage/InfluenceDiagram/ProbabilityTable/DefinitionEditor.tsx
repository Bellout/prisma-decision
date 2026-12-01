import {
	Popover,
	PopoverDisclosure,
	PopoverHeading,
	PopoverProvider,
	usePopoverStore,
} from '@ariakit/react';
import { Button, Icon, TextField } from '@equinor/eds-core-react/next';
import { close, reorder } from '@equinor/eds-icons';
import { useEffect, useState } from 'react';
import { NormalCurve, SliderField } from './NormalCurve';
import { OutcomeOrderList } from './OutcomeOrderList';
import {
	Definition,
	defaultDefinition,
	fromPosition,
	getDefinitionProbabilities,
	NonManualDefinition,
	toPosition,
	toScale,
} from './probabilityTableMath';
import { formatProbability } from './probabilityFormat';
import { cn } from '../../../../utils/cn';

type NonManualType = NonManualDefinition['type'];

const fields: Record<NonManualType, { key: string; label: string; help?: string }[]> = {
	BellCurve: [
		{ key: 'centre', label: 'Centre' },
		{ key: 'sd', label: 'Spread (standard deviation, in outcomes)' },
	],
	Uniform: [
		{ key: 'min', label: 'Min' },
		{ key: 'max', label: 'Max' },
	],
	Triangular: [
		{ key: 'min', label: 'Min' },
		{ key: 'mode', label: 'Most likely' },
		{ key: 'max', label: 'Max' },
	],
	Expression: [{ key: 'expression', label: 'Weight f(x)' }],
};

const titles: Record<NonManualType, string> = {
	BellCurve: 'Shape distribution',
	Triangular: 'Shape distribution',
	Uniform: 'Uniform distribution',
	Expression: 'Expression',
};

/** The Bell-curve picker switches between these shapes */
const shapes = [
	{ type: 'BellCurve', label: 'Bell' },
	{ type: 'Triangular', label: 'Triangular' },
] as const;
const isShape = (type: NonManualType) => type === 'BellCurve' || type === 'Triangular';

const round = (value: number) => String(Number(value.toFixed(2)));

/** Bell-curve centre and spread are edited as outcome positions (1…n), stored on 0–1 */
const toDraft = (definition: Definition, count: number): Record<string, string> => {
	if (definition.type === 'BellCurve')
		return {
			centre: round(toPosition(definition.centre, count)),
			sd: round(definition.sd * count),
		};
	return Object.fromEntries(
		Object.entries(definition)
			.filter(([key]) => key !== 'type')
			.map(([key, value]) => [key, String(value)]),
	);
};

const fromDraft = (
	type: NonManualType,
	draft: Record<string, string>,
	count: number,
): NonManualDefinition => {
	if (type === 'Expression') return { type, expression: draft.expression ?? '' };
	const number = (key: string) =>
		draft[key]?.trim() ? Number(draft[key].replace(',', '.')) : NaN;
	if (type === 'BellCurve')
		return {
			type,
			centre: Number(fromPosition(number('centre'), count).toFixed(4)),
			sd: Number((number('sd') / count).toFixed(4)),
		};
	if (type === 'Uniform') return { type, min: number('min'), max: number('max') };
	return { type, min: number('min'), mode: number('mode'), max: number('max') };
};

export type DefinitionRequest = {
	type: NonManualType;
	initial?: Definition;
	anchor: HTMLElement;
	/** In column order */
	outcomes: { id: string; name: string; disabled: boolean }[];
	/** Outcome ids low → high */
	scaleOrder: string[];
	configurationCount: number;
};

export const DefinitionEditor = ({
	request,
	onApply,
	onClose,
}: {
	request: DefinitionRequest;
	/** The scale order is returned too: the editor lets the user reorder outcomes */
	onApply: (definition: NonManualDefinition, scaleOrder: string[]) => void;
	onClose: () => void;
}) => {
	const { initial, anchor, outcomes, configurationCount } = request;
	const count = outcomes.length;
	// The shape picker switches between Bell and Triangular without losing either draft
	const [type, setType] = useState<NonManualType>(request.type);
	const [drafts, setDrafts] = useState<Partial<Record<NonManualType, Record<string, string>>>>(
		{},
	);
	const draft =
		drafts[type] ??
		toDraft(initial?.type === type ? initial : defaultDefinition(type, count), count);
	const [scaleOrder, setScaleOrder] = useState(request.scaleOrder);
	const order = scaleOrder.map(id => outcomes.findIndex(outcome => outcome.id === id));
	const popover = usePopoverStore({
		open: true,
		setOpen: open => !open && onClose(),
		placement: 'bottom-end',
	});
	useEffect(() => popover.setAnchorElement(anchor), [anchor, popover]);

	const definition = fromDraft(type, draft, count);
	const result = getDefinitionProbabilities(
		definition,
		outcomes.map(outcome => outcome.disabled),
		order,
	);
	const values = 'values' in result ? result.values : undefined;
	const largest = Math.max(...(values ?? [0]), 0.0001);
	const scaleOutcomes = toScale(outcomes, order);
	const scaleValues = values && toScale(values, order);
	const setField = (key: string, value: string) =>
		setDrafts(previous => ({ ...previous, [type]: { ...draft, [key]: value } }));
	const shape = isShape(type);
	const positionsNote =
		count > 0 &&
		`Outcome positions: 1 = ${scaleOutcomes[0].name}, ${count} = ${scaleOutcomes[count - 1].name}.`;
	/** Helper under a positional field: which outcome the position falls on */
	const positionHelp = (raw: string) => {
		const position = Number(raw.replace(',', '.'));
		if (!raw.trim() || !Number.isFinite(position)) return undefined;
		if (position <= 0.5) return `Start of ${scaleOutcomes[0].name}`;
		if (position >= count + 0.5) return `End of ${scaleOutcomes[count - 1].name}`;
		return scaleOutcomes[Math.min(count - 1, Math.max(0, Math.round(position) - 1))].name;
	};
	const error = !values && 'error' in result && (
		<p className='text-sm text-(--eds-text-on-muted-danger)'>{result.error}</p>
	);

	const preview = scaleValues ? (
		<ul className='flex flex-col gap-1' aria-label='Preview'>
			{scaleOutcomes.map((outcome, index) => (
				<li key={outcome.id} className='flex items-center gap-2 text-xs'>
					<span className='w-20 truncate' title={outcome.name}>
						{outcome.name}
					</span>
					<span className='h-2 flex-1 rounded-full bg-(--eds-dataviz-cat-1-1)'>
						<span
							className='block h-2 rounded-full bg-(--eds-dataviz-cat-1-3)'
							style={{ width: `${(scaleValues[index] / largest) * 100}%` }}
						/>
					</span>
					<span className='w-10 text-right tabular-nums'>
						{outcome.disabled ? '–' : formatProbability(scaleValues[index])}
					</span>
				</li>
			))}
		</ul>
	) : (
		error
	);

	return (
		<Popover
			store={popover}
			portal
			gutter={4}
			className={cn(
				'nodrag nopan nowheel z-[1100] flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-sm border border-(--eds-color-border-subtle) bg-(--eds-color-bg-floating) p-4 shadow-md outline-none',
				shape ? 'w-[420px]' : 'w-80',
			)}
			onClick={event => event.stopPropagation()}
			onPointerDown={event => event.stopPropagation()}
			onKeyDown={event => event.stopPropagation()}
		>
			<div className='flex items-start justify-between gap-2'>
				<div>
					<PopoverHeading className='text-base font-medium'>
						{titles[type]}
					</PopoverHeading>
					{!shape && (
						<p className='text-xs text-(--eds-text-secondary)'>
							Outcomes are positions 1–{count} on the outcome scale.
						</p>
					)}
				</div>
				<Button variant='ghost' size='small' icon aria-label='Close' onClick={onClose}>
					<Icon data={close} size='sm' />
				</Button>
			</div>
			<form
				className='flex flex-col gap-4'
				onSubmit={event => {
					event.preventDefault();
					if (values) onApply(definition, scaleOrder);
				}}
			>
				{shape && (
					<>
						<div
							role='radiogroup'
							aria-label='Shape'
							className='grid grid-cols-2 rounded-sm border border-(--eds-border-non-interactive-neutral-muted)'
						>
							{shapes.map(option => (
								<button
									key={option.type}
									type='button'
									role='radio'
									aria-checked={type === option.type}
									className={cn(
										'h-9 cursor-pointer text-sm text-(--eds-text-interactive-link-default) hover:bg-(--eds-background-interactive-neutral-muted-hover) focus-visible:outline-2 focus-visible:outline-(--eds-color-border-focus)',
										type === option.type &&
											'bg-(--eds-background-interactive-accent-selected-default) hover:bg-(--eds-background-interactive-accent-selected-hover)',
									)}
									onClick={() => setType(option.type)}
								>
									{option.label}
								</button>
							))}
						</div>
						<p className='text-xs text-(--eds-text-secondary)'>
							Probabilities are calculated from the area of the{' '}
							{type === 'BellCurve' ? 'curve' : 'shape'} within each ordered state.
							{configurationCount > 1 && ` Applies to ${configurationCount} rows.`}
						</p>
					</>
				)}
				{type === 'BellCurve' && definition.type === 'BellCurve' && (
					<>
						<NormalCurve
							centre={definition.centre}
							sd={definition.sd}
							names={scaleOutcomes.map(outcome => outcome.name)}
							values={scaleValues}
							onCentreChange={centre =>
								setField('centre', round(toPosition(centre, count)))
							}
						/>
						<p className='text-xs text-(--eds-text-secondary)'>{positionsNote}</p>
						<SliderField
							label='Centre'
							value={draft.centre ?? ''}
							min={0.5}
							max={count + 0.5}
							onChange={value => setField('centre', value)}
						/>
						<SliderField
							label='Spread (standard deviation, in outcomes)'
							value={draft.sd ?? ''}
							min={0.1}
							max={count}
							onChange={value => setField('sd', value)}
						/>
						{error}
					</>
				)}
				{type !== 'BellCurve' && (
					<>
						{type === 'Triangular' && (
							<p className='-mb-2 text-xs text-(--eds-text-secondary)'>
								{positionsNote}
							</p>
						)}
						<div className={cn('grid gap-3', shape ? 'grid-cols-3' : 'grid-cols-2')}>
							{fields[type].map((field, index) => (
								<TextField
									key={field.key}
									label={field.label}
									autoFocus={index === 0}
									inputMode={type === 'Expression' ? 'text' : 'decimal'}
									placeholder={type === 'Expression' ? 'e.g. exp(-x)' : undefined}
									className={type === 'Expression' ? 'col-span-2' : undefined}
									helperMessage={
										type === 'Triangular'
											? positionHelp(draft[field.key] ?? '')
											: undefined
									}
									value={draft[field.key] ?? ''}
									invalid={!values}
									hideErrorIcon
									onChange={event => setField(field.key, event.target.value)}
								/>
							))}
						</div>
						{type === 'Expression' && (
							<p className='-mt-2 text-xs text-(--eds-text-secondary)'>
								Use x (outcome 1–{count}) and n. Weights are scaled to sum to 1.
								Functions: exp, ln, log, sqrt, abs, min, max, pow.
							</p>
						)}
						<div aria-live='polite'>{preview}</div>
					</>
				)}
				<div className='flex items-center justify-between gap-2'>
					{shape ? (
						<PopoverProvider placement='bottom-start'>
							<PopoverDisclosure
								render={<Button type='button' variant='ghost' size='small' />}
							>
								<Icon data={reorder} size='sm' />
								Reorder states
							</PopoverDisclosure>
							<Popover
								portal
								gutter={4}
								className='nodrag nopan nowheel z-[1110] flex w-72 flex-col gap-2 rounded-sm border border-(--eds-color-border-subtle) bg-(--eds-color-bg-floating) p-4 shadow-md outline-none'
								onClick={event => event.stopPropagation()}
								onPointerDown={event => event.stopPropagation()}
								onKeyDown={event => event.stopPropagation()}
							>
								<span className='text-sm font-medium'>
									Outcome order, low → high
								</span>
								<p className='text-xs text-(--eds-text-secondary)'>
									Used by every row definition and Noisy-MAX. Changing it
									recalculates every row that uses it. Columns keep their order.
								</p>
								<OutcomeOrderList
									outcomes={scaleOutcomes}
									values={scaleValues}
									onChange={setScaleOrder}
								/>
							</Popover>
						</PopoverProvider>
					) : (
						<span />
					)}
					<div className='flex gap-2'>
						<Button type='button' variant='ghost' size='small' onClick={onClose}>
							Cancel
						</Button>
						<Button type='submit' size='small' disabled={!values}>
							Apply
						</Button>
					</div>
				</div>
			</form>
		</Popover>
	);
};
