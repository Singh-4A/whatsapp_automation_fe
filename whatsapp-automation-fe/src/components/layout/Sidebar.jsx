// src/components/layout/SidebarMui.jsx

import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Collapse,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  Tooltip,
  IconButton,
  useMediaQuery,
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
import SidebarSkeleton from "./SidebarSkeleton ";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";



const PERMISSION_MAP = {
  "/dashboard": "DASHBOARD_VIEW",
  "/business": "BUSINESS_VIEW",
  "/whatsapp": "WHATSAPP_VIEW",
  "/templates": "TEMPLATE_VIEW",
  "/campaigns": "CAMPAIGN_VIEW",
  "/contacts": "CONTACT_VIEW",
  "/chatbot-inbox": "CHAT_VIEW",
  "/agents": "AGENT_MANAGEMENT_VIEW",
  "/user-management": "USER_MANAGEMENT_VIEW",
  "/Permission-management": "PERMISSION_VIEW",
  "/settings": "SETTINGS_VIEW",
  "/Product-View": "PRODUCT_VIEW",
  "/category-view": "CATEGORY_VIEW",
  "/campaigns/send": "CAMPAIGN_CREATE_VIEW",
  "/orders": "ORDER_VIEW",
};

const links = [
  { to: "/dashboard", label: "Dashboard", icon: <DashboardRoundedIcon /> },
  { to: "/orders", label: "Orders", icon: <ReceiptLongRoundedIcon /> },
  { to: "/whatsapp", label: "WhatsApp", icon: <WhatsAppIcon /> },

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
      {
        to: "/campaigns/send",
        label: "Send Campaign",
        icon: <CampaignRoundedIcon />,
      },
    ],
  },

  {
    to: "/contacts",
    label: "Contacts",
    icon: <ContactsRoundedIcon />,
    children: [
      {
        to: "/contacts",
        label: "Contact List",
        icon: <ListAltRoundedIcon fontSize="small" />,
      },
    ],
  },

  { to: "/chatbot-inbox", label: "Chat", icon: <QuestionAnswerRoundedIcon /> },
  { to: "/category-view", label: "Categories", icon: <CategoryIcon /> },
  { to: "/Product-View", label: "Products", icon: <ListAltRoundedIcon /> },
  { to: "/agents", label: "Agents", icon: <SmartToyRoundedIcon /> },
  { to: "/user-management", label: "User Management", icon: <AddRoundedIcon /> },
  { to: "/Permission-management", label: "Permission", icon: <SecurityIcon /> },
];

const SUPER_LINKS = ["/dashboard", "/user-management", "/Permission-management"];
const ONLY_SUPER = ["/user-management", "/Permission-management"];

// ✅ Check Permission (parent ya uska koi child allowed ho to dikhao)
const isAllowedLink = (link, permissionSet) => {
  const perm = PERMISSION_MAP[link.to];

  if (link.children?.length) {
    return (
      (perm && permissionSet.has(perm)) ||
      link.children.some((c) => permissionSet.has(PERMISSION_MAP[c.to]))
    );
  }

  if (!perm) return true;
  return permissionSet.has(perm);
};

// ✅ Single nav item (simple link ya expandable parent)
function NavItem({ link, collapsed, onNavigate, pathname }) {
  const hasChildren = !!link.children?.length;
  const childActive =
    hasChildren && link.children.some((c) => pathname.startsWith(c.to));
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  const baseSx = {
    borderRadius: "14px",
    mb: 0.7,
    justifyContent: collapsed ? "center" : "flex-start",
    px: collapsed ? 1 : 1.4,
    py: 1.1,
    "&.active": {
      bgcolor: "rgba(43, 179, 163, 0.12)",
    },
    "&.active .MuiListItemIcon-root": {
      color: "primary.main",
    },
    "&.active .MuiListItemText-primary": {
      fontWeight: 800,
    },
  };

  const iconSx = {
    minWidth: collapsed ? 0 : 40,
    mr: collapsed ? 0 : 1,
    justifyContent: "center",
    color: "#64748b",
  };

  const textProps = { fontSize: 14, fontWeight: 600, color: "#334155" };

  if (!hasChildren) {
    return (
      <ListItemButton
        component={NavLink}
        to={link.to}
        onClick={onNavigate}
        sx={baseSx}
      >
        <ListItemIcon sx={iconSx}>{link.icon}</ListItemIcon>
        {!collapsed && (
          <ListItemText primary={link.label} primaryTypographyProps={textProps} />
        )}
      </ListItemButton>
    );
  }

  return (
    <>
      {/* Parent: click = page open (pehle jaisa) + dropdown open */}
      <ListItemButton
        component={NavLink}
        to={link.to}
        onClick={() => {
          setOpen(true);
          onNavigate?.();
        }}
        sx={{
          ...baseSx,
          bgcolor: childActive ? "rgba(43, 179, 163, 0.08)" : undefined,
        }}
      >
        <ListItemIcon sx={iconSx}>{link.icon}</ListItemIcon>
        {!collapsed && (
          <>
            <ListItemText
              primary={link.label}
              primaryTypographyProps={textProps}
            />
            {/* Chevron: sirf dropdown toggle, navigate nahi karta */}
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
          </>
        )}
      </ListItemButton>

      <Collapse in={open && !collapsed} timeout="auto" unmountOnExit>
        <List disablePadding>
          {link.children.map((c) => (
            <ListItemButton
              key={c.to}
              component={NavLink}
              to={c.to}
              end
              onClick={onNavigate}
              sx={{ ...baseSx, pl: 4.5, py: 0.8 }}
            >
              <ListItemIcon sx={{ ...iconSx, minWidth: 32 }}>
                {c.icon}
              </ListItemIcon>
              <ListItemText
                primary={c.label}
                primaryTypographyProps={{ ...textProps, fontSize: 13 }}
              />
            </ListItemButton>
          ))}
        </List>
      </Collapse>
    </>
  );
}

export default function SidebarMui({ onLogout, onNavigate }) {
  const location = useLocation();
  const isMobile = useMediaQuery("(max-width:768px)");

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [permissionKeys, setPermissionKeys] = useState([]);
  const [collapsed, setCollapsed] = useState(false);
console.log(user,"user")
  // ✅ Auto collapse for mobile
  // useEffect(() => {
  //   if (isMobile) {
  //     setCollapsed(true);
  //   } else {
  //     setCollapsed(false);
  //   }
  // }, [isMobile]);

  // ✅ Fetch user + permission
  useEffect(() => {
    const fetchUserAndPermissions = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");

        if (!storedUser?.id) {
          setLoading(false);
          return;
        }

        setUser(storedUser);
        const permissionArray = JSON.parse(
          localStorage.getItem("permissions") || "null"
        );
        setPermissionKeys(permissionArray || []);
      } catch (error) {
        console.error("Permission fetch failed:", error);
        setPermissionKeys([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndPermissions();
  }, []);

  const permissionSet = useMemo(
    () => new Set(permissionKeys),
    [permissionKeys]
  );

  // ✅ Allowed links + sirf allowed children
  const visibleLinks = useMemo(() => {
    // Super Admin ko sirf apne menu
    if (user?.role === "SUPER_ADMIN") {
      return links.filter((l) => SUPER_LINKS.includes(l.to));
    }

    // Client ko User Management / Permission kabhi nahi
    return links
      .filter((l) => !ONLY_SUPER.includes(l.to) && isAllowedLink(l, permissionSet))
      .map((l) =>
        l.children
          ? {
              ...l,
              children: l.children.filter((c) =>
                permissionSet.has(PERMISSION_MAP[c.to])
              ),
            }
          : l
      );
  }, [permissionSet, user]);

  const canSeeSettings = permissionSet.has("SETTINGS_VIEW");

  if (loading) {
    return <SidebarSkeleton />;
  }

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
      {/* HEADER */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 1,
          py: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Avatar
            sx={{
              bgcolor: "primary.main",
              width: 36,
              height: 36,
              borderRadius: "12px",
            }}
          >
            <WhatsAppIcon/>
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

      {/* NAV */}
      <List sx={{ flex: 1 }}>
        {visibleLinks.map((l) => (
          <NavItem
            key={l.label}
            link={l}
            collapsed={collapsed}
            onNavigate={onNavigate}
            pathname={location.pathname}
          />
        ))}
      </List>

      {/* BOTTOM */}
      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 1.5 }} />

        <List>
          {canSeeSettings && (
            <ListItemButton
              component={NavLink}
              to="/settings"
              onClick={onNavigate}
              sx={{
                borderRadius: "14px",
                justifyContent: collapsed ? "center" : "flex-start",
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 40,
                  justifyContent: "center",
                }}
              >
                <SettingsRoundedIcon />
              </ListItemIcon>

              {!collapsed && <ListItemText primary="Settings" />}
            </ListItemButton>
          )}

          <Tooltip title="Logout">
            <ListItemButton
              onClick={onLogout}
              sx={{
                borderRadius: "14px",
                justifyContent: collapsed ? "center" : "flex-start",
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 0 : 40,
                  justifyContent: "center",
                  color: "#ef4444",
                }}
              >
                <LogoutRoundedIcon />
              </ListItemIcon>

              {!collapsed && (
                <ListItemText
                  primary="Logout"
                  primaryTypographyProps={{
                    fontWeight: 700,
                    color: "#ef4444",
                  }}
                />
              )}
            </ListItemButton>
          </Tooltip>
        </List>
      </Box>
    </Box>
  );
}