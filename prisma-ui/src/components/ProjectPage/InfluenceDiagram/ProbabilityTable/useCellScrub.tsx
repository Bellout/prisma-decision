import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatProbability } from './probabilityFormat';

/** Pixels of horizontal drag per 0.01 */
const PIXELS_PER_STEP = 8;
/** Trackpads send many small deltas: this much scroll makes one step */
const WHEEL_THRESHOLD = 30;
const WHEEL_COMMIT_DELAY = 400;

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const altKeyName = isMac ? '⌥' : 'Alt';

/** Shift 0.05, Alt/⌥ 0.01, both 0.001. Arrow keys without a modifier step 0.01. */
const stepFor = (shift: boolean, alt: boolean) =>
	shift && alt ? 0.001 : shift ? 0.05 : alt ? 0.01 : undefined;
const stepLabel = (shift: boolean, alt: boolean) =>
	shift && alt ? `Shift + ${altKeyName}` : shift ? 'Shift' : altKeyName;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const roundTo = (value: number, decimals: number) => Number(clamp(value).toFixed(decimals));
const decimalsOf = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
const limitNote = (raw: number) => (raw >= 1 ? ' · Max 1' : raw <= 0 ? ' · Min 0' : '');

type Bubble = { text: string; rect: DOMRect };

/**
 * Scrub to adjust: drag the right edge of a cell sideways, or hold Shift and/or Alt (⌥) and
 * scroll over it. The value previews live through setValue and is committed once at the end.
 */
export const useCellScrub = ({
	enabled,
	decimals,
	start,
	hint,
	preview,
	commit,
	restore,
}: {
	enabled: boolean;
	decimals: number;
	/** The value a scrub starts from: Mix and empty start at 0 */
	start: () => number;
	/** e.g. "Sets 3 rows" on a collapsed group */
	hint?: string;
	preview: (value: number) => void;
	commit: (value: number) => void;
	restore: () => void;
}) => {
	const cellRef = useRef<HTMLDivElement>(null);
	const [bubble, setBubble] = useState<Bubble | null>(null);
	const [hover, setHover] = useState<DOMRect | null>(null);
	const show = (text: string) => {
		const rect = cellRef.current?.getBoundingClientRect();
		if (rect) setBubble({ text, rect });
	};
	const drag = useRef(false);
	const wheel = useRef<{ from: number; value: number; delta: number; timer: number } | null>(
		null,
	);
	// The wheel listener is added once; it reads the latest props from here
	const latest = useRef({ enabled, decimals, start, hint, preview, commit, restore });
	useLayoutEffect(() => {
		latest.current = { enabled, decimals, start, hint, preview, commit, restore };
	});
	const withHint = (text: string) => (hint ? `${text} · ${hint}` : text);

	useEffect(() => {
		const cell = cellRef.current;
		if (!cell) return;
		// React's onWheel is passive, so it can't stop the page from scrolling
		const onWheel = (event: WheelEvent) => {
			const { enabled, decimals, start, hint, preview, commit } = latest.current;
			const step = stepFor(event.shiftKey, event.altKey);
			if (!enabled || !step) return;
			event.preventDefault();
			// Shift turns vertical scrolling into horizontal on a Mac
			const delta =
				Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
			const state = wheel.current ?? {
				from: start(),
				value: start(),
				delta: 0,
				timer: 0,
			};
			state.delta += delta;
			const steps = Math.trunc(state.delta / WHEEL_THRESHOLD);
			if (steps) {
				state.delta -= steps * WHEEL_THRESHOLD;
				// Scrolling up raises the value
				const raw = state.value - steps * step;
				state.value = roundTo(raw, Math.max(decimals, decimalsOf(step)));
				preview(state.value);
			}
			const rect = cell.getBoundingClientRect();
			setBubble({
				text: `${stepLabel(event.shiftKey, event.altKey)}: steps of ${step}${hint ? ` · ${hint}` : ''}`,
				rect,
			});
			window.clearTimeout(state.timer);
			state.timer = window.setTimeout(() => {
				const done = wheel.current;
				wheel.current = null;
				setBubble(null);
				if (done && done.value !== done.from) commit(done.value);
			}, WHEEL_COMMIT_DELAY);
			wheel.current = state;
		};
		cell.addEventListener('wheel', onWheel, { passive: false });
		return () => cell.removeEventListener('wheel', onWheel);
	}, []);

	// Figma-style drag: the pointer is locked (cursor hidden, no screen edges) and every movement
	// counts until release, wherever the mouse is. Window listeners, so re-renders can't drop it.
	const stopDrag = useRef<(apply: boolean) => void>(() => {});
	useEffect(() => () => stopDrag.current(false), []);

	const startDrag = (event: React.PointerEvent<HTMLElement>) => {
		const from = start();
		const state = { from, raw: from, value: from, frame: 0, x: event.clientX };
		const update = () => {
			state.frame = 0;
			const { decimals, preview, hint } = latest.current;
			const value = roundTo(state.raw, decimals);
			if (value !== state.value) {
				state.value = value;
				preview(value);
			}
			const text = `${formatProbability(state.from)} → ${formatProbability(value)}${limitNote(state.raw)}`;
			show(hint ? `${text} · ${hint}` : text);
		};
		const onMove = (move: PointerEvent) => {
			// Locked: the cursor doesn't move, so use movementX. Else the pointer's own position,
			// since Chrome's first movementX can jump. Big jumps are dropped either way.
			const delta = document.pointerLockElement ? move.movementX : move.clientX - state.x;
			state.x = move.clientX;
			if (Math.abs(delta) > 200) return;
			// Shift for coarse, Alt/⌥ for fine, like Figma
			const scale = move.shiftKey ? 5 : move.altKey ? 0.1 : 1;
			state.raw = Math.min(
				1.05,
				Math.max(-0.05, state.raw + (delta / PIXELS_PER_STEP) * 0.01 * scale),
			);
			if (!state.frame) state.frame = requestAnimationFrame(update);
		};
		const onUp = () => stopDrag.current(true);
		const onCancel = () => stopDrag.current(false);
		const onKeyDown = (key: KeyboardEvent) => {
			if (key.key !== 'Escape') return;
			// Escape cancels the scrub only, not the sheet or popover around the table
			key.preventDefault();
			key.stopPropagation();
			stopDrag.current(false);
		};
		// Leaving pointer lock (the browser takes Escape for that) cancels too
		const onLockChange = () => {
			if (!document.pointerLockElement) stopDrag.current(false);
		};
		let locked = false;
		stopDrag.current = (apply: boolean) => {
			stopDrag.current = () => {};
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onCancel);
			window.removeEventListener('keydown', onKeyDown, true);
			document.removeEventListener('pointerlockchange', onLockChange);
			if (state.frame) cancelAnimationFrame(state.frame);
			if (document.pointerLockElement) document.exitPointerLock();
			drag.current = false;
			setBubble(null);
			if (!apply) return latest.current.restore();
			const value = roundTo(state.raw, latest.current.decimals);
			if (value !== state.from) latest.current.commit(value);
			else latest.current.restore();
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onCancel);
		window.addEventListener('keydown', onKeyDown, true);
		drag.current = true;
		show(withHint(`${formatProbability(from)} → ${formatProbability(from)}`));
		// Lock on the body: the zone may re-render during the preview. Without lock (denied or
		// unsupported) the drag still works through movementX, the cursor just stays visible.
		const request = document.body.requestPointerLock?.() as Promise<void> | undefined;
		Promise.resolve(request)
			.then(() => {
				locked = !!document.pointerLockElement;
				if (locked && drag.current)
					document.addEventListener('pointerlockchange', onLockChange);
				else if (locked) document.exitPointerLock();
			})
			.catch(() => {});
		event.currentTarget.blur?.();
	};

	const zoneProps = {
		'aria-hidden': true,
		onPointerEnter: () => setHover(cellRef.current?.getBoundingClientRect() ?? null),
		onPointerLeave: () => setHover(null),
		onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
			if (!enabled || event.button !== 0) return;
			event.preventDefault();
			event.stopPropagation();
			startDrag(event);
		},
	};

	/** Arrow keys in a focused cell: same steps; plain arrows step 0.01. Returns the new value. */
	const stepByKey = (event: React.KeyboardEvent, current: number) => {
		if (!enabled || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return undefined;
		event.preventDefault();
		const step = stepFor(event.shiftKey, event.altKey) ?? 0.01;
		const raw = current + (event.key === 'ArrowUp' ? step : -step);
		return roundTo(raw, Math.max(decimals, decimalsOf(step)));
	};

	const shown: Bubble | null =
		bubble ??
		(hover && enabled
			? {
					text: withHint(`Drag to adjust · Shift or ${altKeyName} + scroll for steps`),
					rect: hover,
				}
			: null);
	const overlay = shown && scrubBubble(shown);

	return { cellRef, zoneProps, stepByKey, overlay, scrubbing: !!bubble };
};

/** Dark bubble above the cell. Portalled: the diagram's transforms break fixed positioning. */
const scrubBubble = ({ rect, text }: Bubble) =>
	createPortal(
		<div
			role='status'
			className='pointer-events-none fixed z-[1200] -translate-x-1/2 -translate-y-full rounded-sm bg-(--eds-background-inverted) px-2 py-1 text-xs whitespace-nowrap text-(--eds-text-inverted) tabular-nums shadow-md'
			style={{ left: rect.left + rect.width / 2, top: rect.top - 4 }}
		>
			{text}
		</div>,
		document.body,
	);
