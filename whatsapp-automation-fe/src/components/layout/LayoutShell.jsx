import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Box, Drawer } from "@mui/material";
import { useAuth } from "../../hooks/useAuth";
import SidebarMui from "./Sidebar";
import TopbarMui from "./Topbar";

const TOPBAR_H = 64; // MUI Toolbar default height

export default function LayoutShell() {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ height: "100vh", bgcolor: "#f6f8fb", overflow: "hidden" }}>
      {/* Topbar (mobile only) */}
      <Box sx={{ display: { xs: "block", md: "none" } }}>
        <TopbarMui onMenu={() => setOpen(true)} />
      </Box>

      <Box sx={{ display: "flex", height: "100%" }}>
        {/* Desktop sidebar */}
        <Box sx={{ display: { xs: "none", md: "block" }, height: "100%" }}>
          <SidebarMui onLogout={logout} />
        </Box>

        {/* Mobile drawer */}
        <Drawer
          open={open}
          onClose={() => setOpen(false)}
          sx={{ display: { xs: "block", md: "none" } }}
        >
          <SidebarMui onLogout={logout} onNavigate={() => setOpen(false)} />
        </Drawer>

        {/* Main content */}
        <Box
          sx={{
            flex: 1,
            height: "100%",
            overflow: "auto", // ✅ sirf yaha scroll
            p: { xs: 2, md: 3 },
            pt: { xs: `calc(${TOPBAR_H}px + 16px)`, md: 3 }, // mobile topbar space
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
