import { useEffect, useRef } from "react";

type Cleanup = () => void;

export function useAstroPageLoad(effect: () => void | Cleanup) {
  const effectRef = useRef(effect);
  effectRef.current = effect;

  useEffect(() => {
    let currentUrl = window.location.href;
    let cleanup: Cleanup | undefined;

    function runEffect() {
      cleanup?.();
      cleanup = undefined;
      const result = effectRef.current();
      if (typeof result === "function") cleanup = result;
    }

    function handlePageLoad() {
      if (window.location.href === currentUrl) return;
      currentUrl = window.location.href;
      runEffect();
    }

    document.addEventListener("astro:page-load", handlePageLoad);
    runEffect();

    return () => {
      document.removeEventListener("astro:page-load", handlePageLoad);
      cleanup?.();
    };
  }, []);
}
