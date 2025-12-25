import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import LandingScreen from './components/LandingScreen'
import MomentView from './components/MomentView'

// Get or create anonymous device ID
function getDeviceId() {
    let deviceId = localStorage.getItem('deviceId')
    if (!deviceId) {
        deviceId = crypto.randomUUID()
        localStorage.setItem('deviceId', deviceId)
    }
    return deviceId
}

function App() {
    const [socket, setSocket] = useState(null)
    const [deviceId] = useState(getDeviceId())
    const [presenceCount, setPresenceCount] = useState(0)
    const [currentMoment, setCurrentMoment] = useState(null)
    const [presences, setPresences] = useState([])

    useEffect(() => {
        // Connect to server
        const newSocket = io('http://localhost:3001', {
            auth: { deviceId }
        })

        newSocket.on('connect', () => {
            console.log('Connected to server')
        })

        newSocket.on('presence:update', (data) => {
            setPresenceCount(data.count)
            setPresences(data.users || [])
        })

        newSocket.on('moment:joined', (moment) => {
            setCurrentMoment(moment)
        })

        newSocket.on('moment:ended', () => {
            setCurrentMoment(null)
        })

        setSocket(newSocket)

        return () => {
            newSocket.close()
        }
    }, [deviceId])

    const handleJoinMoment = () => {
        if (socket) {
            socket.emit('moment:join')
        }
    }

    const handleLeaveMoment = () => {
        if (socket && currentMoment) {
            socket.emit('moment:leave', currentMoment.id)
            setCurrentMoment(null)
        }
    }

    if (!socket) {
        return (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                <p>connecting...</p>
            </div>
        )
    }

    return (
        <div className="app">
            {!currentMoment ? (
                <LandingScreen
                    presenceCount={presenceCount}
                    onJoin={handleJoinMoment}
                />
            ) : (
                <MomentView
                    socket={socket}
                    moment={currentMoment}
                    presences={presences}
                    deviceId={deviceId}
                    onLeave={handleLeaveMoment}
                />
            )}
        </div>
    )
}

export default App
