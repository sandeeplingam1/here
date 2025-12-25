import { useEffect, useState, useRef } from 'react'
import useSound from '../hooks/useSound'
import './DreamState.css'

function DreamState({ socket, momentId, presences, deviceId, onWake }) {
    const [ripples, setRipples] = useState([])
    const { playPop } = useSound()
    const containerRef = useRef(null)

    // Handle incoming pulses/heartbeats
    useEffect(() => {
        if (!socket) return

        const handleHeartbeat = ({ fromDeviceId }) => {
            triggerRipple(fromDeviceId)
            if (navigator.vibrate) navigator.vibrate(50)
        }

        socket.on('moment:heartbeat', handleHeartbeat)

        return () => {
            socket.off('moment:heartbeat', handleHeartbeat)
        }
    }, [socket])

    const triggerRipple = (id) => {
        const x = Math.random() * window.innerWidth
        const y = Math.random() * window.innerHeight
        const newRipple = { id: Date.now() + Math.random(), x, y }

        setRipples(prev => [...prev, newRipple])

        // Cleanup ripple
        setTimeout(() => {
            setRipples(prev => prev.filter(r => r.id !== newRipple.id))
        }, 3000)
    }

    const handleTouch = (e) => {
        // Send a gentle pulse to others
        if (socket && momentId) {
            socket.emit('moment:heartbeat', {
                momentId: momentId,
                targetDeviceId: null // Broadcast
            })
            playPop()

            // Visual feedback for self
            const t = e.touches ? e.touches[0] : e;
            const newRipple = { id: Date.now(), x: t.clientX, y: t.clientY, self: true }
            setRipples(prev => [...prev, newRipple])
            setTimeout(() => {
                setRipples(prev => prev.filter(r => r.id !== newRipple.id))
            }, 3000)
        }
    }

    // Double tap to wake
    const [lastTap, setLastTap] = useState(0)
    const handleWakeTap = () => {
        const now = Date.now()
        if (now - lastTap < 300) {
            onWake()
        }
        setLastTap(now)
    }

    return (
        <div
            className="dream-state"
            ref={containerRef}
            onClick={handleTouch}
            onTouchStart={handleTouch}
        >
            <div className="dream-hint">
                <button className="wake-button" onClick={onWake}>
                    ☀︎
                </button>
            </div>

            {ripples.map(ripple => (
                <div
                    key={ripple.id}
                    className={`dream-ripple ${ripple.self ? 'self' : ''}`}
                    style={{ left: ripple.x, top: ripple.y }}
                />
            ))}

            <div className="active-sleepers">
                {presences.length > 1 && (
                    <span className="sleeper-count">{presences.length - 1} nearby</span>
                )}
            </div>
        </div>
    )
}

export default DreamState
