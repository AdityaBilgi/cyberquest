# CyberQuest

Interactive multi-game cyber-safety training hub built with React, TypeScript, Tailwind CSS, Express, and Node SQLite.

## Project Structure

- `frontend/` - React + Vite + Tailwind web application (`src/`, `index.html`, `vite.config.ts`, `package.json`, `tsconfig*.json`)
- `backend/` - Express + SQLite API server (`src/`, `data/cyberquest.db`, `.env.example`, `package.json`, `tsconfig.json`)
- `shared/` - Shared TypeScript types and progression logic used by both frontend and backend
- `tests/` - Vitest unit/integration suite and Playwright E2E runner

## Running Frontend and Backend

### Run Both Together (from repository root)

```bash
npm install
npm run dev
```

### Run Backend Independently

```bash
cd backend
npm run dev
```

- API server: `http://localhost:3001` (configure optional secrets in `backend/.env` based on `backend/.env.example`)

### Run Frontend Independently

```bash
cd frontend
npm run dev
```

- Frontend dev server: `http://localhost:5173` (proxies `/api` requests to `http://localhost:3001`)

### Production Build & Start

```bash
cd frontend
npm run build

cd ../backend
$env:NODE_ENV="production"; npm start
```

### Verification

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```
