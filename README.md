# here.
### an ephemeral social space

> "Here, there is no history. No likes. No performance. Just presence."

**Here** is an "Anti-Social Network" designed to foster genuine connection through shared presence rather than curated content. It strips away the metrics, profiles, and permanence of traditional social media to create a digital space that feels like sitting in a room together.

## 🌌 Core Philosophy
*   **Presence over Performance**: No metrics, no feed, no vanity.
*   **Ephemeral Interaction**: Messages fade. Moments end. Nothing is hoarded.
*   **Sensory Connection**: Haptics, generative visuals, and biometrics replace "likes."

## ✨ Features

### The Sensory Web
*   **Liquid Atmosphere**: A generative fluid background that shifts colors based on the collective emotional sentiment of the room (e.g., 'Warm', 'Cool', 'Calm').
*   **Biometric Resonance**: Uses the webcam to detect your real-time heart rate (PPG) and broadcasts your pulse to share a physical connection.
*   **Haptic Heartbeats**: Long-press on a friend to send a vibration pattern.

### The Temporal Cycle
*   **Day Mode**: Active, fluid, visual connection.
*   **Dream State (Night Mode)**: An OLED-black, low-energy mode for bedside connection. Activates automatically after 10 PM. No text, just presence pulses.

### The Memory Palace
*   **Constellations (Look Up)**: A persistent 3D sky where every person you meet becomes a star. Time spent together increases brightness and proximity.
*   **Echoes (Look Down)**: A geo-spatial radar. Leave messages at physical locations (e.g., a park bench) that can only be unlocked by friends who physically visit that spot.

## 🛠 Tech Stack
*   **Frontend**: React, Vite, Three.js (`@react-three/fiber`), Framer Motion.
*   **Backend**: Node.js, Express, Socket.io.
*   **Sensors**: Web Audio API, Vibration API, MediaStream API (Camera/PPG), Geolocation API (`geolib`).

## 🚀 Getting Started

### Prerequisites
*   Node.js (v18+)
*   npm

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/yourusername/here.git
    cd here
    ```

2.  **Install dependencies**
    ```bash
    npm install
    cd server && npm install
    ```

3.  **Start the development suite**
    (Runs both client and server)
    ```bash
    npm run dev
    # Client: http://localhost:5173
    # Server: http://localhost:3000
    ```

## 📱 Progressive Web App (PWA)
This application is PWA-ready. Add it to your home screen for the full immersive experience (removes browser bars, enables full-screen).

## 📄 License
MIT License. Created with ❤️ for the Vibe Coding project.
