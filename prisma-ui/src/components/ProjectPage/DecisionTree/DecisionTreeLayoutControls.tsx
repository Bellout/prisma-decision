import { Button, Label, Slider } from '@equinor/eds-core-react';
import { Icon } from '@equinor/eds-core-react/next';
import { tune } from '@equinor/eds-icons';
import {
	DecisionTreeSettings,
	useDecisionTreeSettings,
} from '../../../hooks/useDecisionTreeSettings';
import { ToolbarPopoverButton } from '../../common/DraggableToolbar/Toolbar';

const sliders: { key: keyof DecisionTreeSettings; label: string; min: number; max: number }[] = [
	{ key: 'cardWidth', label: 'Card Width', min: 120, max: 600 },
	{ key: 'cardHeight', label: 'Card Height', min: 50, max: 300 },
	{ key: 'horizontalSpacing', label: 'Horizontal Spacing', min: 50, max: 800 },
	{ key: 'verticalSpacing', label: 'Vertical Spacing', min: 0, max: 400 },
];

/** Diagram settings for the tree views: card size and spacing. */
export const DecisionTreeLayoutControls = () => {
	const { settings, updateSetting, resetSettings } = useDecisionTreeSettings();

	return (
		<ToolbarPopoverButton
			icon
			tooltip='Diagram settings'
			trigger={<Icon data={tune} />}
			contentClassName='w-[min(300px,90vw)]'
		>
			<div className='flex flex-col gap-4'>
				{sliders.map(({ key, label, min, max }) => (
					<div key={key}>
						<Label label={label} className='ml-0!' />
						<Slider
							min={min}
							max={max}
							value={settings[key]}
							onChangeCommitted={(_, value) =>
								updateSetting(key, Array.isArray(value) ? value[0] : value)
							}
						/>
					</div>
				))}
				<Button variant='ghost' onClick={resetSettings}>
					Reset to defaults
				</Button>
			</div>
		</ToolbarPopoverButton>
	);
};
