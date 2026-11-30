import { createContext, useContext } from "react";

export const ShellContext = createContext<{ openMenu: () => void }>({ openMenu: () => {} });

export function useShell() {
  return useContext(ShellContext);
}
