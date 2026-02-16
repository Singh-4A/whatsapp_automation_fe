import React from "react";
import { Box, Typography } from "@mui/material";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";

export default function EmptyState({ title, subtitle }) {
  return (
    <Box sx={{ height: "100%", display: "grid", placeItems: "center", px: 3, opacity: 0.9 }}>
      <Box sx={{ textAlign: "center" }}>
        <ChatBubbleOutlineIcon sx={{ fontSize: 54, mb: 1, opacity: 0.8 }} />
        <Typography variant="h6" sx={{ fontWeight: 700 }}>{title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, opacity: 0.75 }}>{subtitle}</Typography>
      </Box>
    </Box>
  );
}
