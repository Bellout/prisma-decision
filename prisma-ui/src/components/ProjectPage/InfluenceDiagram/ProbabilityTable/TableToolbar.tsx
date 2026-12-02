import { MenuButton, MenuProvider } from '@ariakit/react';
import { Banner, Button, Icon, Tooltip } from '@equinor/eds-core-react/next';
import {
	arrow_drop_down,
	check,
	color_palette,
	formula,
	functions,
	info_circle,
	table_chart,
	tune,
	warning_outlined,
} from '@equinor/eds-icons';
import { ReactNode, useRef } from 'react';
import { cn } from '../../../../utils/cn';
import { DefinitionMenuChoice, definitionMenuChoices } from './probabilityFormat';
import { TableMenu, TableMenuGroup, TableMenuItem, TableMenuSeparator } from './TableMenu';
import { NoisyMaxSettings } from './useProbabilityTableSettings';

export type TableModel = 'none' | 'noisyMax';
export type ModelView = NoisyMaxSettings['view'];

const modelLabels: Record<TableModel, string> = { none: 'No model', noisyMax: 'Noisy-MAX' };
const pressed = 'bg-(--eds-background-interactive-accent-selected-default)!';

/** The "Set row to" / "Set all rows to" choices. Normal waits for the SMEs. */
export const DefinitionChoiceItems = ({
	label,
	onSelect,
	children,
}: {
	label: string;
	onSelect: (type: DefinitionMenuChoice) => void;
	/** Items after the separator, e.g. Clear values or Reset all */
	children: ReactNode;
}) => (
	<>
		<TableMenuGroup label={label}>
			{definitionMenuChoices.map(choice =>
				'soon' in choice ? (
					<TableMenuItem key={choice.type} disabled accessibleWhenDisabled title='Soon'>
						{choice.label}
					</TableMenuItem>
				) : (
					<TableMenuItem key={choice.type} onClick={() => onSelect(choice.type)}>
						{choice.label}
					</TableMenuItem>
				),
			)}
		</TableMenuGroup>
		<TableMenuSeparator />
		{children}
	</>
);

const ToggleIconButton = ({
	label,
	icon,
	active,
	disabled,
	disabledReason,
	onClick,
}: {
	label: string;
	icon: Parameters<typeof Icon>[0]['data'];
	active: boolean;
	disabled?: boolean;
	disabledReason?: string;
	onClick: () => void;
}) => (
	<Tooltip title={disabled && disabledReason ? disabledReason : label}>
		<Button
			variant='ghost'
			icon
			aria-label={label}
			aria-pressed={active}
			disabled={disabled}
			className={cn(active && pressed)}
			onClick={onClick}
		>
			<Icon data={icon} />
		</Button>
	</Tooltip>
);

/**
 * One toolbar above the table. Left: the model and, while a model is applied, the switch between
 * its definition and the table it calculates. Right: actions for the whole table.
 */
export const TableToolbar = ({
	model,
	modelView,
	showModel,
	disabled,
	keepRowsAtOne,
	probabilityColours,
	onModelChange,
	onModelViewChange,
	onKeepRowsAtOneChange,
	onProbabilityColoursChange,
	onSetAll,
	onResetAll,
	settings,
}: {
	model: TableModel;
	modelView: ModelView;
	/** Models need parents: a table without parents has no model control */
	showModel: boolean;
	disabled: boolean;
	keepRowsAtOne: boolean;
	probabilityColours: boolean;
	onModelChange: (model: TableModel) => void;
	onModelViewChange: (view: ModelView) => void;
	onKeepRowsAtOneChange: (value: boolean) => void;
	onProbabilityColoursChange: (value: boolean) => void;
	onSetAll: (type: DefinitionMenuChoice, anchor: HTMLElement) => void;
	onResetAll: () => void;
	/** The Table settings button and its popover */
	settings?: ReactNode;
}) => {
	const setAllRef = useRef<HTMLButtonElement>(null);
	const modelApplied = model !== 'none';
	const calculatedReason = `Rows are calculated by ${modelLabels[model]}`;
	return (
		<div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2' role='toolbar'>
			<div className='flex items-center gap-2'>
				{showModel && (
					<MenuProvider placement='bottom-start'>
						<MenuButton
							render={<Button variant='secondary' tone='neutral' />}
							aria-label={`Model: ${modelLabels[model]}`}
						>
							{modelLabels[model]}
							<Icon data={arrow_drop_down} size='sm' />
						</MenuButton>
						<TableMenu>
							{(Object.keys(modelLabels) as TableModel[]).map(option => (
								<TableMenuItem
									key={option}
									title={
										option === 'noisyMax'
											? 'Each parent can push the outcome up on its own. Every row is calculated from a few parameters. With two outcomes this is the noisy-OR model.'
											: 'Fill the table row by row'
									}
									onClick={() => onModelChange(option)}
								>
									{modelLabels[option]}
									{option === model && <Icon data={check} size='sm' />}
								</TableMenuItem>
							))}
						</TableMenu>
					</MenuProvider>
				)}
				{modelApplied && (
					<div
						role='group'
						aria-label='Model view'
						className='flex rounded-sm border border-(--eds-border-non-interactive-neutral-muted)'
					>
						<ToggleIconButton
							label='Model definition'
							icon={tune}
							active={modelView === 'parameters'}
							onClick={() => onModelViewChange('parameters')}
						/>
						<ToggleIconButton
							label='Table'
							icon={table_chart}
							active={modelView === 'full'}
							onClick={() => onModelViewChange('full')}
						/>
					</div>
				)}
			</div>
			<div className='flex items-center gap-1'>
				<ToggleIconButton
					label='Keep rows at 1 while typing'
					icon={functions}
					active={keepRowsAtOne}
					disabled={modelApplied && modelView === 'full'}
					disabledReason={calculatedReason}
					onClick={() => onKeepRowsAtOneChange(!keepRowsAtOne)}
				/>
				<MenuProvider placement='bottom-end'>
					<Tooltip title={modelApplied ? calculatedReason : 'Set all rows to'}>
						<MenuButton
							ref={setAllRef}
							disabled={disabled || modelApplied}
							render={<Button variant='ghost' icon aria-label='Set all rows to' />}
						>
							<Icon data={formula} />
						</MenuButton>
					</Tooltip>
					<TableMenu>
						<DefinitionChoiceItems
							label='Set all rows to'
							onSelect={type =>
								setAllRef.current && onSetAll(type, setAllRef.current)
							}
						>
							<TableMenuItem onClick={onResetAll}>Reset all</TableMenuItem>
						</DefinitionChoiceItems>
					</TableMenu>
				</MenuProvider>
				<ToggleIconButton
					label='Probability colours'
					icon={color_palette}
					active={probabilityColours}
					onClick={() => onProbabilityColoursChange(!probabilityColours)}
				/>
				{settings}
			</div>
		</div>
	);
};

/** Asks before a fill replaces values someone typed. Not a modal, so the table stays visible. */
export const ConfirmBanner = ({
	message,
	primary,
	secondary,
	onCancel,
}: {
	message: string;
	primary: { label: string; onClick: () => void };
	secondary?: { label: string; onClick: () => void };
	onCancel: () => void;
}) => (
	<Banner tone='info'>
		<Banner.Icon>
			<Icon data={info_circle} />
		</Banner.Icon>
		<Banner.Message>{message}</Banner.Message>
		<Banner.Actions placement='bottom'>
			<Button size='small' onClick={primary.onClick}>
				{primary.label}
			</Button>
			{secondary && (
				<Button size='small' variant='secondary' onClick={secondary.onClick}>
					{secondary.label}
				</Button>
			)}
			<Button size='small' variant='ghost' onClick={onCancel}>
				Cancel
			</Button>
		</Banner.Actions>
	</Banner>
);

/** Model guidance under a parameter row: a note plus one action */
export const GuidanceBanner = ({
	tone,
	message,
	action,
}: {
	tone: 'warning' | 'info';
	message: string;
	action: { label: string; onClick: () => void };
}) => (
	<Banner tone={tone}>
		<Banner.Icon>
			<Icon data={tone === 'warning' ? warning_outlined : info_circle} />
		</Banner.Icon>
		<Banner.Message>{message}</Banner.Message>
		<Banner.Actions placement='bottom'>
			<Button size='small' onClick={action.onClick}>
				{action.label}
			</Button>
		</Banner.Actions>
	</Banner>
);
