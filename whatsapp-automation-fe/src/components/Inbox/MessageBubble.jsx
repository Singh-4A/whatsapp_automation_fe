import React from "react";
import { Box, Typography } from "@mui/material";
import DoneRoundedIcon from "@mui/icons-material/DoneRounded";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import { fmtTime, normalizeMessageText } from "./uiHelpers";

function StatusIcon({ status }) {
  const s = String(status || "").toUpperCase();

  // SENT -> single tick
  if (s === "SENT") return <DoneRoundedIcon sx={{ fontSize: 16, color: "#94A3B8" }} />;

  // DELIVERED -> double tick grey
  if (s === "DELIVERED")
    return <DoneAllRoundedIcon sx={{ fontSize: 16, color: "#94A3B8" }} />;

  // READ -> double tick blue
  if (s === "READ") return <DoneAllRoundedIcon sx={{ fontSize: 16, color: "#2563EB" }} />;

  // FAILED
  if (s === "FAILED") return <ErrorOutlineRoundedIcon sx={{ fontSize: 16, color: "#EF4444" }} />;

  return null;
}

export default function MessageBubble({ msg }) {
  const isOut = msg?.direction === "OUTBOUND";
  const text = normalizeMessageText(msg);
  const time = fmtTime(msg?.createdAt);

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: isOut ? "flex-end" : "flex-start",
        mb: 1.2,
        px: 2,
      }}
    >
      <Box
        sx={{
          maxWidth: "72%",
          px: 1.6,
          py: 1.1,
          borderRadius: 3,
          borderTopRightRadius: isOut ? 1.2 : 18,
          borderTopLeftRadius: isOut ? 18 : 1.2,
          bgcolor: isOut ? "#DCFCE7" : "#FFFFFF",
          border: "1px solid #E5E7EB",
          boxShadow: "0 1px 0 rgba(15,23,42,0.04)",
        }}
      >
        <Typography
          sx={{
            fontSize: 14,
            color: "#0F172A",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {text}
        </Typography>

        <Box
          sx={{
            mt: 0.6,
            display: "flex",
            gap: 0.6,
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <Typography sx={{ fontSize: 11.5, color: "#64748B" }}>
            {time}
          </Typography>

          {/* ✅ show status only on OUTBOUND */}
          {isOut ? <StatusIcon status={msg?.status} /> : null}
        </Box>
      </Box>
    </Box>
  );
}
