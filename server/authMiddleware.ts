import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FIREBASE_CONFIG, OWNER_ADMIN_EMAIL } from './config.ts';
import { getDocument } from './firestoreRest.ts';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: FIREBASE_CONFIG.projectId });

const adminAuth = getAuth(adminApp);

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
  bearerToken: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  isAdmin?: boolean;
}

export async function verifyIdTokenString(
  token: string,
): Promise<AuthenticatedUser> {
  const decoded = await adminAuth.verifyIdToken(token);
  const email = (decoded.email || '').trim().toLowerCase();
  const emailVerified = Boolean(decoded.email_verified);

  if (!decoded.uid || !emailVerified) {
    throw new Error('Verified email account required.');
  }

  return {
    uid: decoded.uid,
    email,
    name: typeof decoded.name === 'string' ? decoded.name : email,
    emailVerified,
    bearerToken: token,
  };
}

export async function isAuthorizedAdmin(
  user: AuthenticatedUser,
): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === OWNER_ADMIN_EMAIL) return true;

  try {
    const adminDoc = await getDocument(
      'admins',
      user.uid,
      user.bearerToken,
    );
    return adminDoc !== null;
  } catch {
    return false;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const customHeader = req.headers['x-firebase-auth'];
  const authHeader = req.headers.authorization;

  let token = '';
  if (typeof customHeader === 'string' && customHeader.trim()) {
    token = customHeader.trim();
  } else if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication token required.' });
    return;
  }
  if (token.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const verified = await verifyIdTokenString(token);
    req.user = verified;
    req.isAdmin = await isAuthorizedAdmin(verified);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!req.isAdmin) {
    res.status(401).json({
      error: 'Administrator privileges required. Access restricted to authorized owner.',
    });
    return;
  }
  next();
}
