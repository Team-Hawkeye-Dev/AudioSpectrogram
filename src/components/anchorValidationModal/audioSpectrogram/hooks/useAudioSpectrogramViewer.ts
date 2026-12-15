import { useCallback, useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import type WindowedSpectrogramPlugin from 'wavesurfer.js/dist/plugins/spectrogram-windowed.js';
import type RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import { useTheme } from '@mui/material/styles';
import {
  DEFAULT_INITIAL_SCROLL_TIME,
  INITIAL_PLAYBACK_POSITION,
  VISIBLE_WINDOW_SECONDS,
  type SpectrogramType,
} from '../consts/audioSpectrogram.consts';
import { getSpectrogramHeightPx } from '../utils/spectrogramHeight';
import { createWaveSurferPlugins, DEFAULT_WAVESURFER_OPTIONS } from '../consts/audioSpectrogramPluginsSettings';
import type { AudioSpectrogramViewerProps, InitialView } from '../types/audioSpectrogram.types';
import { onSpectrogramPlayback, onSpectrogramReady, rerenderSpectrogramAtZoom } from '../utils/spectrogramActions';
import { createTimelineControls } from '../utils/createTimelineControls';
import { loadAudioWithLeadIn } from '../utils/loadAudioWithLeadIn';
import { useLabelRegions } from './useLabelRegions';
import type { PlaybackPosition } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { useMassiviAppStore } from '../../../../store/useStore';

export const useAudioSpectrogramViewer = (audioUrl: string | undefined, maxFrequencyHz: number, spectrogramPlotType: SpectrogramType, pickingLabelData: string | undefined, timelineStartMs: number | undefined, leadInSeconds: number): AudioSpectrogramViewerProps => {
  const theme = useTheme();
  const spectrogramContainerRef = useRef<HTMLDivElement | null>(null);
  const waveSurferInstanceRef = useRef<WaveSurfer | null>(null);
  const spectrogramPluginRef = useRef<WindowedSpectrogramPlugin | null>(null);
  const regionsPluginRef = useRef<RegionsPlugin | null>(null);
  const initialViewRef = useRef<InitialView | null>(null);

  const setSpectrogramAudioDuration = useMassiviAppStore((state) => state.anchorValidationSection.setSpectrogramAudioDuration)
  const setSpectrogramWindow = useMassiviAppStore((state) => state.anchorValidationSection.setSpectrogramWindow)

  const [isReadyAudio, setIsReadyAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState<PlaybackPosition>(INITIAL_PLAYBACK_POSITION);

  const setAudioDuration = useCallback(
    (audioDuration: number) => setSpectrogramAudioDuration(spectrogramPlotType, audioDuration),
    [setSpectrogramAudioDuration, spectrogramPlotType],
  );

  const applyXZoomView = useCallback((view: InitialView) => {
    const waveSurferInstance = waveSurferInstanceRef.current;
    const decodedAudio = waveSurferInstance?.getDecodedData()
    if (!waveSurferInstance || !decodedAudio) return;

    const { minPxPerSec, scrollTime } = view;
    const scrollOffsetPx = scrollTime * minPxPerSec
    waveSurferInstance.zoom(minPxPerSec);
    waveSurferInstance.setScroll(scrollOffsetPx)
    rerenderSpectrogramAtZoom(spectrogramPluginRef.current, decodedAudio)
  }, []);

  const fitViewToShortAudio = useCallback((audioDuration: number) => {
    if (audioDuration >= VISIBLE_WINDOW_SECONDS) return;
    const containerWidth = spectrogramContainerRef.current?.clientWidth;
    if (!containerWidth) return;

    const fitView: InitialView = {
      minPxPerSec: containerWidth / audioDuration,
      scrollTime: DEFAULT_INITIAL_SCROLL_TIME,
    }
    initialViewRef.current = fitView;
    setSpectrogramWindow(spectrogramPlotType, {
      currentStartTime: DEFAULT_INITIAL_SCROLL_TIME,
      currentEndTime: audioDuration
    })
    applyXZoomView(fitView)
  }, [spectrogramPlotType, setSpectrogramWindow, applyXZoomView]);

  useEffect(() => {
    const spectrogramContainer = spectrogramContainerRef.current;
    if (!spectrogramContainer || !audioUrl || timelineStartMs === undefined) return;

    const containerWidth = spectrogramContainer.clientWidth;
    const containerHeight = getSpectrogramHeightPx(spectrogramContainer);

    const defaultView: InitialView = {
      minPxPerSec: containerWidth / VISIBLE_WINDOW_SECONDS,
      scrollTime: DEFAULT_INITIAL_SCROLL_TIME
    }
    initialViewRef.current = defaultView
    setSpectrogramWindow(spectrogramPlotType, {
      currentStartTime: DEFAULT_INITIAL_SCROLL_TIME,
      currentEndTime: VISIBLE_WINDOW_SECONDS
    })

    const { spectrogramPlugin, regionsPlugin, plugins } = createWaveSurferPlugins({
      containerHeight,
      maxFrequencyHz,
      theme,
      timelineStartMs
    })
    spectrogramPluginRef.current = spectrogramPlugin
    regionsPluginRef.current = regionsPlugin

    const waveSurfer = WaveSurfer.create({
      ...DEFAULT_WAVESURFER_OPTIONS,
      container: spectrogramContainer,
      minPxPerSec: defaultView.minPxPerSec,
      plugins,
    });

    onSpectrogramPlayback(waveSurfer, setIsPlaying, setPlaybackPosition, leadInSeconds);

    const cleanupSpectrogram = onSpectrogramReady(
      waveSurferInstanceRef,
      waveSurfer,
      setAudioDuration,
      setIsReadyAudio,
      fitViewToShortAudio
    )

    const audioLoading = new AbortController()
    loadAudioWithLeadIn(waveSurfer, audioUrl, leadInSeconds, audioLoading.signal)

    return () => {
      audioLoading.abort()
      cleanupSpectrogram()
      spectrogramPluginRef.current = null
      regionsPluginRef.current = null
      setIsPlaying(false)
      setPlaybackPosition(INITIAL_PLAYBACK_POSITION)
    }
  }, [audioUrl, maxFrequencyHz, theme, spectrogramPlotType, timelineStartMs, leadInSeconds, setAudioDuration, setSpectrogramWindow, applyXZoomView, fitViewToShortAudio]);

  const detections = useLabelRegions({
    spectrogramContainerRef,
    waveSurferInstanceRef,
    regionsPluginRef,
    audioUrl,
    pickingLabelData,
    leadInSeconds,
    isReadyAudio,
  });

  const togglePlay = () => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!waveSurfer) return;

    const currentTime = waveSurfer.getCurrentTime();
    const isBeforeRecording = currentTime < leadInSeconds;
    const isAtEnd = currentTime >= waveSurfer.getDuration();

    if (isBeforeRecording || isAtEnd) waveSurfer.play(leadInSeconds);
    else waveSurfer.playPause();
  };

  return {
    spectrogramContainerRef,
    waveSurferInstanceRef,
    spectrogramPluginRef,
    maxFrequencyHz,
    initialViewRef,
    spectrogramPlotType,
    isReadyAudio,
    isPlaying,
    togglePlay,
    playbackPosition,
    detections,
    timeline: createTimelineControls(waveSurferInstanceRef, timelineStartMs, leadInSeconds),
    applyXZoomView,
    leadInSeconds,
  };
};
