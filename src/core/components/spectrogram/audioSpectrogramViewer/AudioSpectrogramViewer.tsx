import { FrequencyLabels } from "./components/frequencyLabels/FrequencyLabels";
import { SpectrogramHeader } from "./components/spectrogramHeader/SpectrogramHeader";
import { SpectrogramControlsRow } from "./components/spectrogramControlsRow/SpectrogramControlsRow";
import { WavePlotView } from "./components/wavePlotView/WavePlotView";
import {
  SpectrogramPlotRow,
  SpectrogramRowContainer,
  SpectrogramViewerRootContainer,
} from "./AudioSpectrogramViewer.styles";
import type { AudioSpectrogramViewerProps } from "./types";

export const AudioSpectrogramViewer = ({
  title,
  maxHz,
  stepHz,
  spectrogramContainerRef,
  zoom,
  measure,
  playback,
  hover,
  detections,
  sync,
  timeline,
  isReadyAudio,
}: AudioSpectrogramViewerProps) => (
  <SpectrogramViewerRootContainer>
    <SpectrogramRowContainer>
      <SpectrogramHeader title={title} />
      <SpectrogramPlotRow>
        <FrequencyLabels maxHz={maxHz} stepHz={stepHz} frequencyView={zoom.frequencyView} />
        <WavePlotView spectrogramContainerRef={spectrogramContainerRef} zoom={zoom} measure={measure} playback={playback} timeline={timeline} hover={hover} isReadyAudio={isReadyAudio} />
      </SpectrogramPlotRow>
      <SpectrogramControlsRow zoom={zoom} playback={playback} detections={detections} sync={sync} isReadyAudio={isReadyAudio} />
    </SpectrogramRowContainer>
  </SpectrogramViewerRootContainer>
);
