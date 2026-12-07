import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { TIME_AXIS_HEIGHT_PX } from '../consts/audioSpectrogram.consts';
import { setWaveSurferScrollCallback, setWaveSurferZoomCallback } from '../utils/spectrogramActions';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type { AudioSpectrogramMeasureControls, MeasureArea, MeasureBox } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { useMassiviAppStore } from '../../../../store/useStore';
import { useSnackbar } from 'notistack';
import { getMeasureBox, getMeasurePointFromPx, isMeasureAreaTooSmall, isSameMeasurePoint, normalizeMeasureArea, type MeasureAreaScale, type MeasurePoint } from '../../../../core/components/spectrogram/audioSpectrogramViewer/components/measureSelection/MeasureSelection';

interface UseMeasureSelectionProps extends SpectrogramInteractionContext {
  maxFrequencyHz: number;
}

const LEFT_MOUSE_CLICK = 0;

export const useMeasureSelection = ({
  spectrogramContainerRef,
  waveSurferInstanceRef,
  spectrogramPlotType,
  isReadyAudio,
  maxFrequencyHz,
}: UseMeasureSelectionProps): AudioSpectrogramMeasureControls => {
  //the id is from the report
  const id: number | null = 0
  const savedMeasureArea = useMassiviAppStore((state) => {
    if (id === null) return null
    return state.anchorValidationSection.spectrogramMeasureAreas[id]?.[spectrogramPlotType] ?? null
  });
  const setMeasureArea = useMassiviAppStore((state) => state.anchorValidationSection.setSpectrogramMeasureArea);
  const { enqueueSnackbar } = useSnackbar()
  const [draftMeasureArea, setDraftMeasureArea] = useState<MeasureArea | null>(null);
  const [measureBox, setMeasureBox] = useState<MeasureBox | null>(null);
  const startPointRef = useRef<MeasurePoint | null>(null);
  const measureArea = draftMeasureArea ?? savedMeasureArea;

  const getScale = useCallback((plot: HTMLDivElement): MeasureAreaScale => ({
    pxPerSecond: waveSurferInstanceRef.current?.options.minPxPerSec ?? 0,
    pxPerHz: (plot.clientHeight - TIME_AXIS_HEIGHT_PX) / maxFrequencyHz,
  }),
[maxFrequencyHz, waveSurferInstanceRef])

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    const plot = spectrogramContainerRef.current;
    if (!isReadyAudio || !waveSurfer || !plot || !measureArea) {
      setMeasureBox(null)
      return
    } 

    const updateMeasureBox = () => {
      setMeasureBox(getMeasureBox(measureArea, {
        ...getScale(plot),
        scrollPx: waveSurfer.getScroll(),
        maxFrequencyHz,
      }))
    };

    updateMeasureBox();
    const unsubscribeScroll = setWaveSurferScrollCallback(waveSurfer, updateMeasureBox);
    const unsubscribeZoom = setWaveSurferZoomCallback(waveSurfer, updateMeasureBox);
    return () => {
      unsubscribeScroll();
      unsubscribeZoom();
    };
  }, [isReadyAudio, measureArea, maxFrequencyHz, spectrogramContainerRef, waveSurferInstanceRef]);

  const getMeasurePoint = useCallback((event: PointerEvent<HTMLDivElement>): MeasurePoint | null => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!waveSurfer) return null;

    const plot = event.currentTarget;
    const plotRect = plot.getBoundingClientRect();
    const spectrogramHeightPx = plot.clientHeight - TIME_AXIS_HEIGHT_PX;
    const pointerXPx = Math.min(Math.max(event.clientX - plotRect.left, 0), plot.clientWidth);
    const pointerYPx = Math.min(Math.max(event.clientY - plotRect.top, 0), spectrogramHeightPx);
  
    return getMeasurePointFromPx(
      waveSurfer.getScroll() + pointerXPx,
      spectrogramHeightPx - pointerYPx,
      getScale(plot),
    )
  }, [getScale, waveSurferInstanceRef]);

  const onMeasureStart = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (!isReadyAudio || event.button !== LEFT_MOUSE_CLICK || !event.ctrlKey || !event.isPrimary) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    startPointRef.current = getMeasurePoint(event);
  }, [getMeasurePoint, isReadyAudio]);

  const onMeasureMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const startPoint = startPointRef.current;
    if (!startPoint) return;
    const endPoint = getMeasurePoint(event);
    if (!endPoint || isSameMeasurePoint(startPoint, endPoint)) return 

    setDraftMeasureArea(normalizeMeasureArea(startPoint, endPoint));
  }, [getMeasurePoint]);

  const onMeasureEnd = useCallback(() => {
    if (!startPointRef.current) return 
    startPointRef.current = null
    const area = draftMeasureArea;
    setDraftMeasureArea(null);

    if (!area || id === null) return 

    const plot = spectrogramContainerRef.current;
    if (plot && isMeasureAreaTooSmall(area, getScale(plot))) {
      enqueueSnackbar('The measured area is too small. Pleasure drag a wider area',
        {
          variant: 'warning',
          preventDuplicate: true
        }
      )
      return;
    }

    setMeasureArea(id, spectrogramPlotType, area)
  }, [draftMeasureArea, enqueueSnackbar, getScale, setMeasureArea, spectrogramContainerRef, spectrogramPlotType, id]);

  const clearMeasureArea = useCallback(() => {
    if (id === null) return 
    setMeasureArea(id, spectrogramPlotType, null);
    startPointRef.current = null
    setDraftMeasureArea(null);
  }, [setMeasureArea, spectrogramPlotType, id]);

  const onMeasureCancel = useCallback(() => {
    startPointRef.current = null;
    setDraftMeasureArea(null);
  }, [])

  return { measureArea, measureBox, isMeasuring: draftMeasureArea !== null, onMeasureStart, onMeasureMove, onMeasureEnd, onMeasureCancel,clearMeasureArea };
};
