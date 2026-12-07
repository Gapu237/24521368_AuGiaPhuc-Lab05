// @vitest-environment jsdom
import { StrictMode, act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFirebaseAuth } from "./useFirebaseAuth";

const sdk = vi.hoisted(() => ({
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({ name: "[DEFAULT]" })),
  getAuth: vi.fn(() => ({})),
  GoogleAuthProvider: vi.fn(function () {}),
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn()
}));
vi.mock("firebase/app", () => ({ getApps: sdk.getApps, initializeApp: sdk.initializeApp }));
vi.mock("firebase/auth", () => ({
  getAuth: sdk.getAuth,
  GoogleAuthProvider: sdk.GoogleAuthProvider,
  onAuthStateChanged: sdk.onAuthStateChanged,
  signInWithPopup: sdk.signInWithPopup,
  signOut: sdk.signOut
}));

function AuthPanel() {
  const auth = useFirebaseAuth();
  return (
    <>
      <output>{auth.configured ? auth.user?.displayName ?? "Signed out" : "Unconfigured"}</output>
      <button type="button" onClick={auth.changeAuth} disabled={!auth.ready || auth.pending}>Auth</button>
      <p>{auth.error}</p>
    </>
  );
}

describe("useFirebaseAuth with a mocked modular SDK", () => {
  let container;
  let root;

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.clearAllMocks();
    vi.stubEnv("VITE_FIREBASE_API_KEY", "test-key");
    vi.stubEnv("VITE_FIREBASE_AUTH_DOMAIN", "example.firebaseapp.com");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "test-project");
    vi.stubEnv("VITE_FIREBASE_APP_ID", "test-app");
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(async () => {
    if (root) await act(async () => root.unmount());
    vi.unstubAllEnvs();
  });

  it("keeps auth unavailable and skips SDK initialization when configuration is incomplete", async () => {
    vi.stubEnv("VITE_FIREBASE_APP_ID", "");
    await act(async () => root.render(<AuthPanel />));
    expect(container.querySelector("output").textContent).toBe("Unconfigured");
    expect(container.querySelector("button").disabled).toBe(true);
    expect(sdk.initializeApp).not.toHaveBeenCalled();
  });

  it("subscribes once in StrictMode, uses modular auth actions, and removes its listener", async () => {
    const unsubscribe = vi.fn();
    sdk.onAuthStateChanged.mockReturnValue(unsubscribe);
    await act(async () => root.render(<StrictMode><AuthPanel /></StrictMode>));
    expect(sdk.onAuthStateChanged).toHaveBeenCalledTimes(1);
    const onChange = sdk.onAuthStateChanged.mock.calls[0][1];
    act(() => onChange(null));

    sdk.signInWithPopup.mockRejectedValueOnce({ code: "auth/popup-blocked" });
    await act(async () => container.querySelector("button").click());
    expect(container.querySelector("p").textContent).toMatch(/blocked/);
    expect(container.querySelector("button").disabled).toBe(false);
    await act(async () => container.querySelector("button").click());
    expect(sdk.signInWithPopup).toHaveBeenCalledTimes(2);
    act(() => onChange({ displayName: "Test user" }));
    expect(container.querySelector("output").textContent).toBe("Test user");
    await act(async () => container.querySelector("button").click());
    expect(sdk.signOut).toHaveBeenCalledTimes(1);
    act(() => onChange(null));
    expect(container.querySelector("output").textContent).toBe("Signed out");
    await act(async () => root.unmount());
    root = null;
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
