import { createContext, use } from 'react';

/** Opens the diagram's shared Issue sheet in Shape view; null outside it */
export const ShapeSheetContext = createContext<((issueId: string) => void) | null>(null);

export const useOpenShapeSheet = () => use(ShapeSheetContext);
