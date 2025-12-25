import { useState, useEffect } from 'react'
import './ExitRitual.css'

function ExitRitual({ onComplete }) {
    const [isFading, setIsFading] = useState(false)

    useEffect(() => {
        // Show for 2 seconds, then fade out
        const fadeTimer = setTimeout(() => {
            setIsFading(true)
        }, 2000)

        // Complete after fade out animation
        const completeTimer = setTimeout(() => {
            onComplete()
        }, 3000) // 2s display + 1s fade

        return () => {
            clearTimeout(fadeTimer)
            clearTimeout(completeTimer)
        }
    }, [onComplete])

    return (
        <div className={`exit-ritual ${isFading ? 'fading-out' : ''}`}>
            <div className="exit-message">you were here</div>
        </div>
    )
}

export default ExitRitual
