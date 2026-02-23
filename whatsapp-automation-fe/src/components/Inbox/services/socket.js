import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_BASE_URL ||
  "https://whatsapp-automation-be.onrender.com";
console.log("🔌 Connecting to socket at:", SOCKET_URL);
let socket = null;

export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem("token");
    socket = io(SOCKET_URL, {
      transports: ["websocket"],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      auth: {
        token,
      },
    });
    socket.on(
      "inbox:contact:update",
      ({ contactId, unreadCount, lastMessage }) => {
        setContacts((prev) =>
          prev.map((row) => {
            if (row?.contact?.id !== contactId) return row;

            return {
              ...row,
              unreadCount,
              lastMessage: lastMessage || row.lastMessage,
            };
          }),
        );
      },
    );

    socket.on("connect", () => console.log("✅ socket connected:", socket.id));

    socket.on("disconnect", (reason) =>
      console.log("❌ socket disconnected:", reason),
    );

    socket.on("connect_error", (error) =>
      console.log("❌ socket connect_error:", error?.message || error),
    );
  }

  return socket;
};
