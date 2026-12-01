export const MIXED = 'mixed';
export type SharedValue = number | typeof MIXED;

export const formatProbability = (value: number) => {
	const text = Number(value.toFixed(4)).toString();
	const decimals = text.split('.')[1]?.length ?? 0;
	return decimals >= 2 ? text : value.toFixed(2);
};

/** "Set row to" and "Set all rows to". Triangular is picked inside the Bell-curve shape picker. */
export const definitionMenuChoices = [
	{ type: 'Manual', label: 'Manual' },
	// Normal will use utility values or a new way of defining values (with the SMEs)
	{ type: 'Normal', label: 'Normal', soon: true },
	{ type: 'Uniform', label: 'Uniform' },
	{ type: 'BellCurve', label: 'Bell-curve' },
	{ type: 'Expression', label: 'Expression…' },
] as const;
export type DefinitionMenuChoice = Exclude<
	(typeof definitionMenuChoices)[number]['type'],
	'Normal'
>;
