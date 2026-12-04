import { createDatabase } from '../backend/src/db.ts';
import { createApp } from '../backend/src/app.ts';

let cachedApp: ReturnType<typeof createApp> | null = null;

function getApp() {
  if (!cachedApp) {
    const db = createDatabase();
    cachedApp = createApp(db, { serveStatic: false });
  }
  return cachedApp;
}

export default function handler(
  req: Parameters<ReturnType<typeof createApp>>[0],
  res: Parameters<ReturnType<typeof createApp>>[1],
) {
  return getApp()(req, res);
}
