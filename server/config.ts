import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const require = createRequire(import.meta.url);
    return require('../firebase-applet-config.json') as FirebaseAppletConfig;
  } catch {
    const moduleDir = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [
      path.resolve(moduleDir, '..', 'firebase-applet-config.json'),
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return JSON.parse(
          fs.readFileSync(candidate, 'utf8'),
        ) as FirebaseAppletConfig;
      }
    }
    throw new Error('Unable to locate firebase-applet-config.json');
  }
}

export const FIREBASE_CONFIG = loadFirebaseAppletConfig();

export const OWNER_ADMIN_EMAIL = (
  process.env.OWNER_ADMIN_EMAIL || 'aliofficialtech1@gmail.com'
)
  .trim()
  .toLowerCase();

export const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'bite-lab-uploads')
  : path.resolve(process.cwd(), 'uploads');
