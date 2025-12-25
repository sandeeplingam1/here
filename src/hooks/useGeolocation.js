import { useState, useEffect } from 'react';

export const useGeolocation = () => {
    const [location, setLocation] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser");
            return;
        }

        const handleSuccess = (position) => {
            setLocation({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                heading: position.coords.heading || 0, // 0-360, might be null on desktop
                speed: position.coords.speed
            });
            setError(null);
        };

        const handleError = (error) => {
            setError(error.message);
        };

        const options = {
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 5000
        };

        const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, options);

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    return { location, error };
};
