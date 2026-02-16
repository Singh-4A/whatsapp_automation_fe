// src/components/layout/SidebarMui.jsx
import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  Tooltip,
  Collapse,
} from "@mui/material";

import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ListAltRoundedIcon from "@mui/icons-material/ListAltRounded";

import QuestionAnswerRoundedIcon from "@mui/icons-material/QuestionAnswerRounded";


// ✅ NEW ICONS
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: <DashboardRoundedIcon /> },

  {
    to: "/business",
    label: "Business",
    icon: <StorefrontRoundedIcon />,
    children: [
      {
        to: "/business",
        label: "Business List",
        icon: <ListAltRoundedIcon fontSize="small" />,
      },
    ],
  },

  { to: "/whatsapp", label: "WhatsApp", icon: <WhatsAppIcon /> },

  {
    to: "/templates",
    label: "Templates",
    icon: <DescriptionRoundedIcon />,
    children: [
      {
        to: "/templates",
        label: "Template List",
        icon: <ListAltRoundedIcon fontSize="small" />,
      },
    ],
  },

  {
    to: "/campaigns",
    label: "Campaigns",
    icon: <CampaignRoundedIcon />,
    children: [
      {
        to: "/campaigns",
        label: "Campaign List",
        icon: <ListAltRoundedIcon fontSize="small" />,
      },
      // { to: "/campaigns/create", label: "Create Campaign", icon: <AddRoundedIcon fontSize="small" /> },
    ],
  },

  // ✅ UPDATED: Chat becomes collapsible with children
  {
    to: "/chatbot-inbox",
    label: "Chat",
    icon: <QuestionAnswerRoundedIcon />,
    children: [
      {
        to: "/chat",
        label: "Flows",
        icon: <QuestionAnswerRoundedIcon fontSize="small" />,
      },
      { to: "/inbox", label: "Inbox", icon: <ForumRoundedIcon fontSize="small" /> },
      {
        to: "/chatbot-inbox",
        label: "Chatbot Inbox",
        icon: <SmartToyRoundedIcon fontSize="small" />,
      },
    ],
  },
];

// ✅ Reusable Collapsible Item (Business / Templates / Campaigns / Chat)
function CollapsibleNavItem({ item, isRouteActive, open, setOpen, onNavigate }) {
  return (
    <Box key={item.to}>
      <ListItemButton
        component={NavLink}
        to={item.to}
        onClick={() => {
          onNavigate?.();
        }}
        sx={{
          borderRadius: "14px",
          mb: 0.7,
          px: 1.4,
          py: 1.1,
          "&.active": { bgcolor: "rgba(43, 179, 163, 0.12)" },
          "&.active .MuiListItemIcon-root": { color: "primary.main" },
          "&.active .MuiListItemText-primary": {
            color: "#0f172a",
            fontWeight: 800,
          },
        }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: "#64748b" }}>
          {item.icon}
        </ListItemIcon>

        <ListItemText
          primary={item.label}
          primaryTypographyProps={{
            fontSize: 14,
            fontWeight: 600,
            color: "#334155",
          }}
        />

        {/* ✅ Arrow icon (toggle only) */}
        <Box
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          sx={{
            display: "grid",
            placeItems: "center",
            width: 34,
            height: 34,
            borderRadius: "10px",
            color: "#64748b",
            "&:hover": { bgcolor: "rgba(15, 23, 42, 0.06)" },
          }}
        >
          <ExpandMoreRoundedIcon
            sx={{
              transition: "transform 180ms ease",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </Box>
      </ListItemButton>

      {/* ✅ Children */}
      <Collapse in={open && isRouteActive} timeout="auto" unmountOnExit>
        <List sx={{ px: 0, mt: 0.3 }}>
          {item.children.map((c) => (
            <ListItemButton
              key={c.to}
              component={NavLink}
              to={c.to}
              end={c.to === item.to} // ✅ only parent exact route active
              onClick={onNavigate}
              sx={{
                ml: 4.5,
                mr: 1,
                borderRadius: "12px",
                mb: 0.5,
                px: 1.2,
                py: 0.85,
                "&.active": { bgcolor: "rgba(43, 179, 163, 0.10)" },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: "#94a3b8" }}>
                {c.icon || null}
              </ListItemIcon>
              <ListItemText
                primary={c.label}
                primaryTypographyProps={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#475569",
                }}
              />
            </ListItemButton>
          ))}
        </List>
      </Collapse>
    </Box>
  );
}

export default function SidebarMui({ onLogout, onNavigate }) {
  const location = useLocation();

  // ✅ Route matches
  const isBusinessRoute = useMemo(() => {
    return (
      location.pathname === "/business" ||
      location.pathname.startsWith("/business/")
    );
  }, [location.pathname]);

  const isTemplatesRoute = useMemo(() => {
    return (
      location.pathname === "/templates" ||
      location.pathname.startsWith("/templates/")
    );
  }, [location.pathname]);

  const isCampaignsRoute = useMemo(() => {
    return (
      location.pathname === "/campaigns" ||
      location.pathname.startsWith("/campaigns/")
    );
  }, [location.pathname]);

  // ✅ NEW: Chat block is active for /chat + /inbox + /chatbot-inbox
  const isChatRoute = useMemo(() => {
    return (
      location.pathname === "/chat" ||
      location.pathname.startsWith("/chat/") ||
      location.pathname === "/inbox" ||
      location.pathname.startsWith("/inbox") ||
      location.pathname === "/chatbot-inbox" ||
      location.pathname.startsWith("/chatbot-inbox")
    );
  }, [location.pathname]);

  // ✅ Open states
  const [openBusiness, setOpenBusiness] = useState(isBusinessRoute);
  const [openTemplates, setOpenTemplates] = useState(isTemplatesRoute);
  const [openCampaigns, setOpenCampaigns] = useState(isCampaignsRoute);
  const [openChat, setOpenChat] = useState(isChatRoute);

  // ✅ auto open when route active
  useEffect(() => {
    if (isBusinessRoute) setOpenBusiness(true);
  }, [isBusinessRoute]);

  useEffect(() => {
    if (isTemplatesRoute) setOpenTemplates(true);
  }, [isTemplatesRoute]);

  useEffect(() => {
    if (isCampaignsRoute) setOpenCampaigns(true);
  }, [isCampaignsRoute]);

  useEffect(() => {
    if (isChatRoute) setOpenChat(true);
  }, [isChatRoute]);

  return (
    <Box
      sx={{
        width: 260,
        height: "100%",
        bgcolor: "#fff",
        borderRight: "1px solid #E5E7EB",
        display: "flex",
        flexDirection: "column",
        p: 2,
      }}
    >
      {/* Brand */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.2,
          px: 1,
          py: 1,
        }}
      >
        <Avatar
          sx={{
            bgcolor: "primary.main",
            width: 36,
            height: 36,
            fontWeight: 900,
            borderRadius: "12px",
          }}
        >
          W
        </Avatar>
        <Box>
          <Typography fontWeight={900} sx={{ lineHeight: 1.1 }}>
            WhatsApp
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Automation Panel
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ my: 2 }} />

      {/* NAV */}
      <List sx={{ px: 0, flex: 1 }}>
        {links.map((l) => {
          const hasChildren = Array.isArray(l.children) && l.children.length > 0;

          // ✅ Collapsible blocks
          if (hasChildren && l.to === "/business") {
            return (
              <CollapsibleNavItem
                key={l.to}
                item={l}
                isRouteActive={isBusinessRoute}
                open={openBusiness}
                setOpen={setOpenBusiness}
                onNavigate={onNavigate}
              />
            );
          }

          if (hasChildren && l.to === "/templates") {
            return (
              <CollapsibleNavItem
                key={l.to}
                item={l}
                isRouteActive={isTemplatesRoute}
                open={openTemplates}
                setOpen={setOpenTemplates}
                onNavigate={onNavigate}
              />
            );
          }

          if (hasChildren && l.to === "/campaigns") {
            return (
              <CollapsibleNavItem
                key={l.to}
                item={l}
                isRouteActive={isCampaignsRoute}
                open={openCampaigns}
                setOpen={setOpenCampaigns}
                onNavigate={onNavigate}
              />
            );
          }

          if (hasChildren && l.to === "/chat") {
            return (
              <CollapsibleNavItem
                key={l.to}
                item={l}
                isRouteActive={isChatRoute}
                open={openChat}
                setOpen={setOpenChat}
                onNavigate={onNavigate}
              />
            );
          }

          // ✅ Normal items
          return (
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
                "&.active .MuiListItemText-primary": {
                  color: "#0f172a",
                  fontWeight: 800,
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "#64748b" }}>
                {l.icon}
              </ListItemIcon>
              <ListItemText
                primary={l.label}
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#334155",
                }}
              />
            </ListItemButton>
          );
        })}
      </List>

      {/* BOTTOM */}
      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 1.5 }} />

        <List sx={{ px: 0 }}>
          <ListItemButton
            component={NavLink}
            to="/settings"
            onClick={onNavigate}
            sx={{
              borderRadius: "14px",
              px: 1.4,
              py: 1.1,
              mb: 0.7,
              "&.active": { bgcolor: "rgba(43, 179, 163, 0.12)" },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: "#64748b" }}>
              <SettingsRoundedIcon />
            </ListItemIcon>
            <ListItemText
              primary="Settings"
              primaryTypographyProps={{
                fontSize: 14,
                fontWeight: 600,
                color: "#334155",
              }}
            />
          </ListItemButton>

          <Tooltip title="Logout" placement="top">
            <ListItemButton
              onClick={onLogout}
              sx={{
                borderRadius: "14px",
                px: 1.4,
                py: 1.1,
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: "#ef4444" }}>
                <LogoutRoundedIcon />
              </ListItemIcon>
              <ListItemText
                primary="Logout"
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#ef4444",
                }}
              />
            </ListItemButton>
          </Tooltip>
        </List>
      </Box>
    </Box>
  );
}
