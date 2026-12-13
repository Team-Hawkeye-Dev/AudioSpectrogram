import { FREQUENCY_MIN_HZ } from '../consts/audioSpectrogram.consts';
import type { FrequencyView } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';

export const isSameYAxisView = (firstView: FrequencyView, secondView: FrequencyView) =>
  firstView.minHz === secondView.minHz && firstView.maxHz === secondView.maxHz;

export const getFullYAxisView = (maxFrequencyHz: number): FrequencyView => ({ minHz: FREQUENCY_MIN_HZ, maxHz: maxFrequencyHz });

export const getSharedYAxisView = (frequencyView: FrequencyView, maxFrequencyHz: number): FrequencyView | null => {
  const isFullYAxisView = isSameYAxisView(frequencyView, getFullYAxisView(maxFrequencyHz));
  return isFullYAxisView ? null : frequencyView;
};

export const fitSyncedYAxisViewToPlot = (syncedYAxisView: FrequencyView | null, maxFrequencyHz: number): FrequencyView => {
  if (!syncedYAxisView) return getFullYAxisView(maxFrequencyHz);

  const syncedSpanHz = syncedYAxisView.maxHz - syncedYAxisView.minHz;
  const visibleSpanHz = Math.min(syncedSpanHz, maxFrequencyHz);
  const visibleMaxHz = Math.min(syncedYAxisView.maxHz, maxFrequencyHz);
  const visibleMinHz = Math.max(FREQUENCY_MIN_HZ, visibleMaxHz - visibleSpanHz);

  return { minHz: visibleMinHz, maxHz: visibleMinHz + visibleSpanHz };
};

export const followSyncedYAxisView = (
  frequencyView: FrequencyView,
  syncedYAxisView: FrequencyView | null,
  maxFrequencyHz: number,
  applyYAxisView: (view: FrequencyView) => void,
) => {
  const targetYAxisView = fitSyncedYAxisViewToPlot(syncedYAxisView, maxFrequencyHz);
  if (!isSameYAxisView(targetYAxisView, frequencyView)) applyYAxisView(targetYAxisView);
};
