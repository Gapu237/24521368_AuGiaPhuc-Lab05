import assert from "node:assert/strict";
import { test } from "node:test";
import { appReducer, initialAppState } from "./appReducer.js";

test("starts with the dark theme and Reels selected", () => {
  assert.deepEqual(initialAppState, { theme: "dark", activeTab: "reels" });
});

test("toggles the theme in both directions and preserves the active tab", () => {
  const action = { type: "TOGGLE_THEME" };
  const lightState = appReducer(initialAppState, action);
  assert.deepEqual(lightState, { theme: "light", activeTab: "reels" });
  assert.deepEqual(appReducer(lightState, action), initialAppState);
});

test("selects each tab and preserves the theme", () => {
  let state = { theme: "light", activeTab: "reels" };

  for (const tab of ["evidence", "chat", "reels"]) {
    state = appReducer(state, { type: "SET_ACTIVE_TAB", payload: tab });
    assert.deepEqual(state, { theme: "light", activeTab: tab });
  }
});

test("returns the original state for an unknown action", () => {
  assert.strictEqual(appReducer(initialAppState, { type: "UNKNOWN" }), initialAppState);
});

test("both actions return new state without mutating their inputs", () => {
  const state = Object.freeze({ theme: "dark", activeTab: "reels" });
  const toggle = Object.freeze({ type: "TOGGLE_THEME" });
  const select = Object.freeze({ type: "SET_ACTIVE_TAB", payload: "chat" });

  assert.notStrictEqual(appReducer(state, toggle), state);
  assert.notStrictEqual(appReducer(state, select), state);
  assert.deepEqual(state, { theme: "dark", activeTab: "reels" });
});
