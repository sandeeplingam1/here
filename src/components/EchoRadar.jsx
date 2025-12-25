import { useRef, useEffect, useState } from 'react';
import { useGeolocation } from '../hooks/useGeolocation';
import './EchoRadar.css';

const EchoRadar = ({ socket, onClose }) => {
    const canvasRef = useRef(null);
    const { location, error } = useGeolocation();
    const [echoes, setEchoes] = useState([]);
    const [dropText, setDropText] = useState('');
    const [isDropping, setIsDropping] = useState(false);

    // Polling / Real-time updates
    useEffect(() => {
        if (!socket || !location) return;

        const scan = () => {
            socket.emit('echo:scan', { lat: location.lat, lng: location.lng });
        };

        // Initial scan
        scan();

        // Listen for results
        socket.on('echo:result', (data) => {
            setEchoes(data);
        });

        // Listen for new pings
        socket.on('echo:ping', () => {
            // Re-scan if someone drops something nearby
            scan();
        });

        // Poll every 10s while radar is open
        const interval = setInterval(scan, 10000);

        return () => {
            socket.off('echo:result');
            socket.off('echo:ping');
            clearInterval(interval);
        };
    }, [socket, location]);

    // Canvas Drawing (The Radar)
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let animationFrameId;

        const render = () => {
            const width = canvas.width;
            const height = canvas.height;
            const centerX = width / 2;
            const centerY = height / 2;
            const maxRange = 500; // 500 meters displayed on radar

            // Clear
            ctx.clearRect(0, 0, width, height);

            // Draw Radar Rings (Distance markers)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 1;

            [50, 100, 250, 500].forEach(r => {
                const radius = (r / maxRange) * (Math.min(width, height) / 2);
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.stroke();
            });

            // Draw Scanning Sweep line
            const time = Date.now() / 2000;
            const sweepAngle = time % (Math.PI * 2);

            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, Math.min(width, height) / 2, sweepAngle, sweepAngle + 0.1);
            ctx.fillStyle = 'rgba(0, 255, 100, 0.1)';
            ctx.fill();

            // Draw User (Center)
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
            ctx.fill();

            // Draw Echoes
            echoes.forEach(echo => {
                // Calculate position relative to user heading/location
                // For simplicity, we just map distance/bearing to X/Y
                // We'll ignore heading for now and just point North=Up if heading unavailable
                // Or just do abstract relative

                // We assume we don't have true bearing difference without calculating it
                // let's purely visualize distance for now, and random angle if we don't do full math
                // Actually, let's just do random angle based on hash if we don't want to calculate bearing
                // Real implementation would calculate bearing between user and echo

                // Let's assume North Up map for simplicity

                // Note: echo.distance is in meters
                const pixelDist = (echo.distance / maxRange) * (Math.min(width, height) / 2);

                // We need bearing but we didn't calculate it in backend.
                // Assuming we can't do full navigation UI here easily without more geolib on frontend
                // Let's just put it at a random stable angle for visualization "vibes"
                // Hash id to get angle
                const angle = (echo.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360) * (Math.PI / 180);

                const x = centerX + Math.cos(angle) * pixelDist;
                const y = centerY + Math.sin(angle) * pixelDist;

                ctx.beginPath();
                ctx.arc(x, y, echo.locked ? 3 : 6, 0, Math.PI * 2);
                ctx.fillStyle = echo.locked ? 'rgba(255, 255, 255, 0.5)' : '#00ffaa';
                ctx.fill();

                // Glow if unlocked
                if (!echo.locked) {
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = '#00ffaa';
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                }
            });

            animationFrameId = requestAnimationFrame(render);
        };

        render();
        return () => cancelAnimationFrame(animationFrameId);
    }, [echoes]);

    const handleDrop = (e) => {
        e.preventDefault();
        if (!dropText.trim() || !location) return;

        socket.emit('echo:drop', {
            lat: location.lat,
            lng: location.lng,
            text: dropText
        });

        setDropText('');
        setIsDropping(false);
    };

    return (
        <div className="echo-radar-container fade-in">
            <button className="close-radar" onClick={onClose}>
                ↑ Back to Surface
            </button>

            <div className="radar-header">
                <h2>echoes</h2>
                <p>location-based memory</p>
                {location ? (
                    <span className="gps-status good">gps active</span>
                ) : (
                    <span className="gps-status bad">searching...</span>
                )}
            </div>

            <div className="radar-view">
                <canvas ref={canvasRef} width="340" height="340" />
            </div>

            <div className="echo-list">
                {echoes.filter(e => !e.locked).length === 0 && (
                    <p className="empty-state">no unlocked echoes nearby.</p>
                )}
                {echoes.filter(e => !e.locked).map(echo => (
                    <div key={echo.id} className="echo-card unlocked">
                        <p>"{echo.text}"</p>
                        <span className="echo-meta">unlocked • {Math.round(echo.distance)}m away</span>
                    </div>
                ))}
            </div>

            <div className="radar-actions">
                {isDropping ? (
                    <form onSubmit={handleDrop} className="drop-form">
                        <input
                            autoFocus
                            placeholder="leave a memory here..."
                            value={dropText}
                            onChange={e => setDropText(e.target.value)}
                            maxLength={140}
                        />
                        <button type="submit" disabled={!location}>drop</button>
                        <button type="button" onClick={() => setIsDropping(false)}>cancel</button>
                    </form>
                ) : (
                    <button className="drop-button" onClick={() => setIsDropping(true)}>
                        leave an echo
                    </button>
                )}
            </div>
        </div>
    );
};

export default EchoRadar;
