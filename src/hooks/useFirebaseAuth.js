import { useEffect, useState } from "react";
import { getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "firebase/auth";
import { getFirebaseConfig } from "../data/chatConfig";

function getFirebaseAuth() {
  const app = getApps().find(({ name }) => name === "[DEFAULT]") ?? initializeApp(getFirebaseConfig());
  return getAuth(app);
}

function describeAuthError(error) {
  switch (error?.code) {
    case "auth/popup-blocked":
      return "The sign-in popup was blocked. Allow popups and try again.";
    case "auth/popup-closed-by-user":
      return "The sign-in popup was closed before sign-in finished.";
    case "auth/unauthorized-domain":
      return "This site is not authorized for Firebase sign-in.";
    default:
      return "The Firebase authentication request failed. Try again.";
  }
}

export function useFirebaseAuth() {
  const configured = getFirebaseConfig() !== null;
  const [session, setSession] = useState({ ready: false, user: null });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getFirebaseConfig()) return;

    let active = true;
    let unsubscribe;

    Promise.resolve().then(() => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
        if (active) setSession({ ready: true, user });
      }, (failure) => {
        if (active) setError(describeAuthError(failure));
      });
    }).catch((failure) => {
      if (active) setError(describeAuthError(failure));
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function changeAuth() {
    if (!configured || !session.ready || pending) return;

    setPending(true);
    setError("");
    try {
      const auth = getFirebaseAuth();
      if (session.user) await signOut(auth);
      else await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (failure) {
      setError(describeAuthError(failure));
    } finally {
      setPending(false);
    }
  }

  return { configured, ...session, pending, error, changeAuth };
}
