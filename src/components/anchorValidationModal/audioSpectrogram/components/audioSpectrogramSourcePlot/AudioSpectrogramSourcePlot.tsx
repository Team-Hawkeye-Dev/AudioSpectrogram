import { useAudioSpectrogramUrl } from "../../hooks/useAudioSpectrogramUrl"
import { useAudioSpectrogramViewer } from "../../hooks/useAudioSpectrogramViewer"
import { useZoomSelection } from "../../hooks/useZoomSelection"
import { useMeasureSelection } from "../../hooks/useMeasureSelection"
import { DEFAULT_TIME_SHIFT, SPECTROGRAM_TITLE } from "../../consts/audioSpectrogram.consts"
import { useSpectrogramSync } from "../../hooks/useSpectrogramSync"
import { useSpectrogramHover } from "../../hooks/useSpectrogramHover"
import type { AudioSpectrogramSourcePlotProps } from "../../types/audioSpectrogram.types"
import { AudioSpectrogramViewer } from "../../../../../core/components/spectrogram/audioSpectrogramViewer/AudioSpectrogramViewer"
import { MS_PER_SECOND } from "../../../../../core/components/spectrogram/audioSpectrogramViewer/consts"
import { shiftRecordingStartTimeMs } from "../../utils/timeShift"

export const AudioSpectrogramSourcePlot = ({
    audioGuid,
    spectrogramType,
    maxHz,
    stepHz,
    earliestStartTimeMs,
    timeShiftSeconds,
    maxSyncedFrequencyHz,
}: AudioSpectrogramSourcePlotProps) => {
    const { audioUrl, pickingLabelData, recordingStartTimeMs } = useAudioSpectrogramUrl(audioGuid, spectrogramType)
    const correctedRecordingStartMs = shiftRecordingStartTimeMs(recordingStartTimeMs, timeShiftSeconds)
    const leadInSeconds = correctedRecordingStartMs !== undefined && earliestStartTimeMs !== undefined
        ? (correctedRecordingStartMs - earliestStartTimeMs) / MS_PER_SECOND
        : undefined
    const viewer = useAudioSpectrogramViewer(audioUrl, maxHz, spectrogramType, pickingLabelData, earliestStartTimeMs, leadInSeconds ?? DEFAULT_TIME_SHIFT)
    const zoom = useZoomSelection({ ...viewer, maxSyncedFrequencyHz })
    const measure = useMeasureSelection({ ...viewer, maxFrequencyHz: maxHz })
    const sync = useSpectrogramSync({ ...viewer, ...zoom })
    const hover = useSpectrogramHover({ ...viewer, maxFrequencyHz: maxHz })
    const { spectrogramContainerRef, isPlaying, detections, timeline, isReadyAudio, togglePlay, playbackPosition } = viewer

    return (
        <>
            {audioGuid && timeline && (<AudioSpectrogramViewer
            title={SPECTROGRAM_TITLE[spectrogramType]}
            maxHz={maxHz}
            stepHz={stepHz}
            spectrogramContainerRef={spectrogramContainerRef}
            isReadyAudio={isReadyAudio}
            zoom={zoom}
            measure={measure}
            playback={{ isPlaying, togglePlay, playbackPosition }}
            hover={hover}
            detections={detections}
            sync={sync}
            timeline={timeline}
        />)}
        </>
    )
}
