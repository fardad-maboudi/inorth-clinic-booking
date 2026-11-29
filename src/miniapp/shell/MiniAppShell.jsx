import { useMiniAppSession } from "./AuthGate.jsx";

/** UI-only actor/capabilities; every privileged API enforces its own authorization. */
export function useMiniAppActor() { return useMiniAppSession(); }

export default function MiniAppShell({ children }) {
  const session = useMiniAppSession();
  if (!session) return null;
  return (
    <div className="min-h-[var(--tg-viewport-stable-height,100dvh)] bg-background text-foreground">
      {children}
    </div>
  );
}
