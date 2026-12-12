// src/pages/OrdersPage.jsx  (login ke andar, sidebar me "Orders" se open hoga)
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box, Typography, Tabs, Tab, Table, TableHead, TableRow, TableCell,
  TableBody, Button, Chip, Paper, Stack, Snackbar, Skeleton,
} from "@mui/material";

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

const STATUS_UI = {
  NEW: { label: "Pending", bg: "#fef3c7", color: "#b45309" },
  CONFIRMED: { label: "Accepted", bg: "#dbeafe", color: "#1d4ed8" },
  PROCESSING: { label: "Preparing", bg: "#e0e7ff", color: "#4338ca" },
  READY: { label: "Ready", bg: "#dcfce7", color: "#15803d" },
  SHIPPED: { label: "On the way", bg: "#dcfce7", color: "#15803d" },
  COMPLETED: { label: "Delivered", bg: "#f3f4f6", color: "#374151" },
  CANCELLED: { label: "Rejected", bg: "#fee2e2", color: "#b91c1c" },
};

const COLUMNS = ["Order ID", "Customer", "Table", "Items", "Total", "Status", "Action"];

// Pehli baar load hote waqt table ke andar placeholder rows
const SkeletonRows = ({ rows = 5 }) =>
  Array.from({ length: rows }, (_, r) => (
    <TableRow key={r}>
      <TableCell><Skeleton width={70} /></TableCell>
      <TableCell><Skeleton width={110} /><Skeleton width={90} height={16} /></TableCell>
      <TableCell><Skeleton width={30} /></TableCell>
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

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` };

  const load = useCallback(() => {
    const id = localStorage.getItem("businessId");
    fetch(`${API_URL}/orders${id ? `?businessId=${id}` : ""}`, { headers })
      .then((r) => r.json().then((d) => (r.ok ? d : Promise.reject(d))))
      .then((d) => setOrders(d.orders || []))
      .catch((e) => setToast(e?.message || "Orders load nahi ho paaye"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, []);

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
      setToast(res.ok ? "Order update ho gaya" : "Update fail ho gaya");
    } catch {
      setToast("Update fail ho gaya");
    }
    load();
  };

  const counts = useMemo(
    () => Object.fromEntries(TABS.map((t) => [t.key, orders.filter((o) => t.match(o.status)).length])),
    [orders]
  );
  const rows = orders.filter((o) => TABS.find((t) => t.key === tab).match(o.status));

  const actions = (o) => {
    switch (o.status) {
      case "NEW":
        return (
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="contained" color="success" onClick={() => setStatus(o.id, "CONFIRMED")}>Accept</Button>
            <Button size="small" variant="contained" color="error" onClick={() => setStatus(o.id, "CANCELLED")}>Reject</Button>
          </Stack>
        );
      case "CONFIRMED":
        return <Button size="small" variant="outlined" onClick={() => setStatus(o.id, "PROCESSING")}>Start preparing</Button>;
      case "PROCESSING":
        return <Button size="small" variant="outlined" onClick={() => setStatus(o.id, "READY")}>Mark ready</Button>;
      case "READY":
        return <Button size="small" variant="outlined" onClick={() => setStatus(o.id, "COMPLETED")}>Mark delivered</Button>;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ p: { xs: 1.5, md: 3 } }}>
      <Typography variant="h5" fontWeight={800} sx={{ mb: 2 }}>Orders</Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2 }}>
        {TABS.map((t) => (
          <Tab key={t.key} value={t.key} label={loading ? t.label : `${t.label} (${counts[t.key]})`} />
        ))}
      </Tabs>

      <Paper sx={{ overflowX: "auto", borderRadius: 3 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {COLUMNS.map((h) => (
                <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && <SkeletonRows />}
            {rows.map((o) => {
              const ui = STATUS_UI[o.status] || {};
              return (
                <TableRow key={o.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{o.orderNumber}</TableCell>
                  <TableCell>
                    {o.customerName || o.contact?.name}
                    <Typography variant="caption" display="block" color="text.secondary">{o.contact?.phone}</Typography>
                  </TableCell>
                  <TableCell>{o.tableNumber || "-"}</TableCell>
                  <TableCell>
                    {o.items.map((i) => <div key={i.id}>{i.productName} ({i.quantity})</div>)}
                  </TableCell>
                  <TableCell>₹{o.totalAmount}</TableCell>
                  <TableCell>
                    <Chip size="small" label={ui.label || o.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700 }} />
                  </TableCell>
                  <TableCell>{actions(o)}</TableCell>
                </TableRow>
              );
            })}
            {!loading && !rows.length && (
              <TableRow>
                <TableCell colSpan={COLUMNS.length} align="center" sx={{ py: 6, color: "text.secondary" }}>
                  Is tab me abhi koi order nahi hai.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast("")} message={toast} />
    </Box>
  );
}