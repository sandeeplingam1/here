import { useState, useEffect, useRef } from 'react'
import PresenceIndicator from './PresenceIndicator'
import FamiliarityTag from './FamiliarityTag'
import './MomentView.css'

function MomentView({ socket, moment, presences, deviceId, onLeave }) {
    const [messages, setMessages] = useState([])
    const [inputValue, setInputValue] = useState('')
    const [timeLeft, setTimeLeft] = useState(null)
    const messagesEndRef = useRef(null)

    useEffect(() => {
        if (!socket || !moment) return

        socket.on('message:new', (message) => {
            setMessages(prev => [...prev, message])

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

        return () => {
            socket.off('message:new')
            socket.off('moment:update')
        }
    }, [socket, moment])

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
            text: inputValue.trim()
        })

        setInputValue('')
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
            <div className="moment-header">
                {timeLeft !== null && (
                    <div className="moment-status">{getTimePhrase(timeLeft)}</div>
                )}
                <button className="leave-button" onClick={onLeave}>
                    leave
                </button>
            </div>

            <div className="presence-list">
                {momentPresences.map(presence => (
                    <div key={presence.deviceId} className="presence-item">
                        <PresenceIndicator presence={presence} />
                        <FamiliarityTag level={presence.familiarityLevel} />
                    </div>
                ))}
                {momentPresences.length === 0 && (
                    <p className="no-one-yet">holding space</p>
                )}
            </div>

            <div className="messages">
                {messages.map(msg => (
                    <div
                        key={msg.id}
                        className={`message ${msg.deviceId === deviceId ? 'own' : 'other'} fade-in`}
                    >
                        <div className="message-text">{msg.text}</div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form className="message-input" onSubmit={handleSend}>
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

export default MomentView
