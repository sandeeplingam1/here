# Here

> *A social space without identity performance.*

An ephemeral app where people exist only while they interact. No profiles, no followers, no posts—just brief human connection.

---

## Philosophy

Instead of asking **"Who are you?"**, Here asks:

**"Are you here right now?"**

- **Presence over identity** - You don't show who you are, you just show up
- **Time over content** - No archives, no history, no permanent records  
- **Familiarity without identity** - Recognition by feeling, not by facts
- **Silence is valid** - Nothing is required

---

## What You Do

1. Open the app
2. See that other people are here right now
3. Enter a temporary moment (lasts 15 minutes)
4. Talk, sit quietly, or exchange a few words
5. The moment ends
6. Everything disappears
7. You leave feeling slightly less alone

That's it.

---

## Features

- 🟢 **Real-time presence** - See who else is here (as neutral dots, not profiles)
- ⏱️ **Ephemeral moments** - Temporary spaces that auto-expire after 15 minutes
- 💬 **Fading messages** - Chat that disappears after 30 seconds  
- 🔄 **Familiarity signals** - Soft labels when you've crossed paths before ("seen before", "familiar presence")
- 🔒 **Anonymous by design** - No accounts, no login, just a device ID

---

## What This Is NOT

- ❌ A chat app
- ❌ A social network
- ❌ A place to build followers
- ❌ A platform for content
- ❌ Trying to be addictive

**This is a place.** A digital room you can step into when you don't know what you need.

---

## Tech Stack

- **Frontend**: React + Vite + Socket.io client
- **Backend**: Node.js + Express + Socket.io
- **Database**: SQLite (minimal familiarity tracking only)
- **Auth**: Anonymous device tokens (localStorage)

---

## Setup

### Prerequisites
- Node.js 18+

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/here.git
cd here

# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### Running Locally

**Terminal 1 - Start backend:**
```bash
cd server
npm start
```
Server runs on http://localhost:3001

**Terminal 2 - Start frontend:**
```bash
npm run dev
```
App opens on http://localhost:5173

**To test:** Open multiple browser windows to experience presence detection and ephemeral moments.

---

## How It Works

### Presence
When you open the app, you get an anonymous device ID (stored locally). The server tracks who's connected and broadcasts real-time presence updates.

### Moments
A "moment" is a temporary interaction space:
- Lasts **15 minutes maximum**
- Auto-ends when time expires or everyone leaves
- **All messages deleted** when it ends

### Familiarity
The system tracks when you've been in moments together:
- `new` - First time
- `seen before` - 2+ encounters or 1+ minute together  
- `familiar presence` - 5+ encounters or 5+ minutes together
- `often here together` - 10+ encounters or 15+ minutes together

Data is aggregated only (no message content), auto-pruned after 30 days, and never shows exact numbers.

### Privacy
- No user accounts or personal information
- Messages deleted immediately when moments end
- Only aggregated encounter metrics kept
- All data older than 30 days automatically deleted

---

## Design Principles

**The app should feel:**
- ✅ Calm, minimal, low-pressure
- ✅ Like a place, not a feed
- ✅ Non-competitive and non-judgmental

**The app should NOT feel:**
- ❌ Performative or content-driven
- ❌ Addictive in a compulsive way
- ❌ Like it rewards visibility or growth

---

## Emotional Refinements

The UI was carefully designed to be **presence-first, not chat-first**:

- **Soft time phrases** instead of digital countdown ("time is gentle here")
- **"holding space"** instead of "waiting for others"
- **"presence is enough"** placeholder to validate silence
- **Conditional send button** that only appears when typing (reduced opacity)

These small details shift the message from *"You should talk"* to *"You are here. Nothing is required."*

---

## File Structure

```
Here/
├── src/
│   ├── App.jsx                  # Main app + WebSocket
│   ├── index.css                # Design system
│   └── components/
│       ├── LandingScreen.jsx    # Minimal entry
│       ├── MomentView.jsx       # Interaction space
│       ├── PresenceIndicator.jsx # Neutral dots
│       └── FamiliarityTag.jsx   # Recognition signals
└── server/
    ├── index.js                 # Express + Socket.io
    ├── presence.js              # Real-time tracking
    ├── moments.js               # Ephemeral lifecycle
    ├── familiarity.js           # Recognition algorithm
    └── database.js              # SQLite minimal storage
```

---

## What Makes This Different

| Traditional Social | Here |
|-------------------|------|
| "Who are you?" | "Are you here now?" |
| Build a profile | Just show up |
| Grow followers | Spend time together |
| Create content | Be present |
| Archive everything | Forget everything |
| Stand out | Blend in |

**No one can "win" here. That's the point.**

---

## License

MIT

---

*"This feels… nice."*
