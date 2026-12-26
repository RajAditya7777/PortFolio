"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import { introState } from "@/lib/intro-state";

type IntroContextValue = {
  /** True once the 3D scene has drawn, so its setup can't stutter the intro. */
  sceneReady: boolean;
  markSceneReady: () => void;
  /** True once the preloader is playing, which is when the header fades in. */
  started: boolean;
  start: () => void;
  /** True once the hero is becoming visible and its entrance may start. */
  revealed: boolean;
  reveal: () => void;
};

const IntroContext = createContext<IntroContextValue | null>(null);

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const [revealed, setRevealed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [started, setStarted] = useState(false);
  const start = useCallback(() => setStarted(true), []);
  const reveal = useCallback(() => {
    introState.revealed = true;
    setRevealed(true);
  }, []);
  const markSceneReady = useCallback(() => setSceneReady(true), []);
  const value = useMemo(
    () => ({ sceneReady, markSceneReady, started, start, revealed, reveal }),
    [sceneReady, markSceneReady, started, start, revealed, reveal],
  );

  return <IntroContext value={value}>{children}</IntroContext>;
}

export function useIntro() {
  const value = use(IntroContext);
  if (!value) throw new Error("useIntro must be used inside IntroProvider");
  return value;
}
