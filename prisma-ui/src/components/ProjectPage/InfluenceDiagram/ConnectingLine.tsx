import { ConnectionLineComponentProps, getStraightPath } from '@xyflow/react';
import { cn } from '../../../utils/cn';

type Variant = 'classic' | 'shape';

const styles: Record<Variant, { color: string; width: string }> = {
	classic: { color: 'stroke-primary-resting', width: 'stroke-4' },
	shape: {
		color: 'stroke-(--eds-background-interactive-neutral-emphasis-default)',
		width: 'stroke-2',
	},
};

const BaseConnectionLine = ({
	toX,
	toY,
	fromX,
	fromY,
	variant,
}: ConnectionLineComponentProps & { variant: Variant }) => {
	const [edgePath] = getStraightPath({
		sourceX: fromX,
		sourceY: fromY,
		targetX: toX,
		targetY: toY,
	});
	const { color, width } = styles[variant];

	return (
		<g>
			<path fill='none' className={cn('animated', color, width)} d={edgePath} />
			<circle cx={toX} cy={toY} fill='#fff' r={3} className={color} strokeWidth={1.5} />
		</g>
	);
};

export const ConnectionLine = (props: ConnectionLineComponentProps) => (
	<BaseConnectionLine {...props} variant='classic' />
);

export const ShapeConnectionLine = (props: ConnectionLineComponentProps) => (
	<BaseConnectionLine {...props} variant='shape' />
);
