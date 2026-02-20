// src/components/layout/SidebarMui.jsx
import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Box, Divider, List, ListItemButton, ListItemIcon, ListItemText, Typography, Avatar, Tooltip, Collapse } from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ListAltRoundedIcon from "@mui/icons-material/ListAltRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import QuestionAnswerRoundedIcon from "@mui/icons-material/QuestionAnswerRounded";
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import SecurityIcon from "@mui/icons-material/Security";
import { getPermissionByUser } from "../api/auth.api";
import SidebarSkeleton from "./SidebarSkeleton ";

const PERMISSION_MAP = {
  "/dashboard": "DASHBOARD_VIEW",
  "/business": "BUSINESS_VIEW",
  "/whatsapp": "WHATSAPP_VIEW",
  "/templates": "TEMPLATE_VIEW",
  "/campaigns": "CAMPAIGN_VIEW",
  "/chatbot-inbox": "CHAT_VIEW",
  "/agents": "AGENT_MANAGEMENT_VIEW",
  "/user-management": "USER_MANAGEMENT_VIEW",
  "/Permission-management": "PERMISSION_VIEW",
  "/settings": "SETTINGS_VIEW",

};

const links = [
  { to: "/dashboard", label: "Dashboard", icon: <DashboardRoundedIcon /> },

  { to: "/whatsapp", label: "WhatsApp", icon: <WhatsAppIcon /> },

  {
    to: "/business",
    label: "Business",
    icon: <StorefrontRoundedIcon />,
    children: [{ to: "/business", label: "Business List", icon: <ListAltRoundedIcon fontSize="small" /> }],
  },


  {
    to: "/templates",
    label: "Templates",
    icon: <DescriptionRoundedIcon />,
    children: [{ to: "/templates", label: "Template List", icon: <ListAltRoundedIcon fontSize="small" /> }],
  },

  {
    to: "/campaigns",
    label: "Campaigns",
    icon: <CampaignRoundedIcon />,
    children: [{ to: "/campaigns", label: "Campaign List", icon: <ListAltRoundedIcon fontSize="small" /> }],
  },

  { to: "/chatbot-inbox", label: "Chat", icon: <QuestionAnswerRoundedIcon /> },
  { to: "/agents", label: "Agents", icon: <SmartToyRoundedIcon /> },
  { to: "/user-management", label: "User Management", icon: <AddRoundedIcon /> },
  { to: "/Permission-management", label: "Permission", icon: <SecurityIcon /> },
];

// ✅ helper: checks if link allowed
const isAllowedLink = (link, permissionSet) => {
  const perm = PERMISSION_MAP[link.to];
  // if no mapping => show by default
  if (!perm) return true;

  // allow if permission exists
  if (permissionSet.has(perm)) return true;

  // special: if link has children, show only if any child allowed
  if (link.children?.length) {
    return link.children.some((c) => permissionSet.has(PERMISSION_MAP[c.to]));
  }

  return false;
};

export default function SidebarMui({ onLogout, onNavigate }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ✅ permissions from localStorage
  const [permissionKeys, setPermissionKeys] = useState([]);
  useEffect(() => {
    const fetchUserAndPermissions = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");

        if (!storedUser?.id) {
          setLoading(false);
          return;
        }

        setUser(storedUser);

        // 🔥 Call your API function
        const response = await getPermissionByUser(storedUser.id);

        /*
          Your API response:
          {
            success: true,
            data: [ "DASHBOARD_VIEW", ... ]
          }
        */

        const permissionArray = response?.data || [];

        setPermissionKeys(permissionArray);

      } catch (error) {
        console.error("Permission fetch failed:", error);
        setPermissionKeys([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndPermissions();
  }, []);


  const permissionSet = useMemo(() => new Set(permissionKeys), [permissionKeys]);

  // ✅ filter sidebar dynamically
  const visibleLinks = useMemo(() => {
    return links.filter((l) => isAllowedLink(l, permissionSet));
  }, [permissionSet]);

  // ✅ also hide settings from bottom if not allowed
  const canSeeSettings = permissionSet.has("SETTINGS_VIEW");

    if (loading) {
    return <SidebarSkeleton />;
  }

  return (
    <Box sx={{ width: 260, height: "100%", bgcolor: "#fff", borderRight: "1px solid #E5E7EB", display: "flex", flexDirection: "column", p: 2 }}>
      {/* Brand */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, px: 1, py: 1 }}>
        <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36, fontWeight: 900, borderRadius: "12px" }}>W</Avatar>
        <Box>
          <Typography fontWeight={900} sx={{ lineHeight: 1.1 }}>WhatsApp</Typography>
          <Typography variant="caption" color="text.secondary">Welcome {user?.name || "User"}</Typography>
        </Box>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* NAV */}
      <List sx={{ px: 0, flex: 1 }}>
        {visibleLinks.map((l) => (
          <ListItemButton
            key={l.to}
            component={NavLink}
            to={l.to}
            onClick={onNavigate}
            sx={{
              borderRadius: "14px",
              mb: 0.7,
              px: 1.4,
              py: 1.1,
              "&.active": { bgcolor: "rgba(43, 179, 163, 0.12)" },
              "&.active .MuiListItemIcon-root": { color: "primary.main" },
              "&.active .MuiListItemText-primary": { color: "#0f172a", fontWeight: 800 },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: "#64748b" }}>{l.icon}</ListItemIcon>
            <ListItemText
              primary={l.label}
              primaryTypographyProps={{ fontSize: 14, fontWeight: 600, color: "#334155" }}
            />
          </ListItemButton>
        ))}
      </List>

      {/* BOTTOM */}
      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 1.5 }} />

        <List sx={{ px: 0 }}>
          {canSeeSettings && (
            <ListItemButton
              component={NavLink}
              to="/settings"
              onClick={onNavigate}
              sx={{ borderRadius: "14px", px: 1.4, py: 1.1, mb: 0.7 }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "#64748b" }}>
                <SettingsRoundedIcon />
              </ListItemIcon>
              <ListItemText primary="Settings" />
            </ListItemButton>
          )}

          <Tooltip title="Logout" placement="top">
            <ListItemButton onClick={onLogout} sx={{ borderRadius: "14px", px: 1.4, py: 1.1 }}>
              <ListItemIcon sx={{ minWidth: 40, color: "#ef4444" }}>
                <LogoutRoundedIcon />
              </ListItemIcon>
              <ListItemText
                primary="Logout"
                primaryTypographyProps={{ fontWeight: 700, color: "#ef4444" }}
              />
            </ListItemButton>
          </Tooltip>
        </List>
      </Box>
    </Box>
  );
}
