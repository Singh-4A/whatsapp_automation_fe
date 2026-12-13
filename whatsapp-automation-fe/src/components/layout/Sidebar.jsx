// src/components/layout/SidebarMui.jsx
// Navbar sirf API se mili permissions ke hisaab se banta hai

import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Box, Collapse, Divider, List, ListItemButton, ListItemIcon, ListItemText,
  Typography, Avatar, Tooltip, IconButton, useMediaQuery,
} from "@mui/material";
import ContactsRoundedIcon from "@mui/icons-material/ContactsRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import ListAltRoundedIcon from "@mui/icons-material/ListAltRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import QuestionAnswerRoundedIcon from "@mui/icons-material/QuestionAnswerRounded";
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import SecurityIcon from "@mui/icons-material/Security";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import CategoryIcon from "@mui/icons-material/Category";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";

const listIcon = <ListAltRoundedIcon fontSize="small" />;

// Har menu ke saath uski permission
const LINKS = [
  { to: "/dashboard", label: "Dashboard", perm: "DASHBOARD_VIEW", icon: <DashboardRoundedIcon /> },
  { to: "/orders", label: "Orders", perm: "ORDER_VIEW", icon: <ReceiptLongRoundedIcon /> },
  { to: "/whatsapp", label: "WhatsApp", perm: "WHATSAPP_VIEW", icon: <WhatsAppIcon /> },
  {
    to: "/business", label: "Business", icon: <StorefrontRoundedIcon />,
    children: [
      { to: "/business", label: "Business List", perm: "BUSINESS_VIEW", icon: listIcon },
    ],
  },
  {
    to: "/templates", label: "Templates", icon: <DescriptionRoundedIcon />,
    children: [
      { to: "/templates", label: "Template List", perm: "TEMPLATE_VIEW", icon: listIcon },
    ],
  },
  {
    to: "/campaigns", label: "Campaigns", icon: <CampaignRoundedIcon />,
    children: [
      { to: "/campaigns", label: "Campaign List", perm: "CAMPAIGN_VIEW", icon: listIcon },
      { to: "/campaigns/send", label: "Send Campaign", perm: "CAMPAIGN_CREATE_VIEW", icon: <CampaignRoundedIcon /> },
    ],
  },
  {
    to: "/contacts", label: "Contacts", icon: <ContactsRoundedIcon />,
    children: [
      { to: "/contacts", label: "Contact List", perm: "CONTACT_VIEW", icon: listIcon },
    ],
  },
  { to: "/chatbot-inbox", label: "Chat", perm: "CHAT_VIEW", icon: <QuestionAnswerRoundedIcon /> },
  { to: "/category-view", label: "Categories", perm: "CATEGORY_VIEW", icon: <CategoryIcon /> },
  { to: "/Product-View", label: "Products", perm: "PRODUCT_VIEW", icon: <ListAltRoundedIcon /> },
  { to: "/agents", label: "Agents", perm: "AGENT_MANAGEMENT_VIEW", icon: <SmartToyRoundedIcon /> },
  { to: "/user-management", label: "User Management", perm: "USER_MANAGEMENT_VIEW", icon: <AddRoundedIcon /> },
  { to: "/Permission-management", label: "Permission", perm: "PERMISSION_VIEW", icon: <SecurityIcon /> },
];

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function getVisibleLinks(permissions) {
  return LINKS.flatMap((l) => {
    if (!l.children) return permissions.includes(l.perm) ? [l] : [];

    const children = l.children.filter((c) => permissions.includes(c.perm));
    // parent click par pehla allowed page khulega
    return children.length ? [{ ...l, to: children[0].to, children }] : [];
  });
}

const itemSx = (collapsed) => ({
  borderRadius: "14px",
  mb: 0.7,
  justifyContent: collapsed ? "center" : "flex-start",
  px: collapsed ? 1 : 1.4,
  py: 1.1,
  "&.active": { bgcolor: "rgba(43, 179, 163, 0.12)" },
  "&.active .MuiListItemIcon-root": { color: "primary.main" },
  "&.active .MuiListItemText-primary": { fontWeight: 800 },
});

const iconSx = (collapsed) => ({
  minWidth: collapsed ? 0 : 40,
  mr: collapsed ? 0 : 1,
  justifyContent: "center",
  color: "#64748b",
});

const textProps = { fontSize: 14, fontWeight: 600, color: "#334155" };

function NavItem({ link, collapsed, onNavigate, pathname }) {
  const hasChildren = !!link.children?.length;
  const childActive = hasChildren && link.children.some((c) => pathname.startsWith(c.to));
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  return (
    <>
      <ListItemButton
        component={NavLink}
        to={link.to}
        onClick={() => {
          if (hasChildren) setOpen(true);
          onNavigate?.();
        }}
        sx={itemSx(collapsed)}
      >
        <ListItemIcon sx={iconSx(collapsed)}>{link.icon}</ListItemIcon>
        {!collapsed && (
          <ListItemText primary={link.label} primaryTypographyProps={textProps} />
        )}
        {hasChildren && !collapsed && (
          <Box
            component="span"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen((o) => !o);
            }}
            sx={{ display: "flex", alignItems: "center" }}
          >
            {open ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
          </Box>
        )}
      </ListItemButton>

      {hasChildren && (
        <Collapse in={open && !collapsed} timeout="auto" unmountOnExit>
          <List disablePadding>
            {link.children.map((c) => (
              <ListItemButton
                key={c.to}
                component={NavLink}
                to={c.to}
                end
                onClick={onNavigate}
                sx={{ ...itemSx(collapsed), pl: 4.5, py: 0.8 }}
              >
                <ListItemIcon sx={{ ...iconSx(collapsed), minWidth: 32 }}>{c.icon}</ListItemIcon>
                <ListItemText
                  primary={c.label}
                  primaryTypographyProps={{ ...textProps, fontSize: 13 }}
                />
              </ListItemButton>
            ))}
          </List>
        </Collapse>
      )}
    </>
  );
}

export default function SidebarMui({ onLogout, onNavigate }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width:768px)");
  const [collapsed, setCollapsed] = useState(false);

  // Har render par padho, taaki naya login turant dikhe
  const user = read("user", null);
  const permissions = read("permissions", []);
  const visibleLinks = getVisibleLinks(permissions);

  // Dashboard ki permission nahi hai to pehle allowed page par bhejo
  const canSeeDashboard = permissions.includes("DASHBOARD_VIEW");
  const firstAllowed = visibleLinks[0]?.to;

  useEffect(() => {
    const onHome = ["/", "/dashboard"].includes(pathname.toLowerCase());

    if (onHome && !canSeeDashboard && firstAllowed) {
      navigate(firstAllowed, { replace: true });
    }
  }, [pathname, canSeeDashboard, firstAllowed, navigate]);

  const bottomSx = { borderRadius: "14px", justifyContent: collapsed ? "center" : "flex-start" };
  const bottomIconSx = { minWidth: collapsed ? 0 : 40, justifyContent: "center" };

  return (
    <Box
      sx={{
        width: collapsed ? 80 : 260,
        transition: "all 0.3s ease",
        height: "100vh",
        bgcolor: "#fff",
        borderRight: "1px solid #E5E7EB",
        display: "flex",
        flexDirection: "column",
        p: collapsed ? 1 : 2,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1, py: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36, borderRadius: "12px" }}>
            <WhatsAppIcon />
          </Avatar>
          {!collapsed && (
            <Box>
              <Typography fontWeight={900}>WhatsApp</Typography>
              <Typography variant="caption" color="text.secondary">
                Welcome {user?.name || "User"}
              </Typography>
            </Box>
          )}
        </Box>

        {isMobile && (
          <IconButton onClick={() => setCollapsed(!collapsed)}>
            <MenuRoundedIcon />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ my: 2 }} />

      <List sx={{ flex: 1, overflowY: "auto" }}>
        {visibleLinks.map((l) => (
          <NavItem
            key={l.label}
            link={l}
            collapsed={collapsed}
            onNavigate={onNavigate}
            pathname={pathname}
          />
        ))}
      </List>

      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 1.5 }} />
        <List>
          {permissions.includes("SETTINGS_VIEW") && (
            <ListItemButton component={NavLink} to="/settings" onClick={onNavigate} sx={bottomSx}>
              <ListItemIcon sx={bottomIconSx}>
                <SettingsRoundedIcon />
              </ListItemIcon>
              {!collapsed && <ListItemText primary="Settings" />}
            </ListItemButton>
          )}

          <Tooltip title="Logout">
            <ListItemButton onClick={onLogout} sx={bottomSx}>
              <ListItemIcon sx={{ ...bottomIconSx, color: "#ef4444" }}>
                <LogoutRoundedIcon />
              </ListItemIcon>
              {!collapsed && (
                <ListItemText
                  primary="Logout"
                  primaryTypographyProps={{ fontWeight: 700, color: "#ef4444" }}
                />
              )}
            </ListItemButton>
          </Tooltip>
        </List>
      </Box>
    </Box>
  );
}