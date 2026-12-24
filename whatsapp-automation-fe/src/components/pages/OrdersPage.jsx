// src/pages/OrdersPage.jsx  (login ke andar, sidebar me "Orders" se open hoga)
import { useCallback, useEffect, useState } from "react";
import {
  Box, Typography, Tabs, Tab, Table, TableHead, TableRow, TableCell,
  TableBody, Button, Chip, Paper, Stack, Snackbar, Skeleton, Pagination,
  IconButton, Menu, MenuItem, Select, OutlinedInput, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Link, useMediaQuery,
  Avatar, Badge, ButtonBase, Fab,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RefreshIcon from "@mui/icons-material/Refresh";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import SoupKitchenIcon from "@mui/icons-material/SoupKitchen";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeliveryDiningIcon from "@mui/icons-material/DeliveryDining";
import TableRestaurantIcon from "@mui/icons-material/TableRestaurant";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ListAltIcon from "@mui/icons-material/ListAlt";
import OrderDetailDrawer, { GREEN, isShop, STATUS_UI, NEXT_ACTIONS, formatPhone } from "../OrderDetailDrawer";
import useOrderSound from "../../hooks/useOrderSound";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"; // <-- apna backend URL
// Apne existing auth logic se replace karo:
const getToken = () => localStorage.getItem("token");

// Business ka naam aur type backend se lao
function useBusiness(businessId) {
  const [name, setName] = useState(localStorage.getItem("businessName") || "");

  useEffect(() => {
    if (!businessId) return;
    fetch(`${API_URL}/public/menu/${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ business }) => {
        localStorage.setItem("businessName", business.name);
        localStorage.setItem("businessType", business.businessType || "");
        setName(business.name);
      })
      .catch(() => {});
  }, [businessId]);

  return name;
}

const TABS = [
  { key: "ALL", label: "All", icon: <ListAltIcon />, match: () => true },
  { key: "PENDING", label: "Pending", icon: <PendingActionsIcon />, match: (s) => s === "NEW" },
  { key: "PREPARING", get label() { return isShop() ? "Packing" : "Preparing"; }, get icon() { return isShop() ? <Inventory2Icon /> : <SoupKitchenIcon />; }, match: (s) => ["CONFIRMED", "PROCESSING"].includes(s) },
  { key: "READY", label: "Ready", icon: <CheckCircleIcon />, match: (s) => s === "READY" },
  { key: "DELIVERED", label: "Delivered", icon: <DeliveryDiningIcon />, match: (s) => s === "COMPLETED" },
];

// ---------- Fertilizer business ke labels ----------
const isFertilizer = () => localStorage.getItem("businessType") === "FERTILIZER";

const FERT_STATUS = {
  NEW:        { label: "🟡 Pending",          hi: "नया ऑर्डर आया है",            bg: "#fef3c7", color: "#b45309" },
  CONFIRMED:  { label: "🔵 Confirmed",        hi: "दुकानदार ने ऑर्डर स्वीकार किया", bg: "#dbeafe", color: "#1d4ed8" },
  PROCESSING: { label: "🟣 Processing",       hi: "ऑर्डर तैयार हो रहा है",         bg: "#f3e8ff", color: "#7e22ce" },
  READY:      { label: "🟠 Ready",            hi: "ऑर्डर तैयार है",               bg: "#ffedd5", color: "#c2410c" },
  SHIPPED:    { label: "🚚 Out for Delivery", hi: "डिलीवरी के लिए निकल गया",       bg: "#cffafe", color: "#0e7490" },
  COMPLETED:  { label: "🟢 Delivered",        hi: "ग्राहक को मिल गया",            bg: "#dcfce7", color: "#15803d" },
  CANCELLED:  { label: "🔴 Cancelled",        hi: "ऑर्डर रद्द हो गया",             bg: "#fee2e2", color: "#b91c1c" },
};

const getUi = (status) => (isFertilizer() ? FERT_STATUS[status] : STATUS_UI[status]) || {};

const statusTab = (key, label, status, icon) => ({ key, label, icon, match: (s) => s === status });

const FERT_TABS = [
  TABS[0],
  statusTab("PENDING", "Pending", "NEW", <PendingActionsIcon />),
  statusTab("CONFIRMED", "Confirmed", "CONFIRMED", <CheckCircleIcon />),
  statusTab("PROCESSING", "Processing", "PROCESSING", <Inventory2Icon />),
  statusTab("READY", "Ready", "READY", <CheckCircleIcon />),
  statusTab("SHIPPED", "Out for Delivery", "SHIPPED", <DeliveryDiningIcon />),
  statusTab("DELIVERED", "Delivered", "COMPLETED", <CheckCircleIcon />),
  statusTab("CANCELLED", "Cancelled", "CANCELLED", <ListAltIcon />),
];

const RANGES = { ALL: "All Orders", TODAY: "Today", WEEK: "Last 7 days", MONTH: "Last 30 days" };
const PER_PAGE = 10;

const inRange = (date, range) => {
  if (range === "ALL") return true;
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - { TODAY: 0, WEEK: 6, MONTH: 29 }[range]);
  return new Date(date) >= from;
};

// Aaj ka order ho to time, warna date
const shortTime = (date) => {
  const d = new Date(date);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const isRestaurant = () => localStorage.getItem("businessType") === "RESTAURANT";

// Table column sirf restaurant me dikhega
const getColumns = () =>
  ["Order ID", "Customer", ...(isRestaurant() ? ["Table"] : []), "Address", "Items", "Total", "Status", "Action"];

// Menu page dine-in order ko "Dine-in - Table 5" address me bhejta hai, yahan use alag karte hain
const splitPlace = (order) => {
  const raw = String(order.deliveryAddress || "").trim();
  const dineIn = raw.match(/^Dine-in\s*-\s*Table\s*(.+)$/i);
  if (dineIn) return { table: dineIn[1], address: "" };
  return { table: order.tableNumber ? String(order.tableNumber) : "", address: raw };
};

const Dash = () => <Typography variant="body2" sx={{ color: "#a0a7b8" }}>—</Typography>;

const TableBadge = ({ table }) => (
  <Chip size="small" icon={<TableRestaurantIcon />} label={`Table ${table}`}
    sx={{ bgcolor: "#eef2ff", color: "#3730a3", fontWeight: 800, "& .MuiChip-icon": { color: "#3730a3" } }} />
);

// Address column: lamba address 2 line me cut hoga, hover par poora dikhega
const AddressCell = ({ order }) => {
  const { table, address } = splitPlace(order);
  const hasPin = order.deliveryLat != null && order.deliveryLng != null;

  if (!address && !hasPin) {
    if (!table) return <Dash />;
    // Restaurant me table alag column me hai, to yahan sirf "Dine-in"
    return isRestaurant()
      ? <Typography variant="body2" sx={{ color: "text.secondary" }}>Dine-in</Typography>
      : <TableBadge table={table} />;
  }

  return (
    <Box sx={{ minWidth: 180, maxWidth: 260 }}>
      {address && (
        <Typography variant="body2" title={address}
          sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>
          {address}
        </Typography>
      )}
      {hasPin && (
        <Link variant="body2" underline="hover" target="_blank" rel="noreferrer"
          sx={{ color: GREEN, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 0.3, mt: 0.25 }}
          href={`https://maps.google.com/?q=${order.deliveryLat},${order.deliveryLng}`}>
          <LocationOnOutlinedIcon sx={{ fontSize: 16 }} /> View on map
        </Link>
      )}
    </Box>
  );
};

// Pehli baar load hote waqt table ke andar placeholder rows
const SkeletonRows = ({ rows = 5 }) =>
  Array.from({ length: rows }, (_, r) => (
    <TableRow key={r}>
      {getColumns().map((h) => (
        <TableCell key={h}><Skeleton width={h === "Items" || h === "Address" ? 140 : 70} /></TableCell>
      ))}
    </TableRow>
  ));

const StatCard = ({ icon, label, value, bg, color }) => (
  <Box sx={{ flex: 1, minWidth: 0, bgcolor: bg, borderRadius: 3, py: 1.25, px: 0.5, textAlign: "center" }}>
    <Box sx={{ color, "& svg": { fontSize: 30 } }}>{icon}</Box>
    <Typography noWrap sx={{ fontSize: 12.5, color: "#1f2a44" }}>{label}</Typography>
    <Typography noWrap sx={{ fontSize: 18, fontWeight: 800, color: "#111a36" }}>{value}</Typography>
  </Box>
);

const OrderCard = ({ order, selected, onOpen, onMore }) => {
  const ui = getUi(order.status);
  const name = order.customerName || order.contact?.name || "Customer";
  const isNew = order.status === "NEW";
  const { table, address } = splitPlace(order);
  return (
    <Box sx={{ position: "relative", mb: 1 }}>
      <ButtonBase onClick={onOpen}
        sx={{ width: "100%", textAlign: "left", gap: 1.5, p: 1.5, pr: 5, borderRadius: 4, border: "1px solid",
          borderColor: isNew || selected ? "#cdeed9" : "#eef0f6", bgcolor: isNew || selected ? "#e6f9ee" : "#fff" }}>
        <Avatar sx={{ width: 54, height: 54, bgcolor: "#e0e5f6", color: "#33457a", fontWeight: 800 }}>
          {name.trim().charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 800, color: "#111a36" }}>{name}</Typography>
          <Typography noWrap variant="body2" sx={{ color: "#58617a" }}>
            {order.items.map((i) => `${i.productName} (${i.quantity})`).join(", ")}
          </Typography>
          <Typography noWrap variant="caption" sx={{ color: "#8089a0" }}>
            {order.orderNumber} · ₹{order.totalAmount}
          </Typography>
          {table ? (
            <Box sx={{ mt: 0.5 }}><TableBadge table={table} /></Box>
          ) : address ? (
            <Typography noWrap variant="caption" sx={{ display: "block", color: "#58617a" }}>📍 {address}</Typography>
          ) : null}
        </Box>
        <Stack spacing={0.75} sx={{ alignItems: "flex-end", flexShrink: 0 }}>
          <Typography variant="caption" sx={{ color: "#58617a" }}>{shortTime(order.createdAt)}</Typography>
          <Chip size="small" label={ui.label || order.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700 }} />
        </Stack>
      </ButtonBase>
      <IconButton size="small" aria-label={`More actions for ${order.orderNumber}`} onClick={onMore}
        sx={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)" }}>
        <MoreVertIcon fontSize="small" />
      </IconButton>
    </Box>
  );
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [toast, setToast] = useState("");
  const [openId, setOpenId] = useState(null);
  const [page, setPage] = useState(0);
  const [range, setRange] = useState("ALL");
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(null); // { el, order }
  const [filterEl, setFilterEl] = useState(null);
  const wide = useMediaQuery("(min-width:1500px)");
  const isMobile = useMediaQuery("(max-width:899.95px)", { noSsr: true });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const businessName =
    useBusiness(localStorage.getItem("businessId") || orders[0]?.businessId) || "My Business";

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` };
  const checkNewOrder = useOrderSound("/notification.mp3");

  const load = useCallback(() => {
    const id = localStorage.getItem("businessId");
    fetch(`${API_URL}/orders${id ? `?businessId=${id}` : ""}`, { headers })
      .then((r) => r.json().then((d) => (r.ok ? d : Promise.reject(d))))
      .then((d) => {
        const list = d.orders || [];
        setOrders(list);
        checkNewOrder(list); // naya order hua to sound bajega
      })
      .catch((e) => setToast(e?.message || "Couldn't load orders"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, [checkNewOrder]);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000); // 10 sec live refresh
    return () => clearInterval(t);
  }, [load]);

  const setStatus = async (id, status) => {
    try {
      const res = await fetch(`${API_URL}/orders/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
      });
      const body = await res.json().catch(() => ({}));
      setToast(res.ok ? "Order updated" : body.message || "Update failed");
    } catch {
      setToast("Update failed");
    }
    load();
  };

  const deleteOrder = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`${API_URL}/orders/${toDelete.id}`, { method: "DELETE", headers });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setOrders((list) => list.filter((o) => o.id !== toDelete.id));
        if (openId === toDelete.id) setOpenId(null);
      }
      setToast(res.ok ? "Order deleted" : body.message || "Delete failed");
    } catch {
      setToast("Delete failed");
    }
    setDeleting(false);
    setToDelete(null);
    load();
  };

  const q = search.trim().toLowerCase().replace(/^\+/, "");
  const filtered = orders.filter(
    (o) =>
      inRange(o.createdAt, range) &&
      (!q || [o.orderNumber, o.customerName, o.contact?.name, o.contact?.phone, o.deliveryAddress, o.tableNumber]
        .some((v) => String(v || "").toLowerCase().includes(q)))
  );
  const tabs = isFertilizer() ? FERT_TABS : TABS;
  const findTab = (key) => tabs.find((t) => t.key === key) || tabs[0];
  const rows = filtered.filter((o) => findTab(tab).match(o.status));
  const pages = Math.max(Math.ceil(rows.length / PER_PAGE), 1);
  // delete/refresh ke baad page khali na reh jaye
  const safePage = Math.min(page, pages - 1);
  const start = safePage * PER_PAGE;
  const pageRows = rows.slice(start, start + PER_PAGE);

  const countOf = (key) => filtered.filter((o) => findTab(key).match(o.status)).length;
  // Mobile ka teesra stat card
  const midTab = findTab(isFertilizer() ? "PROCESSING" : "PREPARING");
  const sales = filtered
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const pendingCount = orders.filter((o) => o.status === "NEW").length;

  const mobileView = (
    <Box sx={{ position: "fixed", inset: 0, zIndex: 1150, display: "flex", flexDirection: "column", bgcolor: GREEN }}>
      {/* Green header */}
      <Stack direction="row" spacing={1.5}
        sx={{ alignItems: "center", color: "#fff", px: 2, pt: "calc(14px + env(safe-area-inset-top))", pb: 1.75 }}>
        <Avatar sx={{ width: 52, height: 52, bgcolor: "#0a9d4c" }}><WhatsAppIcon sx={{ fontSize: 34 }} /></Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* lamba naam 2 line me dikhega */}
          <Typography sx={{ fontWeight: 800, fontSize: 17, lineHeight: 1.25, display: "-webkit-box",
            WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {businessName}
          </Typography>
          <Typography noWrap variant="body2" sx={{ opacity: 0.9 }}>WhatsApp Automation</Typography>
        </Box>
        <IconButton aria-label="Pending orders" sx={{ color: "#fff" }}
          onClick={() => { setTab("PENDING"); setPage(0); }}>
          <Badge badgeContent={pendingCount} color="error"><NotificationsNoneIcon sx={{ fontSize: 30 }} /></Badge>
        </IconButton>
        <Avatar sx={{ bgcolor: "#fff", color: GREEN, fontWeight: 900 }}>{businessName.charAt(0).toUpperCase()}</Avatar>
      </Stack>

      {/* White sheet */}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", bgcolor: "#f8f9fd", borderRadius: "24px 24px 0 0", px: 1.5, pt: 1.5, pb: 11 }}>
        <Stack direction="row" spacing={1}>
          <StatCard icon={<ShoppingCartIcon />} label="Orders" value={filtered.length} bg="#e3f7f1" color={GREEN} />
          <StatCard icon={<PendingActionsIcon />} label="Pending" value={countOf("PENDING")} bg="#fff1e4" color="#f57c00" />
          <StatCard icon={midTab.icon} label={midTab.label} value={countOf(midTab.key)} bg="#f3ebfd" color="#8b3fe0" />
          <StatCard icon={<CurrencyRupeeIcon />} label="Sales" bg="#e8f0fe" color="#0b57e3"
            value={new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(sales)} />
        </Stack>

        <Stack direction="row" spacing={1} sx={{ my: 1.5 }}>
          <OutlinedInput size="small" fullWidth placeholder="Search by name or mobile..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            startAdornment={<InputAdornment position="start"><SearchIcon /></InputAdornment>}
            sx={{ bgcolor: "#fff", borderRadius: 6, height: 46 }} />
          <Button startIcon={<FilterAltIcon />} onClick={(e) => setFilterEl(e.currentTarget)}
            sx={{ flexShrink: 0, textTransform: "none", fontWeight: 700, color: "#111a36", bgcolor: "#fff",
              border: "1px solid #e3e6f0", borderRadius: 6, px: 2 }}>
            {range === "ALL" ? "Filter" : RANGES[range]}
          </Button>
        </Stack>

        {loading && Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={82} sx={{ mb: 1, borderRadius: 4 }} />
        ))}
        {pageRows.map((o) => (
          <OrderCard key={o.id} order={o} selected={openId === o.id} onOpen={() => setOpenId(o.id)}
            onMore={(e) => setMenu({ el: e.currentTarget, order: o })} />
        ))}
        {!loading && !rows.length && (
          <Typography align="center" sx={{ py: 6, color: "text.secondary" }}>No orders found.</Typography>
        )}
        {pages > 1 && (
          <Stack sx={{ alignItems: "center", pt: 1 }}>
            <Pagination size="small" count={pages} page={safePage + 1} onChange={(_, p) => setPage(p - 1)}
              sx={{ "& .Mui-selected": { bgcolor: `${GREEN} !important`, color: "#fff" } }} />
          </Stack>
        )}
      </Box>

      <Fab aria-label="Refresh orders" onClick={load}
        sx={{ position: "absolute", right: 18, bottom: "calc(86px + env(safe-area-inset-bottom))",
          bgcolor: GREEN, color: "#fff", "&:hover": { bgcolor: "#056b34" } }}>
        <RefreshIcon />
      </Fab>

      {/* Bottom navigation (zyada tabs hon to side me scroll hoga) */}
      <Stack direction="row" sx={{ overflowX: "auto", flexShrink: 0, bgcolor: "#fff", borderRadius: "22px 22px 0 0",
        boxShadow: "0 -4px 16px rgba(20,30,70,.08)", pb: "env(safe-area-inset-bottom)" }}>
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <ButtonBase key={t.key} aria-pressed={active} onClick={() => { setTab(t.key); setPage(0); }}
              sx={{ flex: "1 0 72px", flexDirection: "column", py: 1, px: 0.5, color: active ? GREEN : "#737d99" }}>
              <Badge badgeContent={loading ? 0 : countOf(t.key)}
                sx={{ "& .MuiBadge-badge": { bgcolor: active ? GREEN : "#e3e6f0", color: active ? "#fff" : "#111a36", fontWeight: 700 } }}>
                {t.icon}
              </Badge>
              <Typography noWrap sx={{ fontSize: 12, fontWeight: active ? 800 : 500 }}>{t.label}</Typography>
              <Box sx={{ width: 36, height: 3, borderRadius: 2, mt: 0.25, bgcolor: active ? GREEN : "transparent" }} />
            </ButtonBase>
          );
        })}
      </Stack>

      <Menu anchorEl={filterEl} open={!!filterEl} onClose={() => setFilterEl(null)}>
        {Object.entries(RANGES).map(([k, label]) => (
          <MenuItem key={k} selected={range === k} onClick={() => { setRange(k); setPage(0); setFilterEl(null); }}>{label}</MenuItem>
        ))}
      </Menu>
    </Box>
  );

  const desktopView = (
    <Box sx={{ flex: 1, minWidth: 0, p: 2.5 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", flex: 1 }}>
          <Box sx={{ bgcolor: GREEN, color: "#fff", borderRadius: 2.5, width: 56, height: 56, display: "grid", placeItems: "center" }}>
            <ShoppingCartIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Orders</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>{businessName}</Typography>
          </Box>
        </Stack>
        <Select size="small" value={range} onChange={(e) => { setRange(e.target.value); setPage(0); }}
          startAdornment={<CalendarMonthOutlinedIcon fontSize="small" sx={{ mr: 1 }} />}
          sx={{ bgcolor: "#fff", borderRadius: 2.5, minWidth: 170 }}>
          {Object.entries(RANGES).map(([k, label]) => <MenuItem key={k} value={k}>{label}</MenuItem>)}
        </Select>
        <OutlinedInput size="small" placeholder="Search orders..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          startAdornment={<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>}
          sx={{ bgcolor: "#fff", borderRadius: 2.5, width: 290 }} />
      </Stack>

      <Tabs value={findTab(tab).key} onChange={(_, v) => { setTab(v); setPage(0); }} variant="scrollable" scrollButtons="auto"
        sx={{ mb: 1.5, "& .MuiTab-root": { textTransform: "none", fontWeight: 600, fontSize: 16 },
          "& .Mui-selected": { color: `${GREEN} !important`, fontWeight: 800 },
          "& .MuiTabs-indicator": { bgcolor: GREEN, height: 3 } }}>
        {tabs.map((t) => (
          <Tab key={t.key} value={t.key} label={loading ? t.label : `${t.label} (${countOf(t.key)})`} />
        ))}
      </Tabs>

      <Paper elevation={0} sx={{ borderRadius: "16px", overflow: "hidden", border: "1px solid #e4e7ee" }}>
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{
            "& td": { py: 1.5, px: 2, verticalAlign: "middle" },
            "& th": { py: 1.5, px: 2, fontWeight: 800, fontSize: 12, color: "#58617a", bgcolor: "#f8f9fc",
              textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap" },
          }}>
            <TableHead>
              <TableRow>{getColumns().map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {loading && <SkeletonRows />}
              {pageRows.map((o) => {
                const ui = getUi(o.status);
                const { table } = splitPlace(o);
                return (
                  <TableRow key={o.id} hover selected={openId === o.id}>
                    <TableCell>
                      <Button size="small" variant="outlined" endIcon={<ChevronRightIcon />} onClick={() => setOpenId(o.id)}
                        sx={{ fontWeight: 800, whiteSpace: "nowrap", borderRadius: 5, color: GREEN, borderColor: "#b7e4c9", bgcolor: "#eefaf3" }}>
                        {o.orderNumber}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }}>{o.customerName || o.contact?.name}</Typography>
                      <Typography variant="body2" sx={{ color: "text.secondary" }}>{formatPhone(o.contact?.phone)}</Typography>
                    </TableCell>
                    {isRestaurant() && (
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{table ? <TableBadge table={table} /> : <Dash />}</TableCell>
                    )}
                    <TableCell><AddressCell order={o} /></TableCell>
                    <TableCell>{o.items.map((i) => <div key={i.id}>{i.productName} ({i.quantity})</div>)}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>₹{o.totalAmount}</TableCell>
                    <TableCell>
                      <Chip size="small" label={ui.label || o.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700, px: 0.5 }} />
                      {ui.hi && (
                        <Typography variant="caption" sx={{ display: "block", mt: 0.25, color: "text.secondary" }}>{ui.hi}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Button size="small" color="inherit" startIcon={<VisibilityOutlinedIcon />} onClick={() => setOpenId(o.id)}
                          sx={{ textTransform: "none", fontWeight: 700, bgcolor: "#f3f4f8", borderRadius: 5, px: 1.5 }}>
                          View
                        </Button>
                        <IconButton size="small" aria-label={`More actions for ${o.orderNumber}`}
                          onClick={(e) => setMenu({ el: e.currentTarget, order: o })}>
                          <MoreVertIcon />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!loading && !rows.length && (
                <TableRow>
                  <TableCell colSpan={getColumns().length} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No orders found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "center", px: 2.5, py: 1.5 }}>
          <Typography variant="body2">
            Showing {rows.length ? start + 1 : 0}–{start + pageRows.length} of {rows.length} orders
          </Typography>
          <Pagination shape="rounded" variant="outlined" count={pages} page={safePage + 1}
            onChange={(_, p) => setPage(p - 1)}
            sx={{ "& .Mui-selected": { bgcolor: `${GREEN} !important`, color: "#fff", borderColor: GREEN } }} />
        </Stack>
      </Paper>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", bgcolor: "#f4f6fb", minHeight: "100%" }}>
      {isMobile ? mobileView : desktopView}

      <OrderDetailDrawer inline={wide} orderId={openId} onClose={() => setOpenId(null)} onStatus={setStatus} />

      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        {(NEXT_ACTIONS[menu?.order.status] || []).map(([status, label]) => (
          <MenuItem key={status} onClick={() => { setStatus(menu.order.id, status); setMenu(null); }}>{label}</MenuItem>
        ))}
        <MenuItem sx={{ color: "error.main" }} onClick={() => { setToDelete(menu.order); setMenu(null); }}>Delete order</MenuItem>
      </Menu>

      <Dialog open={!!toDelete} onClose={() => !deleting && setToDelete(null)}>
        <DialogTitle>Delete order {toDelete?.orderNumber}?</DialogTitle>
        <DialogContent>
          The order, its items, payment record and rating will be permanently removed. This cannot be undone.
          The customer will not be notified.
        </DialogContent>
        <DialogActions>
          <Button disabled={deleting} onClick={() => setToDelete(null)}>Cancel</Button>
          <Button color="error" variant="contained" disabled={deleting} onClick={deleteOrder}>Delete</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast("")} message={toast} />
    </Box>
  );
}