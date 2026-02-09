import { useCallback, useEffect } from "react";
import useStore from "../store/useStore";

export function useFullscreen() {
  const setIsFullscreen = useStore((state) => state.setIsFullscreen);

  useEffect(() => {
    const handleChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, [setIsFullscreen]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  return { toggleFullscreen };
}
