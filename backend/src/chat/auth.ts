import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import type { RequestHandler, Request } from 'express';

type Identity = { uid: string; name: string };
export type AuthenticatedRequest = Request & { identity?: Identity };
export const firebaseConfigured = () => Boolean(process.env.FIREBASE_PROJECT_ID && (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS));
const verify = async (token: string): Promise<DecodedIdToken> => {
  if (!firebaseConfigured()) throw new Error('Firebase not configured');
  const app = getApps()[0] ?? initializeApp({
    credential: process.env.FIREBASE_SERVICE_ACCOUNT_JSON
      ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
      : applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
  return getAuth(app).verifyIdToken(token, true);
};
// Token validation is injected only by unit tests. Runtime always uses Admin SDK.
export const makeFirebaseGuard = (verifier: (token: string) => Promise<{ uid: string; name?: unknown }>) : RequestHandler => async (req, res, next) => {
  const match = /^Bearer ([^\s]+)$/.exec(req.get('Authorization') ?? '');
  if (!match) { res.status(401).json({ error:'Authentication required' }); return; }
  try {
    const token = await verifier(match[1]);
    if (!token.uid) throw new Error('Missing identity');
    (req as AuthenticatedRequest).identity = { uid: token.uid, name: typeof token.name === 'string' ? token.name.slice(0,100) : 'Member' };
  } catch { res.status(401).json({ error:'Invalid or expired Firebase token' }); return; }
  next();
};
export const verifyFirebaseToken = makeFirebaseGuard(verify);
