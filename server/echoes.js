const { getDistance } = require('geolib');

// In-memory storage for Echoes
// Structure: { id, lat, lng, text, type, timestamp, deviceId }
let echoes = [];

// Cleanup old echoes every hour (24h TTL)
setInterval(() => {
    const now = Date.now();
    echoes = echoes.filter(e => now - e.timestamp < 24 * 60 * 60 * 1000);
}, 60 * 60 * 1000);

module.exports = (io, socket) => {
    const { deviceId } = socket;

    // Handle dropping a new echo
    socket.on('echo:drop', (data) => {
        // Validation (simple)
        if (!data.lat || !data.lng || !data.text) return;

        const newEcho = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            lat: data.lat,
            lng: data.lng,
            text: data.text.substring(0, 140), // Tweet length limit
            type: data.type || 'text', // 'text' or 'voice' (future)
            timestamp: Date.now(),
            deviceId
        };

        echoes.push(newEcho);

        // Acknowledge drop
        socket.emit('echo:dropped', newEcho);

        // Notify nearby users? 
        // For simplicity, we just rely on clients polling/scanning via echo:scan
        // But we could broadcast to all and let client filter, 
        // or doing complex room logic. Broadcasting all is fine for small scale.
        // Let's broadcast "new echo available" so clients verify distance
        socket.broadcast.emit('echo:ping', { lat: newEcho.lat, lng: newEcho.lng });
    });

    // Handle scanning for nearby echoes
    socket.on('echo:scan', (coords) => {
        if (!coords || !coords.lat || !coords.lng) return;

        // Return echoes within 5km for Radar visibility
        // Content is "locked" on client side if > 20m, 
        // or we filter here.
        // Let's send basic info (location) for all nearby, 
        // and full content only if VERY close.

        const nearby = echoes.filter(e => {
            const dist = getDistance(
                { latitude: coords.lat, longitude: coords.lng },
                { latitude: e.lat, longitude: e.lng }
            );
            return dist < 5000; // 5km radius
        }).map(e => {
            const dist = getDistance(
                { latitude: coords.lat, longitude: coords.lng },
                { latitude: e.lat, longitude: e.lng }
            );

            // If < 50m, send content. Else, just location.
            if (dist < 50) {
                return { ...e, distance: dist, locked: false };
            } else {
                return {
                    id: e.id,
                    lat: e.lat,
                    lng: e.lng,
                    timestamp: e.timestamp,
                    distance: dist,
                    locked: true
                };
            }
        });

        socket.emit('echo:result', nearby);
    });
};
