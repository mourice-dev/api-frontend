# Studyflow frontend

React + Vite client for Studyflow. The backend is maintained separately at `mourice-dev/api-backend`.

## Local development

```bash
npm install
copy .env.example .env
npm run dev
```

Set `VITE_API_URL` to the backend API origin plus `/api`, for example `http://localhost:4000/api` locally or `https://<backend-domain>/api` in Vercel. Build with `npm run build`.

## Vercel

Import this repository as its own Vercel project with the project root at the repository root. Vite is detected automatically. Set `VITE_API_URL` for Production and Preview, then deploy.
