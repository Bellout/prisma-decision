import { useLocalStorage } from '@uidotdev/usehooks';
import { useMemo } from 'react';

export type DecisionTreeSettings = {
	cardWidth: number;
	cardHeight: number;
	horizontalSpacing: number;
	verticalSpacing: number;
};

// The defaults reproduce the layout the tree views had before the settings existed.
export const DEFAULT_DECISION_TREE_SETTINGS: DecisionTreeSettings = {
	cardWidth: 350,
	cardHeight: 100,
	horizontalSpacing: 300,
	verticalSpacing: 40,
};

/** Card size and spacing shared by the decision, compact and solution tree views. */
export const useDecisionTreeSettings = () => {
	const [stored, setStored] = useLocalStorage<Partial<DecisionTreeSettings>>(
		'decisionTreeSettings',
		DEFAULT_DECISION_TREE_SETTINGS,
	);
	const settings = useMemo(() => ({ ...DEFAULT_DECISION_TREE_SETTINGS, ...stored }), [stored]);

	const updateSetting = (key: keyof DecisionTreeSettings, value: number) =>
		setStored(prev => ({ ...DEFAULT_DECISION_TREE_SETTINGS, ...prev, [key]: value }));
	const resetSettings = () => setStored(DEFAULT_DECISION_TREE_SETTINGS);

	return { settings, updateSetting, resetSettings };
};
