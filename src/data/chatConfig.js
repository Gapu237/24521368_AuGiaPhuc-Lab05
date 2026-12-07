export function getPusherConfig(
  key = import.meta.env.VITE_PUSHER_KEY,
  cluster = import.meta.env.VITE_PUSHER_CLUSTER
) {
  return key?.trim() && cluster?.trim() ? { key: key.trim(), cluster: cluster.trim() } : null;
}

export function getFirebaseConfig(env = import.meta.env) {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim(),
    appId: env.VITE_FIREBASE_APP_ID?.trim()
  };

  return Object.values(config).every(Boolean) ? config : null;
}
