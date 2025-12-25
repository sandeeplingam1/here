import { useState, useEffect, useRef, useCallback } from 'react';

const useHeartRateMonitor = (onBeat) => {
    const [isScanning, setIsScanning] = useState(false);
    const [bpm, setBpm] = useState(0);
    const [signalStrength, setSignalStrength] = useState(0); // 0-1 confidence
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const animationRef = useRef(null);
    const historyRef = useRef([]);
    const lastBeatTimeRef = useRef(0);

    const startScanning = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment', width: 320, height: 240 }
            });
            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
                setIsScanning(true);
                processFrame();
            }
        } catch (err) {
            console.error("Camera access denied:", err);
            setIsScanning(false);
        }
    };

    const stopScanning = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
        setIsScanning(false);
        setBpm(0);
        setSignalStrength(0);
        historyRef.current = [];
    };

    const processFrame = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const ctx = canvasRef.current.getContext('2d');
        const width = canvasRef.current.width;
        const height = canvasRef.current.height;

        ctx.drawImage(videoRef.current, 0, 0, width, height);

        // Analyze center 50x50 pixel area for blood flow changes
        const frameData = ctx.getImageData(width / 2 - 25, height / 2 - 25, 50, 50).data;
        let totalRed = 0;
        let count = 0;

        // Sum red channel values
        for (let i = 0; i < frameData.length; i += 4) {
            totalRed += frameData[i];
            count++;
        }

        const avgRed = totalRed / count;

        // Signal Processing
        const now = Date.now();
        const history = historyRef.current;
        history.push({ val: avgRed, time: now });

        // Keep last 2 seconds
        if (history.length > 60) history.shift();

        // Detect Beat: Simple Peak Detection
        // Need enough history to see contrast
        if (history.length > 20) {
            // Check if current value is a local maximum
            // We use a small window to smooth noise
            const recent = history.slice(-5);
            const currentVal = recent[recent.length - 1].val;
            const prevVal = recent[recent.length - 2].val;

            // Check for significant brightness dip or rise (blood pulse darkens or red-ens)
            // Actually, more blood = darker image usually? Or redder?
            // Let's look for local maxima in REDness.

            // Calculate dynamic threshold
            const values = history.map(h => h.val);
            const min = Math.min(...values);
            const max = Math.max(...values);
            const range = max - min;

            setSignalStrength(Math.min(range / 50, 1)); // Rough confidence metric

            if (range > 10 && prevVal > values[values.length - 3] && currentVal < prevVal) {
                // Potential peak at prevVal
                const timeSinceLastBeat = now - lastBeatTimeRef.current;

                // Debounce (min 400ms = 150 BPM, max 1500ms = 40 BPM)
                if (timeSinceLastBeat > 400 && timeSinceLastBeat < 1500) {
                    lastBeatTimeRef.current = now;
                    const instantBpm = 60000 / timeSinceLastBeat;
                    setBpm(Math.round(instantBpm));

                    if (onBeat) onBeat();
                } else if (timeSinceLastBeat > 1500) {
                    // Reset if too long (first beat)
                    lastBeatTimeRef.current = now;
                }
            }
        }

        animationRef.current = requestAnimationFrame(processFrame);
    };

    return {
        isScanning,
        bpm,
        signalStrength,
        startScanning,
        stopScanning,
        videoRef,
        canvasRef
    };
};

export default useHeartRateMonitor;
