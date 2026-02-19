// import { io } from "socket.io-client";

// const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

// let socket = null;

// export function getSocket() {
//   if (!socket) socket = io(API_URL, { transports: ["websocket"] });
//   return socket;
// }

// export function joinInboxRoom({ businessId, whatsappAccountId }) {
//   const s = getSocket();
//   s.emit("inbox:join", { businessId, whatsappAccountId });
//   return s;
// }

// export function joinChatRoom({ businessId, whatsappAccountId, contactId }) {
//   const s = getSocket();
//   s.emit("inbox:joinChat", { businessId, whatsappAccountId, contactId });
//   return s;
// }


import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_SOCKET_BASE_URL || "http://localhost:5000";

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(API_URL, {
      transports: ["websocket", "polling"], 
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 800,
    });


    // ✅ DEBUG LOGS
    socket.on("connect", () => console.log("✅ socket connected:", socket.id));
    socket.on("disconnect", (r) => console.log("❌ socket disconnected:", r));
    socket.on("connect_error", (e) =>
      console.log("❌ socket connect_error:", e?.message || e)
    );

    // ✅ watch these events (adjust if server uses other names)
    socket.on("inbox:newMessage", (p) => console.log("📩 inbox:newMessage", p));
    socket.on("inbox:message:new", (p) => console.log("📩 inbox:message:new", p));
    socket.on("inbox:message:status", (p) =>
      console.log("📌 inbox:message:status", p)
    );
  }
  return socket;
};
