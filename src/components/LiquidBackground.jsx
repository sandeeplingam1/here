```javascript
import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { createNoise3D } from '../utils/noise';

const LiquidBackground = forwardRef(({ atmosphere = 'neutral' }, ref) => {
    const canvasRef = useRef(null);
    const noise3D = useRef(createNoise3D());

    useImperativeHandle(ref, () => ({
        capture: async () => {
            const canvas = canvasRef.current;
            if (!canvas) return null;

            // Create offscreen canvas for composition
            const offscreen = document.createElement('canvas');
            offscreen.width = canvas.width;
            offscreen.height = canvas.height;
            const ctx = offscreen.getContext('2d');

            // Draw liquid background
            ctx.drawImage(canvas, 0, 0);

            // Add "Glass" Overlay effect
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(0, 0, offscreen.width, offscreen.height);

            // Add Branding
            ctx.font = '300 120px Outfit, proxima-nova, sans-serif';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('here.', offscreen.width / 2, offscreen.height / 2);

            // Add Metadata (Time and Date)
            const now = new Date();
            const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
            const dateString = now.toLocaleDateString([], { month: 'long', day: 'numeric' }).toLowerCase();

            ctx.font = '300 24px Outfit, sans-serif';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.textAlign = 'center';
            ctx.fillText(`${ timeString } • ${ dateString } `, offscreen.width / 2, offscreen.height / 2 + 80);

            // Add "Shared Moment" tag
            ctx.font = 'italic 300 18px Outfit, sans-serif';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fillText('shared silence', offscreen.width / 2, offscreen.height / 2 + 120);

            return new Promise(resolve => {
                offscreen.toBlob(blob => {
                    resolve(blob);
                }, 'image/png');
            });
        }
    }));

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let animationFrameId;
        let time = 0;

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            // Handle retina displays
            const dpr = window.devicePixelRatio || 1;
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.scale(dpr, dpr);
            canvas.style.width = `${ window.innerWidth } px`;
            canvas.style.height = `${ window.innerHeight } px`;
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        const getColors = (type) => {
            switch (type) {
                case 'warm':
                    return {
                        base: [255, 180, 160],   // Soft peach
                        mid: [255, 120, 100],    // Coral
                        highlight: [255, 220, 200] // Warm light
                    };
                case 'cool':
                    return {
                        base: [100, 120, 160],   // Muted blue
                        mid: [80, 100, 140],     // Deep slate
                        highlight: [180, 200, 220] // Cool mist
                    };
                case 'calm':
                case 'neutral':
                default:
                    return {
                        base: [220, 225, 230],   // Light grey-blue
                        mid: [200, 205, 215],    // Mid grey
                        highlight: [240, 245, 255] // Airy white
                    };
            }
        };

        const render = () => {
            time += 0.002;
            const { base, mid, highlight } = getColors(atmosphere);

            // Clear canvas
            ctx.fillStyle = `rgb(${ base[0]}, ${ base[1]}, ${ base[2]})`;
            ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

            // Create fluid noise field
            const imageData = ctx.getImageData(0, 0, window.innerWidth, window.innerHeight);
            const data = imageData.data;
            const width = window.innerWidth;
            const height = window.innerHeight;

            // Optimization: Render closer to 1/8 resolution and scale up usually, 
            // but for simple gradient blobs we can use large circles instead of pixel manipulation for performance
        };

        // Better Approach: Draw large noise blobs instead of pixel manipulation (too slow for high-res)
        const renderBlobs = () => {
            time += 0.003; // Slower, more organic movement

            const width = window.innerWidth;
            const height = window.innerHeight;

            const { base, mid, highlight } = getColors(atmosphere);

            // Background fill
            ctx.fillStyle = `rgb(${ base[0]}, ${ base[1]}, ${ base[2]})`;
            ctx.fillRect(0, 0, width, height);

            // Draw organic flowing shapes
            // We use 3 layers of noise for depth

            // Layer 1: Mid tones
            ctx.fillStyle = `rgba(${ mid[0]}, ${ mid[1]}, ${ mid[2]}, 0.4)`;
            ctx.filter = 'blur(60px)';
            ctx.beginPath();
            for (let x = 0; x <= width; x += 100) {
                const yNoise = noise3D.current(x * 0.001, time, 0);
                const y = height / 2 + yNoise * 200;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.lineTo(width, height);
            ctx.lineTo(0, height);
            ctx.fill();

            // Layer 2: Highlight tones (floating blobs)
            ctx.fillStyle = `rgba(${ highlight[0]}, ${ highlight[1]}, ${ highlight[2]}, 0.3)`;
            ctx.filter = 'blur(80px)';

            for (let i = 0; i < 3; i++) {
                const blobX = (width * 0.2) + (width * 0.6 * i / 2) + noise3D.current(i, time * 0.5, 10) * 200;
                const blobY = (height * 0.5) + noise3D.current(i + 10, time * 0.5, 20) * 150;
                const size = 300 + noise3D.current(i + 20, time, 30) * 100;

                ctx.beginPath();
                ctx.arc(blobX, blobY, size, 0, Math.PI * 2);
                ctx.fill();
            }

            // Layer 3: Subtle full-screen gradient overlay for atmosphere tint
            const gradient = ctx.createLinearGradient(0, 0, 0, height);
            gradient.addColorStop(0, `rgba(${ highlight[0]}, ${ highlight[1]}, ${ highlight[2]}, 0.1)`);
            gradient.addColorStop(1, `rgba(${ base[0]}, ${ base[1]}, ${ base[2]}, 0.1)`);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);

            animationFrameId = requestAnimationFrame(renderBlobs);
        };

        renderBlobs();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            cancelAnimationFrame(animationFrameId);
        };
    }, [atmosphere]);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                zIndex: -1,
                pointerEvents: 'none',
                transition: 'opacity 1s ease'
            }}
        />
    );
});

LiquidBackground.displayName = 'LiquidBackground';

export default LiquidBackground;
```
