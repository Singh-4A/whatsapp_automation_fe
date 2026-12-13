// src/pages/OrdersPage.jsx  (login ke andar, sidebar me "Orders" se open hoga)
import { useCallback, useEffect, useState } from "react";
import {
  Box, Typography, Tabs, Tab, Table, TableHead, TableRow, TableCell,
  TableBody, Button, Chip, Paper, Stack, Snackbar, Skeleton, Pagination,
  IconButton, Menu, MenuItem, Select, OutlinedInput, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Link, useMediaQuery,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import SearchIcon from "@mui/icons-material/Search";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import OrderDetailDrawer, { GREEN, STATUS_UI, NEXT_ACTIONS, formatPhone } from "../OrderDetailDrawer";
import useOrderSound from "../../hooks/useOrderSound";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"; // <-- apna backend URL
// Apne existing auth logic se replace karo:
const getToken = () => localStorage.getItem("token");

const TABS = [
  { key: "ALL", label: "All", match: () => true },
  { key: "PENDING", label: "Pending", match: (s) => s === "NEW" },
  { key: "PREPARING", label: "Preparing", match: (s) => ["CONFIRMED", "PROCESSING"].includes(s) },
  { key: "READY", label: "Ready", match: (s) => s === "READY" },
  { key: "DELIVERED", label: "Delivered", match: (s) => s === "COMPLETED" },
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

const COLUMNS = ["Order ID", "Customer", "Address", "Items", "Total", "Status", "Action"];

// Address column: lamba address 2 line me cut hoga, hover par poora dikhega
const AddressCell = ({ order }) => {
  const text = order.deliveryAddress || (order.tableNumber ? `Table ${order.tableNumber}` : "");
  const hasPin = order.deliveryLat != null && order.deliveryLng != null;
  return (
    <Box sx={{ minWidth: 160, maxWidth: 240 }}>
      {(text || !hasPin) && (
        <Typography variant="body2" title={text}
          sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>
          {text || "-"}
        </Typography>
      )}
      {hasPin && (
        <Link variant="body2" target="_blank" rel="noreferrer" sx={{ color: GREEN }}
          href={`https://maps.google.com/?q=${order.deliveryLat},${order.deliveryLng}`}>
          View on map
        </Link>
      )}
    </Box>
  );
};

// Pehli baar load hote waqt table ke andar placeholder rows
const SkeletonRows = ({ rows = 5 }) =>
  Array.from({ length: rows }, (_, r) => (
    <TableRow key={r}>
      <TableCell><Skeleton width={70} /></TableCell>
      <TableCell><Skeleton width={110} /><Skeleton width={90} height={16} /></TableCell>
      <TableCell><Skeleton width={150} /></TableCell>
      <TableCell><Skeleton width={160} /></TableCell>
      <TableCell><Skeleton width={50} /></TableCell>
      <TableCell><Skeleton variant="rounded" width={70} height={24} sx={{ borderRadius: 4 }} /></TableCell>
      <TableCell>
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={70} height={30} />
          <Skeleton variant="rounded" width={70} height={30} />
        </Stack>
      </TableCell>
    </TableRow>
  ));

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
  const wide = useMediaQuery("(min-width:1500px)");
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
      (!q || [o.orderNumber, o.customerName, o.contact?.name, o.contact?.phone, o.deliveryAddress]
        .some((v) => String(v || "").toLowerCase().includes(q)))
  );
  const rows = filtered.filter((o) => TABS.find((t) => t.key === tab).match(o.status));
  const pages = Math.max(Math.ceil(rows.length / PER_PAGE), 1);
  // delete/refresh ke baad page khali na reh jaye
  const safePage = Math.min(page, pages - 1);
  const start = safePage * PER_PAGE;
  const pageRows = rows.slice(start, start + PER_PAGE);

  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", bgcolor: "#f4f6fb", minHeight: "100%" }}>
      <Box sx={{ flex: 1, minWidth: 0, p: { xs: 1.5, md: 2.5 } }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { md: "center" }, mb: 2 }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center", flex: 1 }}>
            <Box sx={{ bgcolor: GREEN, color: "#fff", borderRadius: 2.5, width: 56, height: 56, display: "grid", placeItems: "center" }}>
              <ShoppingCartIcon fontSize="large" />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Orders</Typography>
          </Stack>
          <Select size="small" value={range} onChange={(e) => { setRange(e.target.value); setPage(0); }}
            startAdornment={<CalendarMonthOutlinedIcon fontSize="small" sx={{ mr: 1 }} />}
            sx={{ bgcolor: "#fff", borderRadius: 2.5, minWidth: 170 }}>
            {Object.entries(RANGES).map(([k, label]) => <MenuItem key={k} value={k}>{label}</MenuItem>)}
          </Select>
          <OutlinedInput size="small" placeholder="Search orders..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            startAdornment={<InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>}
            sx={{ bgcolor: "#fff", borderRadius: 2.5, width: { md: 290 } }} />
        </Stack>

        <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0); }} variant="scrollable" scrollButtons="auto"
          sx={{ mb: 1.5, "& .MuiTab-root": { textTransform: "none", fontWeight: 600, fontSize: 16 },
            "& .Mui-selected": { color: `${GREEN} !important`, fontWeight: 800 },
            "& .MuiTabs-indicator": { bgcolor: GREEN, height: 3 } }}>
          {TABS.map((t) => (
            <Tab key={t.key} value={t.key}
              label={loading ? t.label : `${t.label} (${filtered.filter((o) => t.match(o.status)).length})`} />
          ))}
        </Tabs>

        <Paper elevation={0} sx={{ borderRadius: 3, overflow: "hidden", border: "1px solid #eaecf0" }}>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small" sx={{ "& td": { py: 1.25 }, "& th": { py: 2, fontWeight: 800 } }}>
              <TableHead>
                <TableRow>{COLUMNS.map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {loading && <SkeletonRows />}
                {pageRows.map((o) => {
                  const ui = STATUS_UI[o.status] || {};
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
                      <TableCell><AddressCell order={o} /></TableCell>
                      <TableCell>{o.items.map((i) => <div key={i.id}>{i.productName} ({i.quantity})</div>)}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>₹{o.totalAmount}</TableCell>
                      <TableCell>
                        <Chip size="small" label={ui.label || o.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700, px: 0.5 }} />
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
                    <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6, color: "text.secondary" }}>
                      No orders found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between", alignItems: "center", px: 2.5, py: 1.5 }}>
            <Typography variant="body2">
              Showing {rows.length ? start + 1 : 0}–{start + pageRows.length} of {rows.length} orders
            </Typography>
            <Pagination shape="rounded" variant="outlined" count={pages} page={safePage + 1}
              onChange={(_, p) => setPage(p - 1)}
              sx={{ "& .Mui-selected": { bgcolor: `${GREEN} !important`, color: "#fff", borderColor: GREEN } }} />
          </Stack>
        </Paper>
      </Box>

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