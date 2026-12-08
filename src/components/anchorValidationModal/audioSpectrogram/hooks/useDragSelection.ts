import { useCallback, useState, useRef, type PointerEvent, type RefObject } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { useSnackbar } from 'notistack';
import { CLICK_MAX_DRAG_PX, CONTAINER_CENTER_RATIO, DRAG_ZOOM_OUT_FACTOR, MAX_ZOOM_CANVAS_PX, MAX_ZOOM_VISIBLE_SECONDS, MIN_ZOOM_SELECTION_PX, TIME_AXIS_HEIGHT_PX } from '../consts/audioSpectrogram.consts';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type { DragSelection } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { isFrequencySelection } from '../../../../core/components/spectrogram/audioSpectrogramViewer/utils/selectionHighlight';
import { useMassiviAppStore } from '../../../../store/useStore';
import type WindowedSpectrogramPlugin from 'wavesurfer.js/dist/plugins/spectrogram-windowed.js';

interface UseDragSelectionProps extends SpectrogramInteractionContext {
    spectrogramPluginRef: RefObject<WindowedSpectrogramPlugin | null>;
    minXAxisZoomPxPerSec: number;
    onXAxisZoomIn: (minPxPerSec: number, scrollTime: number) => void
    onXAxisZoomOut: (minPxPerSec: number, scrollTime: number) => void
    onYAxisZoomIn: (selectionTopRatio: number, selectionBottomRatio: number) => void
    onYAxisZoomOut: () => void
    isMaxYAxisZoom: boolean
}

const LEFT_MOUSE_CLICK = 0

export const useDragSelection = ({
spectrogramPlotType, spectrogramContainerRef, spectrogramPluginRef, waveSurferInstanceRef, isReadyAudio, minXAxisZoomPxPerSec, onXAxisZoomIn, onXAxisZoomOut, onYAxisZoomIn, onYAxisZoomOut, isMaxYAxisZoom
}: UseDragSelectionProps) => {
    const audioDuration = useMassiviAppStore((state) => state.anchorValidationSection.spectrogramAudioDuration[spectrogramPlotType])
    const setSpectrogramWindow = useMassiviAppStore((state) => state.anchorValidationSection.setSpectrogramWindow)
    const { enqueueSnackbar } = useSnackbar();
    const showMaxZoomReached = () => enqueueSnackbar('Maximum zoom level reached', { variant: 'info', preventDuplicate: true })
    const showSelectionTooSmall = () => enqueueSnackbar('Selected area is too small to zoom. Please select a wider area.', { variant: 'warning' })

    const [selection, setSelection] = useState<DragSelection | null>(null)
    const startXPxRef = useRef<number | null>(null)

    const getRect = (target: HTMLElement) => target.getBoundingClientRect()

    //The canvas height is measured once when the plugin is created, so the drag
    //ratio must use that same height and not the fluid wrapper height
    const getSpectrogramHeightPx = (target: HTMLElement) => spectrogramPluginRef.current?.['height'] ?? target.clientHeight - TIME_AXIS_HEIGHT_PX

    const getPointerYWithinPlotPx = (event: PointerEvent<HTMLDivElement>) => {
        const spectrogramHeightPx = getSpectrogramHeightPx(event.currentTarget)
        const pointerYPx = event.clientY - getRect(event.currentTarget).top
        return Math.min(Math.max(pointerYPx, 0), spectrogramHeightPx)
    }

    const pixelToTimeInSeconds = useCallback((waveSurfer: WaveSurfer, viewportPixelX: number): number => {
        const absolutePixelX = waveSurfer.getScroll() + viewportPixelX
        return absolutePixelX / waveSurfer.options.minPxPerSec
    }, [])

    const resolveXAxisZoomInMinPxPerSec = useCallback((
        width: number,
        selectedDuration: number,
        audioDuration: number
    ): number => {
        const requestedMinPxPerSec = width / selectedDuration;
        const maxZoomByVisibleTime = width / MAX_ZOOM_VISIBLE_SECONDS;
        const maxZoomByCanvasBudget = MAX_ZOOM_CANVAS_PX / (audioDuration * (window.devicePixelRatio || 1))
        const maxMinPxPerSec = Math.min(maxZoomByVisibleTime, maxZoomByCanvasBudget)
        return Math.min(requestedMinPxPerSec, maxMinPxPerSec)
    }, [])

    const onDragStart = (event: PointerEvent<HTMLDivElement>) => {
        if (!isReadyAudio || event.button !== LEFT_MOUSE_CLICK) return
        const startXPx = event.clientX - getRect(event.currentTarget).left
        const startYPx = getPointerYWithinPlotPx(event)
        startXPxRef.current = startXPx
        setSelection({startXPx, currentXPx: startXPx, startYPx, currentYPx: startYPx})
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const onDragMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!selection) return
        const currentXPx = event.clientX - getRect(event.currentTarget).left
        const currentYPx = getPointerYWithinPlotPx(event)
        setSelection((prev) => prev ? {...prev, currentXPx, currentYPx} : null)
    }

    const zoomOutXAxisFromLeftDrag = (waveSurfer: WaveSurfer, width: number) => {
        const zoomedOutPxPerSec = waveSurfer.options.minPxPerSec / DRAG_ZOOM_OUT_FACTOR
        const nextMinPxPerSec = Math.max(minXAxisZoomPxPerSec, zoomedOutPxPerSec)

        const visibleDuration = width / nextMinPxPerSec
        const containerCenterPx = width * CONTAINER_CENTER_RATIO
        const centerTime = pixelToTimeInSeconds(waveSurfer, containerCenterPx)
        
        const maxScroll = Math.max(0, audioDuration - visibleDuration)
        const centeredScrollTime = centerTime - visibleDuration * CONTAINER_CENTER_RATIO
        const nextScroll = Math.min(maxScroll, Math.max(0, centeredScrollTime))
        
        setSpectrogramWindow(spectrogramPlotType, {
            currentStartTime: nextScroll,
            currentEndTime:  nextScroll + visibleDuration
        })
        onXAxisZoomOut(nextMinPxPerSec, nextScroll)
    }

    const zoomInXAxisToRightDragSelection = (waveSurfer: WaveSurfer, width: number, startXPx: number, endXPx: number) => {
        const startTime = pixelToTimeInSeconds(waveSurfer, Math.min(startXPx, endXPx))
        const endTime = pixelToTimeInSeconds(waveSurfer, Math.max(startXPx, endXPx))
        const selectedDuration = endTime - startTime
        if (selectedDuration <= 0 || audioDuration <= 0) return

        const nextMinPxPerSec = resolveXAxisZoomInMinPxPerSec(width, selectedDuration, audioDuration)

        if (nextMinPxPerSec <= waveSurfer.options.minPxPerSec) {
            showMaxZoomReached()
            return
        }

        const visibleDuration = width / nextMinPxPerSec
        const visibleEndTime = Math.min(audioDuration, startTime + visibleDuration)
        setSpectrogramWindow(spectrogramPlotType, {
            currentStartTime: startTime, 
            currentEndTime: visibleEndTime
        })
        onXAxisZoomIn(nextMinPxPerSec, startTime)
    }

    const zoomYAxisFromVerticalDrag = (spectrogramContainer: HTMLDivElement, startYPx: number, endYPx: number) => {
        const isUpwardDrag = endYPx < startYPx
        if (isUpwardDrag) {
            onYAxisZoomOut()
            return
        }
        if (isMaxYAxisZoom) {
            showMaxZoomReached()
            return
        }
        const spectrogramHeightPx = getSpectrogramHeightPx(spectrogramContainer)
        const selectionTopRatio = startYPx / spectrogramHeightPx
        const selectionBottomRatio = endYPx / spectrogramHeightPx
        onYAxisZoomIn(selectionTopRatio, selectionBottomRatio)
    }

    const onDragEnd = (event: PointerEvent<HTMLDivElement>) => {
        const spectrogramContainer = spectrogramContainerRef.current
        if (!spectrogramContainer) return 

       const waveSurfer = waveSurferInstanceRef.current
       const startXPx = startXPxRef.current
       startXPxRef.current = null
       setSelection(null)

       if (!waveSurfer || startXPx === null || !selection) return

       const endXPx = event.clientX - getRect(event.currentTarget).left
       const endYPx = getPointerYWithinPlotPx(event)
       const dragXPx = endXPx - startXPx
       const dragYPx = endYPx - selection.startYPx
       const width = spectrogramContainer.clientWidth;

       const isClick = Math.abs(dragXPx) <= CLICK_MAX_DRAG_PX && Math.abs(dragYPx) <= CLICK_MAX_DRAG_PX
       if (isClick) {
        const clickedTime = pixelToTimeInSeconds(waveSurfer, endXPx)
        const seekTime = Math.min(audioDuration, clickedTime)
        waveSurfer.setTime(seekTime)
        return
       }
       const finalSelection = { ...selection, currentXPx: endXPx, currentYPx: endYPx }
       if (isFrequencySelection(finalSelection)) {
        const isTooSmallYAxisZoomIn = dragYPx > 0 && dragYPx < MIN_ZOOM_SELECTION_PX
        if (isTooSmallYAxisZoomIn) {                                                                                                                                             
            showSelectionTooSmall()
            return
        }
        zoomYAxisFromVerticalDrag(spectrogramContainer, selection.startYPx, endYPx)
        return
       }
       if (dragXPx < 0) {
        zoomOutXAxisFromLeftDrag(waveSurfer, width)
        return
       }
       if (dragXPx < MIN_ZOOM_SELECTION_PX) {
        if (dragXPx > 0) showSelectionTooSmall()
        return
       }
       zoomInXAxisToRightDragSelection(waveSurfer, width, startXPx, endXPx)
    }

    return { selection, onDragStart, onDragMove, onDragEnd }
}
