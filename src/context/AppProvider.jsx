import { useEffect, useReducer } from "react";
import { AppDispatchContext, AppStateContext } from "./AppContext";
import { appReducer, initialAppState } from "./appReducer";

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialAppState);
  const { theme } = state;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}
