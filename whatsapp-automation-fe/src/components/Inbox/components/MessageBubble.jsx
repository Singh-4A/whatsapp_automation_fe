import React from "react";
import { Box, Typography, Tooltip } from "@mui/material";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import dayjs from "dayjs";

function StatusIcon({ status }) {
  const s = (status || "").toUpperCase();
  if (s === "FAILED") return <ErrorOutlineIcon sx={{ fontSize: 16, opacity: 0.9 }} />;
  if (s === "READ") return <DoneAllIcon sx={{ fontSize: 16, opacity: 0.95 }} />;
  if (s === "DELIVERED") return <DoneAllIcon sx={{ fontSize: 16, opacity: 0.75 }} />;
  return <DoneIcon sx={{ fontSize: 16, opacity: 0.6 }} />;
}

export default function MessageBubble({ msg }) {
  const isOut = msg.direction === "OUTBOUND";
  const time = msg.createdAt ? dayjs(msg.createdAt).format("hh:mm A") : "";

  return (
    <Box sx={{ display: "flex", justifyContent: isOut ? "flex-end" : "flex-start", mb: 1.1 }}>
      <Box
        sx={{
          maxWidth: "78%",
          px: 1.4,
          py: 1.1,
          borderRadius: 2.2,
          background: isOut
            ? "linear-gradient(135deg, rgba(59,130,246,0.95), rgba(147,51,234,0.95))"
            : "rgba(255,255,255,0.07)",
          border: isOut ? "none" : "1px solid rgba(255,255,255,0.08)",
          color: "white",
          boxShadow: isOut ? "0 10px 30px rgba(59,130,246,0.18)" : "none",
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.35 }}>
          {msg.content || ""}
        </Typography>

        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 0.8, mt: 0.6, opacity: 0.9 }}>
          <Typography variant="caption" sx={{ opacity: 0.8 }}>{time}</Typography>

          {isOut && (
            <Tooltip title={(msg.status || "SENT").toUpperCase()}>
              <Box sx={{ display: "grid", placeItems: "center", transform: "translateY(1px)" }}>
                <StatusIcon status={msg.status} />
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>
    </Box>
  );
}
