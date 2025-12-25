import { useState, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
import io from 'socket.io-client'
import MomentView from './components/MomentView'
import Onboarding from './components/Onboarding'
import SkyScene from './components/SkyScene'
import DreamState from './components/DreamState'
import EchoRadar from './components/EchoRadar'
import { useConstellation } from './hooks/useConstellation'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

function App() {
    const [socket, setSocket] = useState(null)
    const [deviceId, setDeviceId] = useState(null)
    const [moment, setMoment] = useState(null)
    const [presences, setPresences] = useState([])
    const [showOnboarding, setShowOnboarding] = useState(true)
    const [viewingSky, setViewingSky] = useState(false)
    const [viewingEchoes, setViewingEchoes] = useState(false)
    const [appMode, setAppMode] = useState('day') // 'day' | 'dream'

    // Track constellations
    const stars = useConstellation(presences);

    useEffect(() => {
        // Theme updater based on time
        const updateTimeOfDay = () => {
            const hour = new Date().getHours()
            const body = document.body
            body.classList.remove('time-morning', 'time-afternoon', 'time-evening', 'time-night')

            if (hour >= 5 && hour < 12) {
                body.classList.add('time-morning')
            } else if (hour >= 17 && hour < 22) {
                body.classList.add('time-evening')
            } else if (hour >= 22 || hour < 6) {
                body.classList.add('time-night')
                // Auto-switch to dream mode at night if initializing?
                // Let's just default setAppMode if it's the first load
            }
        }
        updateTimeOfDay()

        // Set initial mode based on time (if late night)
        const h = new Date().getHours()
        if (h >= 22 || h < 6) {
            setAppMode('dream')
        }

        const interval = setInterval(updateTimeOfDay, 60 * 60 * 1000)
        return () => clearInterval(interval)
    }, [])

    useEffect(() => {
        let id = localStorage.getItem('here_device_id')
        if (!id) {
            id = uuidv4()
            localStorage.setItem('here_device_id', id)
        }
        setDeviceId(id)

        const newSocket = io(API_URL, {
            query: { deviceId: id }
        })
        setSocket(newSocket)

        newSocket.on('moment:state', (state) => {
            setMoment(state.moment)
            setPresences(state.presences)
        })

        newSocket.on('presence:update', (updatedPresences) => {
            setPresences(updatedPresences)
        })

        return () => newSocket.close()
    }, [])

    const handleEnterMoment = () => {
        if (socket) {
            socket.emit('moment:join')
            setShowOnboarding(false)
        }
    }

    const handleLeaveMoment = () => {
        if (socket) {
            socket.emit('moment:leave')
            setMoment(null)
            setShowOnboarding(true)
        }
    }

    if (viewingSky) {
        return (
            <SkyScene
                constellationData={stars}
                onClose={() => setViewingSky(false)}
            />
        )
    }

    if (viewingEchoes && socket) {
        return (
            <EchoRadar
                socket={socket}
                onClose={() => setViewingEchoes(false)}
            />
        )
    }

    if (showOnboarding) {
        return (
            <Onboarding
                onEnter={handleEnterMoment}
                onViewSky={() => setViewingSky(true)}
                onViewEchoes={() => setViewingEchoes(true)}
            />
        )
    }

    // Render Dream State if mode is dream
    if (appMode === 'dream' && socket && moment) {
        // Dynamic import to avoid circular dep if needed, but standard import top level is fine
        // We need to import DreamState at top
        return (
            <DreamState
                socket={socket}
                momentId={moment.id}
                presences={presences}
                deviceId={deviceId}
                onWake={() => setAppMode('day')}
            />
        )
    }

    return (
        <div className="app-container">
            {socket && moment ? (
                <MomentView
                    socket={socket}
                    moment={moment}
                    presences={presences}
                    deviceId={deviceId}
                    onLeave={handleLeaveMoment}
                    onSwitchMode={(mode) => setAppMode(mode)}
                />
            ) : (
                <div className="loading-screen">
                    <div className="spinner"></div>
                    <p>listening for a moment...</p>
                </div>
            )}
        </div>
    )
}

export default App
