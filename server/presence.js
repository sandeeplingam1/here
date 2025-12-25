import { calculateFamiliarity } from './familiarity.js'

const connectedUsers = new Map() // deviceId -> { socketId, deviceId, momentId, connectedAt }

export function userConnected(socketId, deviceId) {
    connectedUsers.set(deviceId, {
        socketId,
        deviceId,
        momentId: null,
        connectedAt: Date.now()
    })
}

export function userDisconnected(deviceId) {
    connectedUsers.delete(deviceId)
}

export function setUserMoment(deviceId, momentId) {
    const user = connectedUsers.get(deviceId)
    if (user) {
        user.momentId = momentId
    }
}

export function getUserPresence(deviceId) {
    return connectedUsers.get(deviceId)
}

export function getAllPresences() {
    return Array.from(connectedUsers.values())
}

export function getPresenceCount() {
    return connectedUsers.size
}

export function getPresencesWithFamiliarity(forDeviceId) {
    const presences = getAllPresences()

    return presences
        .filter(p => p.deviceId !== forDeviceId)
        .map(presence => ({
            ...presence,
            familiarityLevel: calculateFamiliarity(forDeviceId, presence.deviceId)
        }))
}

export function getUsersInMoment(momentId) {
    return Array.from(connectedUsers.values())
        .filter(user => user.momentId === momentId)
}
