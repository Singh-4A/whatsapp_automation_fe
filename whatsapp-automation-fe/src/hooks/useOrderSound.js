import { useCallback, useEffect, useRef } from "react";

export default function useOrderSound(soundUrl = "/notification.mp3") {
  const seen = useRef(null);
  const audio = useRef(null);

  useEffect(() => {
    const a = new Audio(soundUrl);
    audio.current = a;
    // Browser autoplay block: pehle click par audio unlock karo
    const unlock = () => {
      a.muted = true;
      a.play()
        .then(() => {
          a.pause();
          a.currentTime = 0;
        })
        .catch(() => {})
        .finally(() => (a.muted = false));
    };
    window.addEventListener("click", unlock, { once: true });
    return () => window.removeEventListener("click", unlock);
  }, [soundUrl]);

  // Har successful fetch ke baad poori (bina filter) orders list do
  return useCallback((orders) => {
    const ids = orders.map((o) => o.id);

    // Pehla fetch: sirf yaad rakho, sound nahi
    if (seen.current === null) {
      seen.current = new Set(ids);
      return;
    }

    const hasNew = ids.some((id) => !seen.current.has(id));
    ids.forEach((id) => seen.current.add(id));
    console.log("orders:", ids.length, "naya:", hasNew);

    if (hasNew && audio.current) {
      audio.current.currentTime = 0;
      audio.current.play().catch((e) => console.warn("Sound blocked:", e));
    }
  }, []);
}