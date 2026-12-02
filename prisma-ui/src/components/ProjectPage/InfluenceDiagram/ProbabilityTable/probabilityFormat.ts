import type { CSSProperties } from 'react';
export const MIXED = 'mixed';
export type SharedValue = number | typeof MIXED;

export const formatProbability = (value: number) => {
	const text = Number(value.toFixed(4)).toString();
	const decimals = text.split('.')[1]?.length ?? 0;
	return decimals >= 2 ? text : value.toFixed(2);
};

/** "Set row to" and "Set all rows to". Shape opens the picker with Bell and Triangular. */
export const definitionMenuChoices = [
	{ type: 'Manual', label: 'Manual' },
	// Normal will use utility values or a new way of defining values (with the SMEs)
	{ type: 'Normal', label: 'Normal', soon: true },
	{ type: 'Uniform', label: 'Uniform' },
	{ type: 'BellCurve', label: 'Shape' },
	// Needs more ideation before it comes back
	{ type: 'Expression', label: 'Expression…', soon: true },
] as const;
export type DefinitionMenuChoice = Exclude<
	(typeof definitionMenuChoices)[number]['type'],
	'Normal' | 'Expression'
>;

/**
 * Fixed Sum column width, so the table doesn't shift while values change. Fits "∑=1.000" exactly
 * (measured: 49 px for the symbol, point and padding + 8 px per tabular digit), and one more digit
 * per decimal above three. Three decimals also fit a collapsed group's "∑≠1 ×12".
 */
export const sumColumnStyle = (decimals: number): CSSProperties => {
	const width = 49 + 8 * Math.max(3, decimals);
	return { width, minWidth: width, maxWidth: width };
};
