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
  isReadyAudio,
}: AudioSpectrogramViewerProps) => (
  <SpectrogramViewerRootContainer>
    <SpectrogramRowContainer>
      <SpectrogramHeader title={title} />
      <SpectrogramPlotRow>
        <FrequencyLabels maxHz={maxHz} stepHz={stepHz} />
<<<<<<< HEAD
        <WavePlotView spectrogramContainerRef={spectrogramContainerRef} zoom={zoom} measure={measure} playback={playback} isReadyAudio={isReadyAudio}/>
=======
        <WavePlotView spectrogramContainerRef={spectrogramContainerRef} zoom={zoom} playback={playback} hover={hover} />
>>>>>>> 1d205b6 (change only the hook later)
      </SpectrogramPlotRow>
      <SpectrogramControlsRow zoom={zoom} playback={playback} detections={detections} sync={sync} isReadyAudio={isReadyAudio} />
    </SpectrogramRowContainer>
  </SpectrogramViewerRootContainer>
);
