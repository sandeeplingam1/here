import { useState, useRef } from 'react'
import './VoiceMessage.css'

function VoiceMessage({ audioData, duration, isOwn, onFadeComplete }) {
    const [isPlaying, setIsPlaying] = useState(false)
    const [progress, setProgress] = useState(0)
    const audioRef = useRef(null)

    const handlePlay = () => {
        if (!audioRef.current) {
            // Create audio element from base64 data
            const audio = new Audio(`data:audio/webm;base64,${audioData}`)
            audioRef.current = audio

            audio.onended = () => {
                setIsPlaying(false)
                setProgress(0)
            }

            audio.ontimeupdate = () => {
                const currentProgress = (audio.currentTime / audio.duration) * 100
                setProgress(currentProgress)
            }
        }

        if (isPlaying) {
            audioRef.current.pause()
            setIsPlaying(false)
        } else {
            audioRef.current.play()
            setIsPlaying(true)
        }
    }

    return (
        <div className={`voice-message float-in ${isOwn ? 'own' : 'other'}`}>
            <button className="voice-play-button" onClick={handlePlay}>
                {isPlaying ? '⏸' : '▶'}
            </button>
            <div
                className="voice-waveform"
                style={{ '--progress': `${progress}%` }}
            />
            <span className="voice-duration">{duration}s</span>
        </div>
    )
}

export default VoiceMessage
