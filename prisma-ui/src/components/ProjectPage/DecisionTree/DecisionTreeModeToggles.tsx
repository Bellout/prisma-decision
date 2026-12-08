import { Icon } from '@equinor/eds-core-react/next';
import { pan_tool, select_all } from '@equinor/eds-icons';
import { useDecisionTreeInteractionMode } from '../../../hooks/useDecisionTreeInteractionMode';
import { ToolbarToolButton, ToolbarToolGroup } from '../../common/DraggableToolbar/Toolbar';

/** Pan or drag-to-select, as on the influence diagram's toolbar. */
export const DecisionTreeModeToggles = () => {
	const { mode, setMode } = useDecisionTreeInteractionMode();
	return (
		<ToolbarToolGroup aria-label='Tool modes'>
			<ToolbarToolButton
				icon
				tooltip='Pan mode'
				selected={mode === 'pan'}
				onClick={() => setMode('pan')}
			>
				<Icon data={pan_tool} size='md' />
			</ToolbarToolButton>
			<ToolbarToolButton
				icon
				tooltip='Selection mode'
				selected={mode === 'selection'}
				onClick={() => setMode('selection')}
			>
				<Icon data={select_all} size='md' />
			</ToolbarToolButton>
		</ToolbarToolGroup>
	);
};
