# Mini Job Search: Frontend

React (Vite) UI for the Mini Job Search API.

## Run locally
```bash
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev               # http://localhost:5173
```
The backend must be running on the URL in `VITE_API_URL` (default http://localhost:8000),
and its CORS list must include http://localhost:5173.

## Deploy (Vercel)
Root Directory: `frontend`. Build: `npm run build`. Output: `dist`.
Environment variable: `VITE_API_URL` = your Render backend URL (no trailing slash).
Never put secrets in VITE_ variables: they are public.
