import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_BASE_URL || "http://localhost:5000";

let socket = null;

export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem("token");

    socket = io(SOCKET_URL, {
      transports: ["websocket"],
      auth: {
        token: token,   // ✅ THIS IS IMPORTANT
      },
    });

    socket.on("connect", () =>
      console.log("✅ socket connected:", socket.id)
    );

    socket.on("disconnect", (reason) =>
      console.log("❌ socket disconnected:", reason)
    );

    socket.on("connect_error", (error) =>
      console.log("❌ socket connect_error:", error?.message || error)
    );
  }

  return socket;
};
