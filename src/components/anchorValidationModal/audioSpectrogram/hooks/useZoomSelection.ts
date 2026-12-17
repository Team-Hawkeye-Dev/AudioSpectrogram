import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSnackbar } from 'notistack';
import type { ZoomSelectionPropsWithSync } from '../types/audioSpectrogram.types';
import { useDragSelection } from './useDragSelection';
import { useWheelScroll } from './useWheelScroll';
import { CONTAINER_CENTER_RATIO, FREQUENCY_MIN_HZ, FULL_PERCENT, MAX_ZOOM_VISIBLE_HZ } from '../consts/audioSpectrogram.consts';
import type { FrequencyView } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { useMassiviAppStore } from '../../../../store/useStore';
import { getSharedYAxisView } from '../utils/yAxisView';
import { formatMeasureFrequency } from '../../../../core/components/spectrogram/audioSpectrogramViewer/utils/formatMeasureValues';

export const useZoomSelection = ({
  spectrogramContainerRef,
  waveSurferInstanceRef,
  spectrogramPluginRef,
  initialViewRef,
  spectrogramPlotType,
  isReadyAudio,
  maxFrequencyHz,
  applyXZoomView,
  leadInSeconds,
  maxSyncedFrequencyHz,
}: ZoomSelectionPropsWithSync) => {
  const { enqueueSnackbar } = useSnackbar();
  const spectrogramContainer = spectrogramContainerRef.current;
  const initialView = initialViewRef.current;

  const audioDuration = useMassiviAppStore((state) => state.anchorValidationSection.spectrogramAudioDuration[spectrogramPlotType])
  const isSynced = useMassiviAppStore((state) => state.anchorValidationSection.isSpectrogramSyncEnabled);
  const setSyncedYAxisView = useMassiviAppStore((state) => state.anchorValidationSection.setSyncedYAxisView);

  const fullFrequencyView = useMemo(() => ({ minHz: FREQUENCY_MIN_HZ, maxHz: maxFrequencyHz }), [maxFrequencyHz]);
  const [frequencyView, setFrequencyView] = useState<FrequencyView>(fullFrequencyView);
  const visibleSpanHz = frequencyView.maxHz - frequencyView.minHz;
  const isMaxYAxisZoom = visibleSpanHz <= MAX_ZOOM_VISIBLE_HZ;
  const isFullFrequencyView = frequencyView.minHz === FREQUENCY_MIN_HZ &&  frequencyView.maxHz === maxFrequencyHz;

  const applyYAxisView = useCallback((nextView: FrequencyView) => {
    const spectrogramPlugin = spectrogramPluginRef.current;
    if (!spectrogramPlugin) return;

    const nextVisibleSpanHz = nextView.maxHz - nextView.minHz
    if (nextVisibleSpanHz <= 0 || maxFrequencyHz <=0) return 
    const yAxisZoomFactor = maxFrequencyHz / nextVisibleSpanHz;
    const hiddenAbovePercent = (maxFrequencyHz - nextView.maxHz) / maxFrequencyHz * FULL_PERCENT;

    spectrogramPlugin['wrapper'].style.overflow = 'hidden';
    spectrogramPlugin['canvasContainer'].style.transformOrigin = 'top';
    spectrogramPlugin['canvasContainer'].style.transform = `scaleY(${yAxisZoomFactor}) translateY(-${hiddenAbovePercent}%)`;
    setFrequencyView(nextView);
  }, [spectrogramPluginRef, maxFrequencyHz]);

  const applySyncedYAxisView = useCallback((nextView: FrequencyView) => {
    applyYAxisView(nextView);
    if (isSynced) setSyncedYAxisView(getSharedYAxisView(nextView, maxFrequencyHz));
  }, [applyYAxisView, isSynced, setSyncedYAxisView, maxFrequencyHz]);

  useEffect(() => {
    if (!isReadyAudio && !isFullFrequencyView) applyYAxisView(fullFrequencyView)
  }, [isReadyAudio, isFullFrequencyView, applyYAxisView, fullFrequencyView])

  const zoomInYAxis = useCallback((selectionTopRatio: number, selectionBottomRatio: number) => {
    const selectionMaxHz = frequencyView.maxHz - selectionTopRatio * visibleSpanHz;
    const selectionSpanHz = (selectionBottomRatio - selectionTopRatio) * visibleSpanHz;
    const nextVisibleSpanHz = Math.max(selectionSpanHz, MAX_ZOOM_VISIBLE_HZ);
    const nextMinHz = Math.max(FREQUENCY_MIN_HZ, selectionMaxHz - nextVisibleSpanHz);
    const nextMaxHz = nextMinHz + nextVisibleSpanHz;

    if (isSynced && nextMaxHz > maxSyncedFrequencyHz) {
      enqueueSnackbar({ variant: 'warning', message: `selection abovd ${formatMeasureFrequency(maxSyncedFrequencyHz)} - Turn off sync to zoom into this frequency range`});
      return;
    }
    applySyncedYAxisView({ minHz: nextMinHz, maxHz: nextMaxHz });
  }, [frequencyView, visibleSpanHz, isSynced, maxSyncedFrequencyHz, enqueueSnackbar, applySyncedYAxisView]);

  const zoomOutYAxis = useCallback(() => {
    const halfVisibleSpanHz = visibleSpanHz * CONTAINER_CENTER_RATIO;
    const nextMinHz = Math.max(FREQUENCY_MIN_HZ, frequencyView.minHz - halfVisibleSpanHz);
    const nextMaxHz = Math.min(maxFrequencyHz, frequencyView.maxHz + halfVisibleSpanHz);
    applySyncedYAxisView({ minHz: nextMinHz, maxHz: nextMaxHz });
  }, [frequencyView, visibleSpanHz, maxFrequencyHz, applySyncedYAxisView]);

  useWheelScroll({
    spectrogramContainerRef,
    waveSurferInstanceRef,
    spectrogramPlotType,
    isReadyAudio,
    frequencyView,
    maxScrollFrequencyHz: isSynced ? maxSyncedFrequencyHz : maxFrequencyHz,
    applyYAxisView: applySyncedYAxisView,
  });

  const minXAxisZoom = useMemo(() => {
    if (!initialView || !spectrogramContainer) return initialView?.minPxPerSec ?? 0;
    const fitToWidthPxPerSec = spectrogramContainer.clientWidth / audioDuration;
    return Math.max(initialView.minPxPerSec, fitToWidthPxPerSec);
  }, [audioDuration, spectrogramContainer, initialView]);

  const { selection, onDragStart, onDragMove, onDragEnd } = useDragSelection({
    spectrogramContainerRef,
    waveSurferInstanceRef,
    spectrogramPluginRef,
    spectrogramPlotType,
    isReadyAudio,
    minXAxisZoomPxPerSec: minXAxisZoom,
    onXAxisZoomIn: (minPxPerSec, scrollTime) => {
      applyXZoomView({ minPxPerSec, scrollTime });
    },
    onXAxisZoomOut: (minPxPerSec, scrollTime) => {
      applyXZoomView({ minPxPerSec, scrollTime });
    },
    onYAxisZoomIn: zoomInYAxis,
    onYAxisZoomOut: zoomOutYAxis,
    isMaxYAxisZoom,
  });

  const resetZoom = useCallback(() => {
    applyXZoomView({minPxPerSec: minXAxisZoom, scrollTime: 0})
    applySyncedYAxisView(fullFrequencyView)
    waveSurferInstanceRef.current?.setTime(leadInSeconds)
  }, [minXAxisZoom, applyXZoomView, applySyncedYAxisView, fullFrequencyView, leadInSeconds, waveSurferInstanceRef]);

  return {
    selection,
    frequencyView,
    applyYAxisView,
    onDragStart,
    onDragMove,
    onDragEnd,
    resetZoom,
  };
};
