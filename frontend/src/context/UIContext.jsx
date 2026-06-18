import { createContext, useContext, useState, useCallback } from "react";

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [panel, setPanel] = useState(null); // { title, subtitle, content }

  const openPanel = useCallback((p) => setPanel(p), []);
  const closePanel = useCallback(() => setPanel(null), []);

  return (
    <UIContext.Provider value={{ panel, openPanel, closePanel }}>
      {children}
    </UIContext.Provider>
  );
}

export const useUI = () => useContext(UIContext);
