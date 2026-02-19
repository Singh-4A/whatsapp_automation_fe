import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_BASE_URL || "http://localhost:5000";

let socket = null;
console.log("SOCKET URL:", SOCKET_URL);

export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    // ✅ DEBUG LOGS
    socket.on("connect", () =>
      console.log("✅ socket connected:", socket.id)
    );

    socket.on("disconnect", (reason) =>
      console.log("❌ socket disconnected:", reason)
    );

    socket.on("connect_error", (error) =>
      console.log("❌ socket connect_error:", error?.message || error)
    );

    socket.on("inbox:newMessage", (payload) =>
      console.log("📩 inbox:newMessage", payload)
    );

    socket.on("inbox:message:new", (payload) =>
      console.log("📩 inbox:message:new", payload)
    );

    socket.on("inbox:message:status", (payload) =>
      console.log("📌 inbox:message:status", payload)
    );
  }

  return socket;
};
