import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import * as presence from './presence.js'
import * as moments from './moments.js'
import socketEchoes from './echoes.js'

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true
    }
})

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false // Allow WebSocket connections
}))

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests, please try again later'
})

app.use(limiter)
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

    // Handle echoes
    socketEchoes(io, socket)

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
    socket.on('message:send', ({ momentId, text, audioData, duration, type }) => {
        const message = moments.addMessage(momentId, deviceId, {
            text,
            audioData,
            duration,
            type: type || 'text'
        })

        if (message) {
            // Broadcast message to everyone in the moment
            io.to(momentId).emit('message:new', message)

            // Reset silence indicator
            io.to(momentId).emit('moment:silence', { duration: 0 })

            // Broadcast new atmosphere/mood
            const moment = moments.getMoment(momentId)
            io.to(momentId).emit('moment:atmosphere', moment.emotionalState)
        }
    })

    // User sends a reaction
    socket.on('reaction:send', ({ momentId, messageId, emoji }) => {
        io.to(momentId).emit('reaction:new', {
            messageId,
            emoji,
            deviceId
        })
    })

    // User sends a heartbeat
    socket.on('moment:heartbeat', ({ momentId, targetDeviceId }) => {
        // Broadcast heartbeat to the moment
        io.to(momentId).emit('moment:heartbeat', {
            fromDeviceId: deviceId,
            targetDeviceId
        })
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

// Broadcast silence duration every 30 seconds for all active moments
setInterval(() => {
    const activeMoments = moments.getAllMoments()

    for (const moment of activeMoments) {
        const silenceDuration = moments.getSilenceDuration(moment.id)

        // Only broadcast if silence is 2+ minutes (120 seconds)
        if (silenceDuration >= 120) {
            io.to(moment.id).emit('moment:silence', { duration: silenceDuration })
        }
    }
}, 30000) // Every 30 seconds

httpServer.listen(PORT, () => {
    console.log(`🌐 Server running on http://localhost:${PORT}`)
    console.log(`   - Health check: http://localhost:${PORT}/health`)
})
