import { useState, useEffect } from 'react'
import './SharedSilence.css'

function SharedSilence({ silenceDuration }) {
    const [isVisible, setIsVisible] = useState(false)
    const [isFading, setIsFading] = useState(false)

    useEffect(() => {
        // Show silence indicator after 2 minutes (120 seconds)
        if (silenceDuration >= 120) {
            setIsVisible(true)
            setIsFading(false)
        } else if (isVisible) {
            // Fade out when silence is broken
            setIsFading(true)
            setTimeout(() => {
                setIsVisible(false)
                setIsFading(false)
            }, 1000) // Match fadeOut animation duration
        }
    }, [silenceDuration, isVisible])

    const getSilencePhrase = (seconds) => {
        const minutes = Math.floor(seconds / 60)

        if (minutes < 5) {
            return 'comfortable silence'
        } else if (minutes < 10) {
            return 'just being here together'
        } else {
            return 'shared presence'
        }
    }

    const formatDuration = (seconds) => {
        const minutes = Math.floor(seconds / 60)
        return `${minutes}m`
    }

    if (!isVisible) return null

    return (
        <div className={`shared-silence ${isFading ? 'fading' : ''}`}>
            <span className="silence-phrase">{getSilencePhrase(silenceDuration)}</span>
            <span className="silence-duration">{formatDuration(silenceDuration)}</span>
        </div>
    )
}

export default SharedSilence
