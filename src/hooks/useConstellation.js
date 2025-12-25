import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'here_constellations_v1';

export const useConstellation = (currentPresences) => {
    const [stars, setStars] = useState({});

    // Load from storage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                setStars(JSON.parse(stored));
            }
        } catch (e) {
            console.error("Failed to load constellations", e);
        }
    }, []);

    // Update stars based on current presences
    useEffect(() => {
        if (!currentPresences || currentPresences.length === 0) return;

        setStars(prevStars => {
            const nextStars = { ...prevStars };
            let hasChanges = false;
            const now = Date.now();

            currentPresences.forEach(p => {
                // Don't track yourself
                if (p.isSelf) return;

                const id = p.deviceId;
                if (!nextStars[id]) {
                    // New Star is born
                    nextStars[id] = {
                        id,
                        firstSeen: now,
                        lastSeen: now,
                        interactions: 1, // Time spent metric (could be ticks)
                        color: stringToColor(id) // Consistent color based on ID
                    };
                    hasChanges = true;
                } else {
                    // Existing star gets brighter/closer
                    // We only update if it's been a while to avoid thrashing, 
                    // or we rely on the parent component to tick this occasionally.
                    // For now, let's assume this hook runs when presences change significantly
                    // or we use a separate "tick" for duration.

                    // Actually, let's update 'lastSeen' and increment 'interactions' slightly
                    // We need to be careful not to explode the write count.
                    if (now - nextStars[id].lastSeen > 10000) { // Update every 10s max per person
                        nextStars[id] = {
                            ...nextStars[id],
                            lastSeen: now,
                            interactions: nextStars[id].interactions + 1
                        };
                        hasChanges = true;
                    }
                }
            });

            if (hasChanges) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStars));
                return nextStars;
            }
            return prevStars;
        });
    }, [currentPresences]);

    return stars;
};

// Helper: Generate consistent pastel color from string
function stringToColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = hash % 360;
    return `hsl(${h}, 70%, 75%)`;
}
