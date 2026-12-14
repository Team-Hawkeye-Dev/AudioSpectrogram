import { useAudioSpectrogramUrl } from "../../hooks/useAudioSpectrogramUrl"
import { useAudioSpectrogramViewer } from "../../hooks/useAudioSpectrogramViewer"
import { useTimeShiftedAudioUrl } from "../../hooks/useTimeShiftedAudioUrl"
import { useZoomSelection } from "../../hooks/useZoomSelection"
import { useMeasureSelection } from "../../hooks/useMeasureSelection"
import { DEFAULT_TIME_SHIFT, SPECTROGRAM_TITLE } from "../../consts/audioSpectrogram.consts"
import { useSpectrogramSync } from "../../hooks/useSpectrogramSync"
import type { AudioSpectrogramSource } from "../../types/audioSpectrogram.types"
import { AudioSpectrogramViewer } from "../../../../../core/components/spectrogram/audioSpectrogramViewer/AudioSpectrogramViewer"
import { MS_PER_SECOND } from "../../../../../core/components/spectrogram/audioSpectrogramViewer/consts"

export const AudioSpectrogramSourcePlot = ({
    audioGuid,
    spectrogramType,
    maxHz,
    stepHz,
    earliestStartTimeMs
}: AudioSpectrogramSource) => {
    const { audioUrl, pickingLabelData, recordingStartTimeMs } = useAudioSpectrogramUrl(audioGuid, spectrogramType)
    const timeShift = recordingStartTimeMs !== undefined && earliestStartTimeMs !== undefined
        ? (recordingStartTimeMs - earliestStartTimeMs) / MS_PER_SECOND
        : undefined
    const timeShiftedAudioUrl = useTimeShiftedAudioUrl(spectrogramType, audioGuid, audioUrl, timeShift)
    const viewer = useAudioSpectrogramViewer(timeShiftedAudioUrl, maxHz, spectrogramType, pickingLabelData, earliestStartTimeMs, timeShift ?? DEFAULT_TIME_SHIFT)
    const zoom = useZoomSelection(viewer)
    const measure = useMeasureSelection({ ...viewer, maxFrequencyHz: maxHz })
    const sync = useSpectrogramSync({ ...viewer, resetZoom: zoom.resetZoom })
    const { spectrogramContainerRef, isPlaying, detections, timeline, isReadyAudio, togglePlay, playbackPosition } = viewer

    return (
        <>
            {audioUrl && audioGuid && timeline && (<AudioSpectrogramViewer
            title={SPECTROGRAM_TITLE[spectrogramType]}
            maxHz={maxHz}
            stepHz={stepHz}
            spectrogramContainerRef={spectrogramContainerRef}
            isReadyAudio={isReadyAudio}
            zoom={zoom}
            measure={measure}
            playback={{ isPlaying, togglePlay, playbackPosition }}
            detections={detections}
            sync={sync}
            timeline={timeline}
        />)}
        </>
    )
}
