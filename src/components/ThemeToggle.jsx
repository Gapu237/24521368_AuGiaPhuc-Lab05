import { useAppDispatch } from "../context/useAppDispatch";

export default function ThemeToggle() {
  const dispatch = useAppDispatch();

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={() => dispatch({ type: "TOGGLE_THEME" })}
    >
      <span className="light-theme-label">Switch to dark theme</span>
      <span className="dark-theme-label">Switch to light theme</span>
    </button>
  );
}
