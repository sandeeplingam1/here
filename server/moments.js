import { randomUUID } from 'crypto'
import Sentiment from 'sentiment'
import { recordMomentStart, recordMomentEnd, recordEncounter, updateEncounter } from './database.js'

const sentiment = new Sentiment()

const moments = new Map()
const MOMENT_DURATION = 15 * 60 * 1000 // 15 minutes

export function createMoment() {
    const id = randomUUID()
    const now = Date.now()

    const moment = {
        id,
        users: new Set(),
        messages: [],
        createdAt: now,
        endsAt: now + MOMENT_DURATION,
        lastMessageAt: null, // Track silence
        timer: null,
        encounterTimers: new Map(),
        emotionalState: {
            score: 0, // Moving average (-5 to +5)
            mood: 'neutral' // neutral, warm, calm, cool
        }
    }

    // Record moment start
    recordMomentStart(id)

    // Auto-end moment after duration
    moment.timer = setTimeout(() => {
        endMoment(id)
    }, MOMENT_DURATION)

    moments.set(id, moment)
    return moment
}

export function joinMoment(momentId, deviceId) {
    const moment = moments.get(momentId)
    if (!moment) return null

    moment.users.add(deviceId)

    // Record encounters with all other users in the moment
    for (const otherId of moment.users) {
        if (otherId !== deviceId) {
            recordEncounter(deviceId, otherId, momentId)

            // Start tracking duration
            const key = [deviceId, otherId].sort().join(':')
            const startTime = Date.now()
            moment.encounterTimers.set(key, { startTime, deviceId, otherId })
        }
    }

    return moment
}

export function leaveMoment(momentId, deviceId) {
    const moment = moments.get(momentId)
    if (!moment) return

    // Update encounter durations
    for (const otherId of moment.users) {
        if (otherId !== deviceId) {
            const key = [deviceId, otherId].sort().join(':')
            const timer = moment.encounterTimers.get(key)

            if (timer) {
                const duration = Math.floor((Date.now() - timer.startTime) / 1000)
                updateEncounter(deviceId, otherId, momentId, duration)
                moment.encounterTimers.delete(key)
            }
        }
    }

    moment.users.delete(deviceId)

    // If no users left, end the moment early
    if (moment.users.size === 0) {
        endMoment(momentId)
    }
}

export function endMoment(momentId) {
    const moment = moments.get(momentId)
    if (!moment) return

    // Update all remaining encounter durations
    for (const [key, timer] of moment.encounterTimers) {
        const duration = Math.floor((Date.now() - timer.startTime) / 1000)
        updateEncounter(timer.deviceId, timer.otherId, momentId, duration)
    }

    // Clear timer
    if (moment.timer) {
        clearTimeout(moment.timer)
    }

    // Record moment end
    recordMomentEnd(momentId)

    // Delete all messages (ephemerality)
    moment.messages = []

    moments.delete(momentId)

    return moment.users
}

export function addMessage(momentId, deviceId, messageData) {
    const moment = moments.get(momentId)
    if (!moment) return null

    const message = {
        id: randomUUID(),
        deviceId,
        createdAt: Date.now(),
        ...(typeof messageData === 'string' ? { text: messageData, type: 'text' } : messageData)
    }

    moment.messages.push(message)
    moment.lastMessageAt = Date.now() // Update silence tracker

    // Calculate sentiment if text message
    if (message.text) {
        const result = sentiment.analyze(message.text)
        // Update moving average (heavy weight on new message)
        const currentScore = moment.emotionalState.score
        const newScore = (currentScore * 0.7) + (result.score * 0.3)

        moment.emotionalState.score = newScore

        // Determine mood based on score
        if (newScore > 1) moment.emotionalState.mood = 'warm'      // Positive
        else if (newScore < -1) moment.emotionalState.mood = 'cool' // Negative/Melancholy
        else if (Math.abs(newScore) <= 1) moment.emotionalState.mood = 'neutral' // Balanced
    }

    // Auto-delete message after 30 seconds (client-side fade)
    // Server keeps for full moment duration for late joiners

    return message
}

export function getMoment(momentId) {
    return moments.get(momentId)
}

export function getAllMoments() {
    return Array.from(moments.values())
}

export function getOrCreateActiveMoment() {
    const MOMENT_CAPACITY = 6 // Maximum people per moment

    // Get all active moments
    const activeMoments = getAllMoments()

    // Find a moment that's not full
    for (const moment of activeMoments) {
        if (moment.users.size < MOMENT_CAPACITY) {
            return moment
        }
    }

    // All moments are full, create a new one
    return createMoment()
}

export function getSilenceDuration(momentId) {
    const moment = moments.get(momentId)
    if (!moment) return 0

    // If no messages yet, silence duration is time since moment started
    if (!moment.lastMessageAt) {
        return Math.floor((Date.now() - moment.createdAt) / 1000)
    }

    // Otherwise, time since last message
    return Math.floor((Date.now() - moment.lastMessageAt) / 1000)
}
