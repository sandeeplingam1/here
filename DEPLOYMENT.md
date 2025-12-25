# Deployment Guide for Here

This guide covers deploying Here to production. Choose the option that fits your needs.

---

## Option 1: Quick Deploy (Recommended for Testing)

### Frontend: Vercel or Netlify
### Backend: Render or Railway

This is the easiest path for getting Here online quickly.

### Deploy Frontend to Vercel

1. **Push to GitHub** (see main instructions)

2. **Go to [Vercel](https://vercel.com)**
   - Sign in with GitHub
   - Click "New Project"
   - Import your `here` repository
   - Configure:
     - Framework Preset: Vite
     - Build Command: `npm run build`
     - Output Directory: `dist`
     - Root Directory: `./`

3. **Add Environment Variable**
   - Add `VITE_API_URL` pointing to your backend URL (add after backend is deployed)

4. **Deploy**

### Deploy Backend to Render

1. **Go to [Render](https://render.com)**
   - Sign in with GitHub
   - Click "New +" → "Web Service"
   - Connect your repository
   - Configure:
     - Name: `here-backend`
     - Environment: Node
     - Build Command: `cd server && npm install`
     - Start Command: `cd server && npm start`
     - Root Directory: `./`

2. **Add Environment Variables** (if needed)
   - `PORT` will be set automatically by Render
   - Add `CORS_ORIGIN` with your frontend URL from Vercel

3. **Deploy**

4. **Update Frontend**
   - Go back to Vercel
   - Add environment variable: `VITE_API_URL=https://here-backend.onrender.com`
   - Redeploy

---

## Option 2: Docker Deployment

### Prerequisites
- Docker and Docker Compose installed

### Create docker-compose.yml

```yaml
version: '3.8'

services:
  backend:
    build: 
      context: ./server
      dockerfile: Dockerfile
    ports:
      - "3001:3001"
    environment:
      - PORT=3001
    volumes:
      - ./server/data:/app/data
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:3001
    depends_on:
      - backend
    restart: unless-stopped
```

### Create server/Dockerfile

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

### Create root Dockerfile

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN npm install -g serve
EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
```

### Deploy

```bash
docker-compose up -d
```

---

## Option 3: VPS Deployment (DigitalOcean, AWS, etc.)

### Prerequisites
- VPS with Ubuntu 22.04
- Domain name (optional)

### SSH into your server

```bash
ssh user@your-server-ip
```

### Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Install PM2 (Process Manager)

```bash
sudo npm install -g pm2
```

### Clone and Setup

```bash
git clone https://github.com/yourusername/here.git
cd here

# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### Build Frontend

```bash
npm run build
```

### Serve with PM2

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'here-backend',
      script: './server/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        PORT: 3001,
        NODE_ENV: 'production'
      }
    },
    {
      name: 'here-frontend',
      script: 'npx',
      args: 'serve -s dist -l 5173',
      instances: 1,
      autorestart: true
    }
  ]
};
```

Start services:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### Setup Nginx (Optional, for domain and SSL)

```bash
sudo apt install nginx certbot python3-certbot-nginx
```

Create `/etc/nginx/sites-available/here`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/here /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Get SSL certificate:

```bash
sudo certbot --nginx -d your-domain.com
```

---

## Environment Variables

### Backend

Create `server/.env` (don't commit this):

```env
PORT=3001
CORS_ORIGIN=https://your-frontend-domain.com
NODE_ENV=production
```

### Frontend

Update socket connection in `src/App.jsx`:

```javascript
const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3001', {
  auth: { deviceId }
})
```

---

## Post-Deployment Checklist

- [ ] Test presence detection with multiple devices
- [ ] Verify moments expire after 15 minutes
- [ ] Check messages fade correctly
- [ ] Test familiarity tracking across sessions
- [ ] Verify database is not publicly accessible
- [ ] Check CORS is configured correctly
- [ ] Test on mobile devices
- [ ] Verify SSL certificate (if using domain)
- [ ] Monitor database size (should auto-prune)

---

## Monitoring

### Simple Health Check

Add to `server/index.js` (already included):

```javascript
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    users: presence.getPresenceCount(),
    moments: moments.getAllMoments().length
  })
})
```

Access at: `https://your-backend.com/health`

---

## Scaling Considerations

Here is designed to be **small and intentional**. If you find yourself needing to scale:

**Ask yourself:** *Is this serving the philosophy, or undermining it?*

If you truly need to scale:
- Use Redis for presence tracking (instead of in-memory)
- Add load balancer with sticky sessions
- Use PostgreSQL instead of SQLite
- Deploy multiple backend instances

But remember: **growth is not the goal.**

---

## Cost Estimates

### Free Tier Options
- **Vercel** (Frontend): Free for personal projects
- **Render** (Backend): Free tier available (sleeps after inactivity)
- **Railway** (Backend): $5/month minimum

### Paid but Cheap
- **DigitalOcean Droplet**: $6/month (1GB RAM)
- **Hetzner VPS**: €4.5/month
- **Fly.io**: ~$5-10/month depending on usage

**Recommended starting point:** Vercel (free) + Render (free tier) = $0/month

---

## Backup and Maintenance

### Database Backups

Since the database is meant to be ephemeral and auto-prunes, backups are optional. If you want them:

```bash
# Backup
cp server/presence.db server/backups/presence-$(date +%Y%m%d).db

# Restore
cp server/backups/presence-20250101.db server/presence.db
```

### Updates

```bash
git pull
npm install
cd server && npm install && cd ..
npm run build
pm2 restart all
```

---

Remember: Here is not about infrastructure complexity. Keep it simple. Keep it aligned with the philosophy.
