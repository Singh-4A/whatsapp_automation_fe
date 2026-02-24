import { useEffect, useRef } from "react";
import { getSocket } from "../services/socket";

export default function AgentNotificationListener() {
  const audioRef = useRef(null);

  useEffect(() => {
    const socket = getSocket();

    const handleAgentRequest = (data) => {
      console.log("🚨 Agent Notification:", data);

      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((err) => {
          console.log("❌ Audio failed:", err);
        });
      }
    };

    socket.on("agent:new_request", handleAgentRequest);

    return () => {
      socket.off("agent:new_request", handleAgentRequest);
    };
  }, []);

  // 🔥 IMPORTANT PART
  useEffect(() => {
    const unlock = () => {
      if (audioRef.current) {
        audioRef.current.play()
          .then(() => {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          })
          .catch(() => {});
      }

      window.removeEventListener("click", unlock);
    };

    window.addEventListener("click", unlock);

    return () => window.removeEventListener("click", unlock);
  }, []);

  return (
    <audio
      ref={audioRef}
      src="/notification.mp3"
      preload="auto"
      playsInline
    />
  );
}