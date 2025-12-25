import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const db = new Database(join(__dirname, 'presence.db'))

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL')

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS encounters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_a TEXT NOT NULL,
    device_b TEXT NOT NULL,
    moment_id TEXT NOT NULL,
    duration INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    CHECK (device_a < device_b)
  );

  CREATE INDEX IF NOT EXISTS idx_encounters_devices 
    ON encounters(device_a, device_b);
  
  CREATE INDEX IF NOT EXISTS idx_encounters_created 
    ON encounters(created_at);

  CREATE TABLE IF NOT EXISTS moments_history (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    ended_at INTEGER
  );
`)

// Prepared statements
const insertEncounter = db.prepare(`
  INSERT INTO encounters (device_a, device_b, moment_id, created_at)
  VALUES (?, ?, ?, ?)
`)

const updateEncounterDuration = db.prepare(`
  UPDATE encounters 
  SET duration = ?
  WHERE device_a = ? AND device_b = ? AND moment_id = ?
`)

const getEncounters = db.prepare(`
  SELECT COUNT(*) as count, 
         SUM(duration) as total_duration,
         MAX(created_at) as last_seen
  FROM encounters
  WHERE (device_a = ? AND device_b = ?) 
     OR (device_a = ? AND device_b = ?)
`)

const insertMoment = db.prepare(`
  INSERT INTO moments_history (id, created_at)
  VALUES (?, ?)
`)

const updateMomentEnd = db.prepare(`
  UPDATE moments_history
  SET ended_at = ?
  WHERE id = ?
`)

const pruneOldData = db.prepare(`
  DELETE FROM encounters
  WHERE created_at < ?
`)

export function recordEncounter(deviceA, deviceB, momentId) {
    const [smaller, larger] = [deviceA, deviceB].sort()
    const now = Date.now()

    try {
        insertEncounter.run(smaller, larger, momentId, now)
    } catch (err) {
        console.error('Error recording encounter:', err)
    }
}

export function updateEncounter(deviceA, deviceB, momentId, durationSeconds) {
    const [smaller, larger] = [deviceA, deviceB].sort()

    try {
        updateEncounterDuration.run(durationSeconds, smaller, larger, momentId)
    } catch (err) {
        console.error('Error updating encounter:', err)
    }
}

export function getEncounterStats(deviceA, deviceB) {
    const [smaller, larger] = [deviceA, deviceB].sort()

    try {
        const stats = getEncounters.get(smaller, larger, larger, smaller)
        return stats || { count: 0, total_duration: 0, last_seen: null }
    } catch (err) {
        console.error('Error getting encounter stats:', err)
        return { count: 0, total_duration: 0, last_seen: null }
    }
}

export function recordMomentStart(momentId) {
    try {
        insertMoment.run(momentId, Date.now())
    } catch (err) {
        console.error('Error recording moment start:', err)
    }
}

export function recordMomentEnd(momentId) {
    try {
        updateMomentEnd.run(Date.now(), momentId)
    } catch (err) {
        console.error('Error recording moment end:', err)
    }
}

export function pruneOldEncounters(daysOld = 30) {
    const cutoff = Date.now() - (daysOld * 24 * 60 * 60 * 1000)

    try {
        const result = pruneOldData.run(cutoff)
        return result.changes
    } catch (err) {
        console.error('Error pruning old data:', err)
        return 0
    }
}

// Auto-prune on startup
pruneOldEncounters()

export default db
