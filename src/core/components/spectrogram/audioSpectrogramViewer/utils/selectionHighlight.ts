import type { DragSelection } from "../types";

export const isFrequencySelection = (selection: DragSelection) =>
    Math.abs(selection.currentYPx - selection.startYPx) > Math.abs(selection.currentXPx - selection.startXPx);

export const getZoomSelection = (selection: DragSelection) => isFrequencySelection(selection)
    ? {
        left: 0,
        right: 0,
        top: Math.min(selection.startYPx, selection.currentYPx),
        height: Math.abs(selection.currentYPx - selection.startYPx)
    }
    : {
        left: Math.min(selection.startXPx, selection.currentXPx),
        width: Math.abs(selection.currentXPx - selection.startXPx)
    };
