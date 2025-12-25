import { useEffect, useState } from 'react'
import './Atmosphere.css'

function Atmosphere({ socket }) {
    const [mood, setMood] = useState('neutral')

    useEffect(() => {
        if (!socket) return

        socket.on('moment:atmosphere', (state) => {
            setMood(state.mood)
        })

        return () => {
            socket.off('moment:atmosphere')
        }
    }, [socket])

    return (
        <div className={`atmosphere-layer ${mood}`} aria-hidden="true" />
    )
}

export default Atmosphere
