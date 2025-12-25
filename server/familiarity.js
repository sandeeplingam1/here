import { getEncounterStats } from './database.js'

// Familiarity levels based on encounter history
const FAMILIARITY_THRESHOLDS = {
    new: { encounters: 0, duration: 0 },
    seen: { encounters: 2, duration: 60 }, // 2+ encounters or 1+ min together
    familiar: { encounters: 5, duration: 300 }, // 5+ encounters or 5+ mins
    close: { encounters: 10, duration: 900 } // 10+ encounters or 15+ mins
}

export function calculateFamiliarity(deviceA, deviceB) {
    if (deviceA === deviceB) {
        return 'new'
    }

    const stats = getEncounterStats(deviceA, deviceB)
    const encounters = stats.count || 0
    const totalDuration = stats.total_duration || 0

    // Check thresholds in reverse order (close -> familiar -> seen -> new)
    if (encounters >= FAMILIARITY_THRESHOLDS.close.encounters ||
        totalDuration >= FAMILIARITY_THRESHOLDS.close.duration) {
        return 'close'
    }

    if (encounters >= FAMILIARITY_THRESHOLDS.familiar.encounters ||
        totalDuration >= FAMILIARITY_THRESHOLDS.familiar.duration) {
        return 'familiar'
    }

    if (encounters >= FAMILIARITY_THRESHOLDS.seen.encounters ||
        totalDuration >= FAMILIARITY_THRESHOLDS.seen.duration) {
        return 'seen'
    }

    return 'new'
}

export function getFamiliarityForAll(deviceId, otherDevices) {
    return otherDevices.map(otherId => ({
        deviceId: otherId,
        familiarityLevel: calculateFamiliarity(deviceId, otherId)
    }))
}
