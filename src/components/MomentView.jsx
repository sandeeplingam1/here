import { useState, useEffect, useRef, useCallback } from 'react'
import PresenceIndicator from './PresenceIndicator'
import FamiliarityTag from './FamiliarityTag'
import SharedSilence from './SharedSilence'
import VoiceNote from './VoiceNote'
import VoiceMessage from './VoiceMessage'
import LiquidBackground from './LiquidBackground'
import useLongPress from '../hooks/useLongPress'
import useSound from '../hooks/useSound'
import useHeartRateMonitor from '../hooks/useHeartRateMonitor'
import './MomentView.css'

function MomentView({ socket, moment, presences, deviceId, onLeave, onSwitchMode }) {
    const [messages, setMessages] = useState([])
    const [inputValue, setInputValue] = useState('')
    const [timeLeft, setTimeLeft] = useState(null)
    const [silenceDuration, setSilenceDuration] = useState(0)
    const [atmosphere, setAtmosphere] = useState('neutral')
    const [pulsingUsers, setPulsingUsers] = useState(new Set())
    const [isCapturing, setIsCapturing] = useState(false)
    const [isConnectingHeart, setIsConnectingHeart] = useState(false)

    const messagesEndRef = useRef(null)
    const backgroundRef = useRef(null)
    const { playPop, playNotification } = useSound()

    // Heartbeat Logic
    const handleBeatDetected = useCallback(() => {
        // Emit heartbeat to server
        if (socket && moment) {
            socket.emit('moment:heartbeat', {
                momentId: moment.id,
                targetDeviceId: null // Broadcast to all
            })
            // Local haptic
            if (navigator.vibrate) navigator.vibrate(50);
        }
    }, [socket, moment]);

    const {
        isScanning,
        bpm,
        signalStrength,
        startScanning,
        stopScanning,
        videoRef,
        canvasRef
    } = useHeartRateMonitor(handleBeatDetected);

    // Toggle Heart Connection Ritual
    const toggleHeartConnection = () => {
        if (isConnectingHeart) {
            stopScanning();
            setIsConnectingHeart(false);
        } else {
            setIsConnectingHeart(true);
            setTimeout(startScanning, 500); // Delay for animation
        }
    };

    useEffect(() => {
        // Cleanup on unmount
        return () => {
            stopScanning();
        }
    }, []);

    useEffect(() => {
        if (!socket || !moment) return

        socket.on('message:new', (message) => {
            setMessages(prev => [...prev, message])
            // Play sound if message is from others
            if (message.deviceId !== deviceId) {
                playNotification()
            }

            // Fade out message after 30 seconds
            setTimeout(() => {
                setMessages(prev => prev.filter(m => m.id !== message.id))
            }, 30000)
        })

        socket.on('moment:update', (updatedMoment) => {
            if (updatedMoment.id === moment.id) {
                const end = new Date(updatedMoment.endsAt).getTime()
                const now = Date.now()
                setTimeLeft(Math.max(0, Math.floor((end - now) / 1000)))
            }
        })

        socket.on('moment:silence', (data) => {
            setSilenceDuration(data.duration)
        })

        socket.on('moment:atmosphere', (state) => {
            setAtmosphere(state.mood)
        })

        socket.on('moment:heartbeat', ({ fromDeviceId, targetDeviceId }) => {
            if (targetDeviceId === deviceId || fromDeviceId === deviceId) {
                // If it's for me OR from me (feedback), show pulse
                // Wait, if it's from me, I triggered it locally, but seeing it confirms it sent.
                // Actually, if I receive my own echo, it's fine.
            }

            if (targetDeviceId === deviceId) {
                // Haptic feedback if supported (Android)
                if (navigator.vibrate) {
                    navigator.vibrate([50, 50, 50, 50]) // Heartbeat pattern
                }
            }

            // Visual feedback: show pulse on the SENDER'S avatar logic? 
            // Or if I am the receiver, I see pulse on Sender's avatar?
            // "Long press a friend to send a physical vibration".
            // So if A presses B:
            // - B feels vibration.
            // - B sees pulse on A's avatar (indicating A sent it).
            // - A sees pulse on B's avatar (indicating A sent it to B).

            let userToPulse = fromDeviceId // Default: show who sent it
            if (fromDeviceId === deviceId) {
                userToPulse = targetDeviceId // If I sent it, show who I sent it to
            }

            // If it's a broadcast beat (targetDeviceId is null), pulse the SENDER
            if (targetDeviceId === null) {
                userToPulse = fromDeviceId;
            }

            setPulsingUsers(prev => {
                const newSet = new Set(prev)
                newSet.add(userToPulse)
                return newSet
            })

            // Visual feedback - ripple liquid (optional, maybe too expensive to do every beat)

            // Remove pulse class after 0.5 seconds (quicker for real beats)
            setTimeout(() => {
                setPulsingUsers(prev => {
                    const newSet = new Set(prev)
                    newSet.delete(userToPulse)
                    return newSet
                })
            }, 500) // Faster decay for heartbeat rhythm
        })

        return () => {
            socket.off('message:new')
            socket.off('moment:update')
            socket.off('moment:silence')
            socket.off('moment:atmosphere')
            socket.off('moment:heartbeat')
        }
    }, [socket, moment, deviceId, handleBeatDetected])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    useEffect(() => {
        if (timeLeft === null || timeLeft <= 0) return

        const timer = setInterval(() => {
            setTimeLeft(prev => Math.max(0, prev - 1))
        }, 1000)

        return () => clearInterval(timer)
    }, [timeLeft])

    const handleSend = (e) => {
        e.preventDefault()
        if (!inputValue.trim() || !socket || !moment) return

        socket.emit('message:send', {
            momentId: moment.id,
            text: inputValue.trim(),
            type: 'text'
        })

        setInputValue('')
    }

    const handleVoiceSend = (audioData, duration) => {
        if (!socket || !moment) return

        socket.emit('message:send', {
            momentId: moment.id,
            audioData,
            duration,
            type: 'voice'
        })
    }

    const handleHeartbeat = (targetDeviceId) => {
        if (!socket || !moment) return

        // Haptic feedback for sender
        if (navigator.vibrate) {
            navigator.vibrate(20) // Short tick
        }

        socket.emit('moment:heartbeat', {
            momentId: moment.id,
            targetDeviceId
        })
    }

    const handleCapture = async () => {
        if (!backgroundRef.current || isCapturing) return

        setIsCapturing(true)
        playPop() // Sound feedback

        try {
            const blob = await backgroundRef.current.capture()
            if (!blob) return

            const file = new File([blob], 'here-moment.png', { type: 'image/png' })

            if (navigator.share) {
                await navigator.share({
                    title: 'here.',
                    text: 'a shared moment of silence.',
                    files: [file]
                })
            } else {
                // Fallback download
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `here-moment-${Date.now()}.png`
                a.click()
                URL.revokeObjectURL(url)
            }
        } catch (err) {
            console.error('Sharing failed:', err)
        } finally {
            setIsCapturing(false)
        }
    }

    const getTimePhrase = (seconds) => {
        if (seconds === null) return 'a moment is unfolding'
        if (seconds > 600) return 'a moment is unfolding'
        if (seconds > 300) return 'the moment continues'
        if (seconds > 60) return 'time is gentle here'
        return 'the moment will soon pass'
    }

    const momentPresences = presences.filter(p => p.momentId === moment?.id && p.deviceId !== deviceId)

    return (
        <div className="moment-view fade-in">
            <LiquidBackground ref={backgroundRef} atmosphere={atmosphere} />

            <div className="moment-header">
                {timeLeft !== null && (
                    <div className="moment-status">{getTimePhrase(timeLeft)}</div>
                )}

                <div className="header-actions">
                    <button
                        className="icon-button mode-button"
                        onClick={() => onSwitchMode('dream')}
                        title="enter dream state"
                    >
                        🌙
                    </button>
                    <button
                        className={`icon-button heart-button ${isConnectingHeart ? 'active' : ''}`}
                        onClick={toggleHeartConnection}
                        title="broadcast heartbeat"
                    >
                        💓
                    </button>
                    <button
                        className={`icon-button capture-button ${isCapturing ? 'loading' : ''}`}
                        onClick={handleCapture}
                        title="capture soul artifact"
                        disabled={isCapturing}
                    >
                        {isCapturing ? '✨' : '📸'}
                    </button>
                    <button className="leave-button" onClick={onLeave}>
                        leave
                    </button>
                </div>
            </div>

            {/* Heart Connection Ritual UI */}
            {isConnectingHeart && (
                <div className="heart-ritual-overlay fade-in">
                    <div className="heart-ritual-content">
                        <div className="camera-container">
                            <video ref={videoRef} className="heart-video" muted playsInline />
                            <canvas ref={canvasRef} className="heart-canvas" width="320" height="240" />
                            <div className={`finger-guide ${signalStrength > 0.3 ? 'detected' : ''}`} />
                        </div>
                        <p className="ritual-text">
                            {signalStrength > 0.3
                                ? "breathe. broadcasting your pulse."
                                : "place your finger gently on the camera."}
                        </p>
                        {bpm > 0 && <p className="bpm-display">{bpm} BPM</p>}
                    </div>
                </div>
            )}

            <SharedSilence silenceDuration={silenceDuration} />

            <div className="presence-list">
                {momentPresences.map(presence => (
                    <PresenceItem
                        key={presence.deviceId}
                        presence={presence}
                        isPulsing={pulsingUsers.has(presence.deviceId)}
                        onHeartbeat={() => handleHeartbeat(presence.deviceId)}
                    />
                ))}
                {momentPresences.length === 0 && (
                    <p className="no-one-yet">holding space</p>
                )}
            </div>

            <div className="messages">
                {messages.map(msg => (
                    msg.type === 'voice' ? (
                        <VoiceMessage
                            key={msg.id}
                            audioData={msg.audioData}
                            duration={msg.duration}
                            isOwn={msg.deviceId === deviceId}
                        />
                    ) : (
                        <div
                            key={msg.id}
                            className={`message ${msg.deviceId === deviceId ? 'own' : 'other'}`}
                        >
                            <div className="message-text">{msg.text}</div>
                            {msg.reaction && (
                                <span className="message-reaction">{msg.reaction}</span>
                            )}
                        </div>
                    )
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form className="message-input" onSubmit={handleSend}>
                <VoiceNote onSend={handleVoiceSend} socket={socket} />
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="presence is enough"
                    maxLength={200}
                />
                {inputValue.trim() && (
                    <button type="submit" className="send-button-soft">
                        send
                    </button>
                )}
            </form>
        </div>
    )
}

const PresenceItem = ({ presence, isPulsing, onHeartbeat }) => {
    const bind = useLongPress(() => {
        onHeartbeat()
    }, () => {
        // Optional: on click handling if needed
    })

    return (
        <div
            className={`presence-item ${isPulsing ? 'pulsing' : ''}`}
            {...bind}
        >
            <PresenceIndicator presence={presence} />
            <FamiliarityTag level={presence.familiarityLevel} />
        </div>
    )
}

export default MomentView
