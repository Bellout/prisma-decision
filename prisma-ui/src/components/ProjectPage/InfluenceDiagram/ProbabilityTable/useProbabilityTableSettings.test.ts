import { act, renderHook } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useOutcomeOrders, useProbabilityTableSettings } from './useProbabilityTableSettings';

test('every open copy of a table sees the same settings', () => {
	const first = renderHook(() => useProbabilityTableSettings('issue-sync'));
	const second = renderHook(() => useProbabilityTableSettings('issue-sync'));

	act(() => first.result.current[1](previous => ({ ...previous, locks: { row: ['outcome'] } })));

	expect(second.result.current[0].locks).toEqual({ row: ['outcome'] });
	expect(JSON.parse(localStorage.getItem('probability-table:issue-sync')!).locks).toEqual({
		row: ['outcome'],
	});
});

test('child tables see the parent issue state order', () => {
	const parent = renderHook(() => useProbabilityTableSettings('parent-order'));
	const child = renderHook(() => useOutcomeOrders(['parent-order']));

	expect(child.result.current['parent-order']).toEqual([]);
	act(() =>
		parent.result.current[1](previous => ({
			...previous,
			outcomeOrder: ['low', 'high'],
		})),
	);

	expect(child.result.current['parent-order']).toEqual(['low', 'high']);
	expect(parent.result.current[0].decimals).toBe(2);
});
