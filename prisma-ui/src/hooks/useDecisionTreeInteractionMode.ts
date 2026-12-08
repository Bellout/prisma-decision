import { atom, useAtom } from 'jotai';

export type DecisionTreeInteractionMode = 'pan' | 'selection';

const decisionTreeInteractionModeAtom = atom<DecisionTreeInteractionMode>('pan');

/** Pan or drag-to-select on the tree canvases; one mode shared by the three tree views. */
export const useDecisionTreeInteractionMode = () => {
	const [mode, setMode] = useAtom(decisionTreeInteractionModeAtom);
	return {
		mode,
		setMode,
		reactFlowProps: {
			panOnDrag: mode === 'pan',
			selectionOnDrag: mode === 'selection',
		},
	};
};
