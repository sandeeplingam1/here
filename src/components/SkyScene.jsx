import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useConstellation } from '../hooks/useConstellation'; // We will use this in the parent or here

// Individual Star Component
const Star = ({ position, size, color, label, brightness }) => {
    const mesh = useRef();

    useFrame((state) => {
        if (mesh.current) {
            // Twinkle effect
            const time = state.clock.getElapsedTime();
            const scale = size + Math.sin(time * 2 + position[0]) * 0.1 * size;
            mesh.current.scale.setScalar(scale);
            mesh.current.rotation.z += 0.01;
        }
    });

    return (
        <Float speed={2} rotationIntensity={1} floatIntensity={1}>
            <group position={position}>
                <mesh ref={mesh}>
                    <sphereGeometry args={[1, 16, 16]} />
                    <meshStandardMaterial
                        color={color}
                        emissive={color}
                        emissiveIntensity={brightness * 2}
                        toneMapped={false}
                    />
                </mesh>
                {/* Only show label if "close" or large */}
                {size > 0.5 && (
                    <Text
                        position={[0, -1.5, 0]}
                        fontSize={0.5}
                        color="white"
                        anchorX="center"
                        anchorY="middle"
                        fillOpacity={0.7}
                    >
                        {label}
                    </Text>
                )}
            </group>
        </Float>
    );
};

const SkyScene = ({ constellationData, onClose }) => {
    // Convert dictionary to array for rendering
    const startList = useMemo(() => {
        return Object.values(constellationData).map((star, i) => {
            // Map interactions to size/brightness/position
            // More interactions = Larger, Brighter, Closer to Center (0,0,0)

            const count = star.interactions || 1;
            const size = Math.min(Math.max(0.2, count * 0.1), 2.0); // Cap size
            const brightness = Math.min(Math.max(0.5, count * 0.2), 3.0);

            // Random position but weighted by familiarity?
            // Let's just do random distribution for now, maybe clustered?
            // Or: Pure random sphere distribution
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos((Math.random() * 2) - 1);
            const radius = 10 + Math.random() * 20; // Distance from center

            const x = radius * Math.sin(phi) * Math.cos(theta);
            const y = radius * Math.sin(phi) * Math.sin(theta);
            const z = radius * Math.cos(phi);

            return {
                ...star,
                position: [x, y, z],
                size,
                brightness,
                label: `Soul #${star.id.slice(0, 4)}` // Anonymized label
            };
        });
    }, [constellationData]);

    return (
        <div style={{ width: '100%', height: '100vh', background: '#050510', position: 'relative' }}>
            <button
                onClick={onClose}
                style={{
                    position: 'absolute',
                    top: '20px',
                    left: '20px',
                    zIndex: 10,
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    backdropFilter: 'blur(10px)'
                }}
            >
                ← Back to Earth
            </button>
            <div style={{
                position: 'absolute',
                bottom: '30px',
                width: '100%',
                textAlign: 'center',
                color: 'rgba(255,255,255,0.5)',
                fontStyle: 'italic',
                zIndex: 10,
                pointerEvents: 'none'
            }}>
                you have connected with {startList.length} stars
            </div>

            <Canvas camera={{ position: [0, 0, 20], fov: 60 }}>
                <ambientLight intensity={0.2} />
                <pointLight position={[10, 10, 10]} intensity={1} />
                <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                {startList.map((star) => (
                    <Star key={star.id} {...star} />
                ))}
            </Canvas>
        </div>
    );
};

export default SkyScene;
