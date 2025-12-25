import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import * as presence from './presence.js'
import * as moments from './moments.js'

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
    cors: {
        origin: 'http://localhost:5173',
        methods: ['GET', 'POST']
    }
})

app.use(cors())
app.use(express.json())

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        users: presence.getPresenceCount(),
        moments: moments.getAllMoments().length
    })
})

io.on('connection', (socket) => {
    const deviceId = socket.handshake.auth.deviceId

    if (!deviceId) {
        socket.disconnect()
        return
    }

    console.log(`User connected: ${deviceId}`)
    presence.userConnected(socket.id, deviceId)

    // Broadcast updated presence to all clients
    const broadcastPresence = () => {
        io.emit('presence:update', {
            count: presence.getPresenceCount(),
            users: presence.getAllPresences()
        })
    }

    broadcastPresence()

    // User wants to join a moment
    socket.on('moment:join', () => {
        const moment = moments.getOrCreateActiveMoment()
        moments.joinMoment(moment.id, deviceId)
        presence.setUserMoment(deviceId, moment.id)

        // Join socket room for moment
        socket.join(moment.id)

        // Get presences with familiarity data for this user
        const presencesWithFamiliarity = presence.getPresencesWithFamiliarity(deviceId)
            .filter(p => p.momentId === moment.id)

        socket.emit('moment:joined', {
            id: moment.id,
            endsAt: moment.endsAt,
            presences: presencesWithFamiliarity
        })

        // Broadcast updated presence to everyone in the moment
        io.to(moment.id).emit('moment:update', {
            id: moment.id,
            endsAt: moment.endsAt
        })

        broadcastPresence()
    })

    // User sends a message
    socket.on('message:send', ({ momentId, text }) => {
        const message = moments.addMessage(momentId, deviceId, text)

        if (message) {
            // Broadcast message to everyone in the moment
            io.to(momentId).emit('message:new', message)
        }
    })

    // User leaves a moment
    socket.on('moment:leave', (momentId) => {
        moments.leaveMoment(momentId, deviceId)
        presence.setUserMoment(deviceId, null)
        socket.leave(momentId)

        socket.emit('moment:ended')
        broadcastPresence()
    })

    // User disconnects
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${deviceId}`)

        const userPresence = presence.getUserPresence(deviceId)
        if (userPresence && userPresence.momentId) {
            const affectedUserIds = moments.leaveMoment(userPresence.momentId, deviceId)

            // Notify remaining users if moment ended
            if (affectedUserIds && affectedUserIds.size === 0) {
                io.to(userPresence.momentId).emit('moment:ended')
            }
        }

        presence.userDisconnected(deviceId)
        broadcastPresence()
    })
})

const PORT = process.env.PORT || 3001

httpServer.listen(PORT, () => {
    console.log(`🌐 Server running on http://localhost:${PORT}`)
    console.log(`   - Health check: http://localhost:${PORT}/health`)
})
