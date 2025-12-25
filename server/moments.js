import { randomUUID } from 'crypto'
import { recordMomentStart, recordMomentEnd, recordEncounter, updateEncounter } from './database.js'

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
        timer: null,
        encounterTimers: new Map()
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

export function addMessage(momentId, deviceId, text) {
    const moment = moments.get(momentId)
    if (!moment) return null

    const message = {
        id: randomUUID(),
        deviceId,
        text,
        createdAt: Date.now()
    }

    moment.messages.push(message)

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
    // Get the first active moment or create a new one
    const activeMoments = getAllMoments()

    if (activeMoments.length > 0) {
        return activeMoments[0]
    }

    return createMoment()
}
