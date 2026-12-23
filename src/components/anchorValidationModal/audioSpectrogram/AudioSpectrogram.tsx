import GraphicEqIcon from "@mui/icons-material/GraphicEq";
import { CircularProgress } from "@mui/material";
import { AudioSpectrogramSourcePlot } from "./components/audioSpectrogramSourcePlot/AudioSpectrogramSourcePlot";
import {
  BOTTOM_SPECTROGRAM_STEP_HZ,
  DEFAULT_TIME_SHIFT,
  MAX_HZ_BOTTOM_SPECTROGRAM,
  MAX_HZ_TOP_SPECTROGRAM,
  SpectrogramType,
  TOP_SPECTROGRAM_STEP_HZ,
} from "./consts/audioSpectrogram.consts";
import {
  AnchorValidationModalContainer,
  SpectrogramLoadingOverlay,
  SpectrogramPlotArea,
  SpectrogramPlotGroup,
  SpectrogramTitle,
} from "./AudioSpectrogram.styles";
import { useMassiviAppStore } from "../../../store/useStore";
import { useAreAllSpectrogramsReady } from "./hooks/useAreAllSpectrogramsReady";
import { useAudioSpectrogramUrl } from "./hooks/useAudioSpectrogramUrl";
import type { AudioSpectrogramSource } from "./types/audioSpectrogram.types";
import { shiftRecordingStartTimeMs } from "./utils/timeShift";

export const AudioSpectrogramModal = () => {
  const spectrogramAudioGuid = useMassiviAppStore((state) => state.anchorValidationSection.spectrogramAudioGuid)
  const spectrogramTimeShiftSeconds = useMassiviAppStore((state) => state.anchorValidationSection.spectrogramTimeShiftSeconds)
  const areAllSpectrogramReady = useAreAllSpectrogramsReady()

  const topSound = useAudioSpectrogramUrl(spectrogramAudioGuid[SpectrogramType.TOP], SpectrogramType.TOP)
  const bottomSound = useAudioSpectrogramUrl(spectrogramAudioGuid[SpectrogramType.BOTTOM], SpectrogramType.BOTTOM)

  const startTimesMs = [shiftRecordingStartTimeMs(topSound.recordingStartTimeMs, spectrogramTimeShiftSeconds), bottomSound.recordingStartTimeMs].filter((startTimeMs) => startTimeMs !== undefined)

  const earliestStartTimeMs = Math.min(...startTimesMs)

  const audioSpectrogramSources: AudioSpectrogramSource[] = [
    {
      audioGuid: spectrogramAudioGuid[SpectrogramType.TOP],
      spectrogramType: SpectrogramType.TOP,
      maxHz: MAX_HZ_TOP_SPECTROGRAM,
      stepHz: TOP_SPECTROGRAM_STEP_HZ,
      earliestStartTimeMs,
      timeShiftSeconds: spectrogramTimeShiftSeconds,
    },
    {
      audioGuid: spectrogramAudioGuid[SpectrogramType.BOTTOM],
      spectrogramType: SpectrogramType.BOTTOM,
      maxHz: MAX_HZ_BOTTOM_SPECTROGRAM,
      stepHz: BOTTOM_SPECTROGRAM_STEP_HZ,
      earliestStartTimeMs,
      timeShiftSeconds: DEFAULT_TIME_SHIFT,
    }
  ]
  const maxSyncedFrequencyHz = Math.min(...audioSpectrogramSources.map(({ maxHz }) => maxHz))

  return (
    <AnchorValidationModalContainer>
      <SpectrogramTitle>
        <GraphicEqIcon fontSize="small" />
        Spectrogram (switch icon)
      </SpectrogramTitle>
      <SpectrogramPlotArea>
        {!areAllSpectrogramReady && (
          <SpectrogramLoadingOverlay>
            <CircularProgress/>
          </SpectrogramLoadingOverlay>
        )}
        <SpectrogramPlotGroup ready={areAllSpectrogramReady}>
          {audioSpectrogramSources.map((source) => (
            <AudioSpectrogramSourcePlot
              key={source.spectrogramType}
              {...source}
              maxSyncedFrequencyHz={maxSyncedFrequencyHz}
            />
          ))}
        </SpectrogramPlotGroup>
      </SpectrogramPlotArea>
    </AnchorValidationModalContainer>
  );
};
