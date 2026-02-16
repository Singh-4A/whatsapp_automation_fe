import React from "react";
import { Box, Paper } from "@mui/material";

export default function InboxShell({ left, right }) {
  return (
    <Box sx={{ px: 2.5, py: 2 }}>
      <Paper
        elevation={0}
        sx={{
          height: "calc(100vh - 120px)",
          borderRadius: 4,
          overflow: "hidden",
          border: "1px solid #E5E7EB",
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "380px 1fr" },
          bgcolor: "#fff",
        }}
      >
        {/* LEFT PANEL */}
        <Box
          sx={{
            minWidth: 0,
            minHeight: 0, // ✅ IMPORTANT
            borderRight: "1px solid #EEF2F7",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {left}
        </Box>

        {/* RIGHT PANEL */}
        <Box
          sx={{
            minWidth: 0,
            minHeight: 0, // ✅ CRITICAL FOR SCROLL
            display: "flex",
            flexDirection: "column",
          }}
        >
          {right}
        </Box>
      </Paper>
    </Box>
  );
}
