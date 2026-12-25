# Frontend (user screens)

Setup (needs Node.js 18 or newer):

    npm install
    npm run dev          # opens http://localhost:5173

Backend address: create a file named .env.local in this folder with

    VITE_API_URL=http://127.0.0.1:8000

Start the backend first (uvicorn app.main:app --reload), then the frontend.

Build for Cloudflare Pages: npm run build (output in dist/).
In Cloudflare set VITE_API_URL to your Render backend URL.
