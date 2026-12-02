import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { Definition } from './probabilityTableMath';

export type NoisyMaxSettings = {
	enabled: boolean;
	view: 'parameters' | 'full';
	/** parent issue id → state id */
	baselines: Record<string, string>;
	/** outcome id → probability */
	leak: Record<string, number>;
	/** parent issue id → state id → outcome id → probability. Kept when the baseline changes. */
	rows: Record<string, Record<string, Record<string, number>>>;
};

export type ProbabilityTableSettings = {
	definitions: Record<string, Definition>;
	locks: Record<string, string[]>;
	collapsed: string[];
	/**
	 * Outcome ids low → high: the column order and the order used by definitions and Noisy-MAX.
	 * Child tables list this issue's states in the same order.
	 */
	outcomeOrder: string[];
	/** Decimal places that saved values are rounded to */
	decimals: number;
	keepRowsAtOne: boolean;
	/** Heatmap: input backgrounds by probability, in five equal steps */
	probabilityColours: boolean;
	noisyMax?: NoisyMaxSettings;
	/**
	 * The table as it was when a model was applied (row key → outcome id → value, plus row
	 * definitions). No model restores it until the model is edited.
	 */
	beforeModel?: {
		values: Record<string, Record<string, number>>;
		definitions: Record<string, Definition>;
	};
};

const emptySettings: ProbabilityTableSettings = {
	definitions: {},
	locks: {},
	collapsed: [],
	outcomeOrder: [],
	decimals: 2,
	keepRowsAtOne: false,
	probabilityColours: false,
};
const cache = new Map<string, ProbabilityTableSettings>();
const listeners = new Set<() => void>();
const storageKeyOf = (issueId: string) => `probability-table:${issueId}`;

const read = (key: string): ProbabilityTableSettings => {
	const cached = cache.get(key);
	if (cached) return cached;
	let value = emptySettings;
	try {
		const stored = localStorage.getItem(key);
		if (stored) value = { ...emptySettings, ...JSON.parse(stored) };
	} catch {
		value = emptySettings;
	}
	cache.set(key, value);
	return value;
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

// Definitions, locks, collapsed groups, scale order and Noisy-MAX parameters have no API yet,
// so they live in the browser.
// One shared store keeps every open copy of a table (diagram node, side sheet) in sync.
export const readProbabilityTableSettings = (issueId: string) => read(storageKeyOf(issueId));

export const updateProbabilityTableSettings = (
	issueId: string,
	change: (previous: ProbabilityTableSettings) => ProbabilityTableSettings,
) => {
	const storageKey = storageKeyOf(issueId);
	const next = change(read(storageKey));
	cache.set(storageKey, next);
	localStorage.setItem(storageKey, JSON.stringify(next));
	listeners.forEach(listener => listener());
};

export const useProbabilityTableSettings = (issueId: string) => {
	const settings = useSyncExternalStore(subscribe, () => read(storageKeyOf(issueId)));

	const update = useCallback(
		(change: (previous: ProbabilityTableSettings) => ProbabilityTableSettings) =>
			updateProbabilityTableSettings(issueId, change),
		[issueId],
	);

	return [settings, update] as const;
};

/**
 * The state order of several issues, for tables that list them as parents. Order has no API yet,
 * so child tables follow the order kept in this browser.
 */
export const useOutcomeOrders = (issueIds: string[]): Record<string, string[]> => {
	const snapshot = useSyncExternalStore(subscribe, () =>
		JSON.stringify(issueIds.map(id => read(storageKeyOf(id)).outcomeOrder)),
	);
	return useMemo(() => {
		const orders: string[][] = JSON.parse(snapshot);
		return Object.fromEntries(issueIds.map((id, index) => [id, orders[index]]));
	}, [snapshot]);
};
