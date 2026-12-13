import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, Avatar, Box, Button, Chip, Drawer, IconButton, Link, Menu, MenuItem,
  OutlinedInput, Rating, Stack, Tab, Tabs, Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LocalMallOutlinedIcon from "@mui/icons-material/LocalMallOutlined";
import PersonIcon from "@mui/icons-material/Person";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import ForumIcon from "@mui/icons-material/Forum";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SendIcon from "@mui/icons-material/Send";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import useOrderSound from "../hooks/useOrderSound";
// import useOrderSound from "./hooks/useOrderSound";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
export const GREEN = "#078a43";

export const STATUS_UI = {
  NEW: { label: "Pending", bg: "#fef3c7", color: "#b45309" },
  CONFIRMED: { label: "Accepted", bg: "#dbe6ff", color: "#1d3fd8" },
  PROCESSING: { label: "Preparing", bg: "#f0ddff", color: "#7e22ce" },
  READY: { label: "Ready", bg: "#dcfce7", color: "#15803d" },
  SHIPPED: { label: "On the way", bg: "#ffedd5", color: "#c2410c" },
  COMPLETED: { label: "Delivered", bg: "#eceef1", color: "#374151" },
  CANCELLED: { label: "Rejected", bg: "#fee2e2", color: "#b91c1c" },
};

export const NEXT_ACTIONS = {
  NEW: [["CONFIRMED", "Accept order"], ["CANCELLED", "Reject order"]],
  CONFIRMED: [["PROCESSING", "Start preparing"]],
  PROCESSING: [["READY", "Mark ready"]],
  READY: [["COMPLETED", "Mark delivered"]],
  SHIPPED: [["COMPLETED", "Mark delivered"]],
};

export const formatPhone = (p) => (p ? `+${String(p).replace(/^\+/, "")}` : "");

const PAY_COLOR = { PAID: "success", FAILED: "error", PENDING: "warning" };

const escapeHtml = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function printInvoice(o) {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return false;
  const rows = o.items
    .map((i) => `<tr><td>${escapeHtml(i.productName)} x ${i.quantity}</td><td align="right">₹${i.quantity * i.price}</td></tr>`)
    .join("");
  w.document.write(`<title>Invoice ${escapeHtml(o.orderNumber)}</title>
    <body style="font-family:sans-serif;padding:16px">
    <h2>Invoice ${escapeHtml(o.orderNumber)}</h2>
    <p>${new Date(o.createdAt).toLocaleString("en-IN")}<br>
    ${escapeHtml(o.customerName || o.contact?.name)}<br>${escapeHtml(formatPhone(o.contact?.phone))}<br>
    ${escapeHtml(o.deliveryAddress || (o.tableNumber ? `Table ${o.tableNumber}` : ""))}</p>
    <table width="100%" cellpadding="4">${rows}
    <tr><td><b>Total</b></td><td align="right"><b>₹${o.totalAmount}</b></td></tr></table>
    <p>Payment: ${escapeHtml(o.paymentStatus)} ${escapeHtml(o.paymentMethod)}</p></body>`);
  w.document.close();
  w.focus();
  w.print();
  return true;
}

// WhatsApp ka *bold* dikhane ke liye
const formatText = (t) =>
  String(t).split(/(\*[^*\n]+\*)/g).map((part, i) =>
    /^\*[^*\n]+\*$/.test(part) ? <b key={i}>{part.slice(1, -1)}</b> : part
  );

const InfoBlock = ({ icon, title, children }) => (
  <Stack direction="row" spacing={1} sx={{ flex: 1, minWidth: 0 }}>
    <Box sx={{ color: GREEN }}>{icon}</Box>
    <Box>
      <Typography variant="caption" sx={{ color: GREEN, fontWeight: 700 }}>{title}</Typography>
      <Typography variant="body2" component="div">{children}</Typography>
    </Box>
  </Stack>
);

// inline=true: bade screen par table ke bagal me, warna upar se drawer
export default function OrderDetailDrawer({ orderId, onClose, onStatus, inline }) {
  const [data, setData] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [view, setView] = useState("chat");
  const [anchor, setAnchor] = useState(null);
  const checkNewMessage = useOrderSound("/notification.mp3");
  const chatRef = useRef(null);
  const currentId = useRef(orderId);
  currentId.current = orderId;

  const request = useCallback(async (path, options) => {
    const res = await fetch(`${API_URL}/orders/${orderId}/${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.message || "Request failed");
    return body;
  }, [orderId]);

  const load = useCallback(() => {
    if (!orderId) return;
    request("panel")
      .then((d) => {
        if (currentId.current !== orderId) return;
        setData(d);
        // sirf customer ke messages par sound
        const incoming = d.messages.filter((m) => m.direction === "INBOUND");
        checkNewMessage(incoming, orderId);
      })
      .catch((e) => { if (currentId.current === orderId) setError(e.message); });
  }, [orderId, request, checkNewMessage]);

  useEffect(() => {
    setData(null);
    setText("");
    setError("");
    setView("chat");
    setAnchor(null);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const count = data?.messages.length;
  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, view]);

  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await request("message", { method: "POST", body: JSON.stringify({ text }) });
      setText("");
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  };

  const resumeBot = () =>
    request("resume-bot", { method: "POST" }).then(load).catch((e) => setError(e.message));

  const changeStatus = async (status) => {
    setAnchor(null);
    await onStatus(orderId, status);
    load();
  };

  const o = data?.order;
  const ui = STATUS_UI[o?.status] || {};
  const actions = NEXT_ACTIONS[o?.status] || [];
  const hasPin = o?.deliveryLat != null && o?.deliveryLng != null;
  const rating = o?.reviews?.[o.reviews.length - 1]?.rating;

  // WhatsApp online status nahi deta, isliye customer ka aakhri message dikhate hain
  const lastIn = data?.messages.filter((m) => m.direction === "INBOUND").at(-1);
  const mins = lastIn ? Math.floor((Date.now() - new Date(lastIn.createdAt)) / 60000) : null;
  const windowOpen = mins !== null && mins < 24 * 60;
  const lastText =
    mins === null ? "No messages yet"
    : mins < 1 ? "Messaged just now"
    : mins < 60 ? `Messaged ${mins} min ago`
    : mins < 1440 ? `Messaged ${Math.floor(mins / 60)} hr ago`
    : `Messaged ${Math.floor(mins / 1440)} days ago`;

  const content = (
    <Stack sx={{ height: "100%", bgcolor: "#fff" }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", bgcolor: GREEN, color: "#fff", px: 2.5, py: 1.5 }}>
        <Avatar sx={{ bgcolor: "rgba(255,255,255,.25)", width: 36, height: 36 }}><LocalMallOutlinedIcon /></Avatar>
        <Typography variant="h6" sx={{ fontWeight: 800, flex: 1 }}>{o ? `Order ${o.orderNumber}` : "Loading..."}</Typography>
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: "#fff" }}><CloseIcon /></IconButton>
      </Stack>

      {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}

      {o && (
        <>
          <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflowY: "auto" }}>
            <Box sx={{ px: 2.5, pt: 2 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
                <Avatar sx={{ width: 56, height: 56, bgcolor: "#e3e9fb", color: "#1e3a8a" }}><PersonIcon fontSize="large" /></Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 18 }}>{o.customerName || o.contact?.name || "Customer"}</Typography>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                    <PhoneOutlinedIcon sx={{ fontSize: 16 }} />
                    <Typography variant="body2">{formatPhone(o.contact?.phone)}</Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: windowOpen ? GREEN : "text.secondary", fontWeight: 700 }}>
                    ● {lastText} · {windowOpen ? "Reply window open" : "Template required"}
                  </Typography>
                </Box>
                <Chip label={ui.label || o.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700 }} />
              </Stack>

              <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, p: 1.5, bgcolor: "#ecfaf1", borderRadius: 2 }}>
                <InfoBlock icon={<LocationOnOutlinedIcon />} title="Address">
                  {o.deliveryAddress || (o.tableNumber ? `Table ${o.tableNumber}` : "-")}
                  {hasPin && (
                    <Link target="_blank" rel="noreferrer" sx={{ display: "block", color: GREEN }}
                      href={`https://maps.google.com/?q=${o.deliveryLat},${o.deliveryLng}`}>
                      View on map
                    </Link>
                  )}
                </InfoBlock>
                <Box sx={{ borderLeft: "1px solid #cfe8d9" }} />
                <InfoBlock icon={<CalendarMonthOutlinedIcon />} title="Order Time">
                  {new Date(o.createdAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                  <br />
                  {new Date(o.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </InfoBlock>
              </Stack>

              <Box sx={{ mt: 1.5, p: 1.75, border: "1px solid #e5e7eb", borderRadius: 2 }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pb: 1, borderBottom: "1px solid #e5e7eb" }}>
                  <ReceiptLongOutlinedIcon />
                  <Typography sx={{ fontWeight: 800 }}>Items</Typography>
                </Stack>
                <Box sx={{ py: 1, borderBottom: "1px solid #e5e7eb" }}>
                  {o.items.map((i) => (
                    <Stack key={i.id} direction="row" spacing={2} sx={{ justifyContent: "space-between" }}>
                      <Typography>{i.productName} x {i.quantity}</Typography>
                      <Typography>₹{i.quantity * i.price}</Typography>
                    </Stack>
                  ))}
                </Box>
                <Typography sx={{ color: GREEN, fontWeight: 800, fontSize: 20, my: 1 }}>Total: ₹{o.totalAmount}</Typography>
                <Stack direction="row" spacing={1.5}>
                  <Button fullWidth variant="contained" disabled={!actions.length} onClick={(e) => setAnchor(e.currentTarget)}
                    startIcon={<AutorenewIcon />} endIcon={<KeyboardArrowDownIcon />}
                    sx={{ textTransform: "none", whiteSpace: "nowrap", fontWeight: 700, bgcolor: "#ee6c0a", "&:hover": { bgcolor: "#d45f07" } }}>
                    Update Status
                  </Button>
                  <Button fullWidth variant="outlined" color="inherit" startIcon={<PrintOutlinedIcon />}
                    onClick={() => !printInvoice(o) && setError("Allow pop-ups to print the invoice")}
                    sx={{ textTransform: "none", whiteSpace: "nowrap", fontWeight: 700, borderColor: "#d1d5db" }}>
                    Print Invoice
                  </Button>
                </Stack>
                <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
                  {actions.map(([status, label]) => (
                    <MenuItem key={status} onClick={() => changeStatus(status)}>{label}</MenuItem>
                  ))}
                </Menu>
              </Box>
            </Box>

            <Tabs value={view} onChange={(_, v) => setView(v)}
              sx={{ px: 2.5, flexShrink: 0, borderBottom: "1px solid #e5e7eb",
                "& .MuiTab-root": { textTransform: "none", fontWeight: 700, minHeight: 48 },
                "& .Mui-selected": { color: `${GREEN} !important` },
                "& .MuiTabs-indicator": { bgcolor: GREEN } }}>
              <Tab value="chat" label="Chat History" icon={<ForumIcon fontSize="small" />} iconPosition="start" />
              <Tab value="details" label="Order Details" icon={<DescriptionOutlinedIcon fontSize="small" />} iconPosition="start" />
            </Tabs>

            {view === "chat" ? (
              <Box ref={chatRef} sx={{ flex: "1 0 220px", height: 220, overflowY: "auto", px: 2.5, py: 1.5 }}>
                {data.messages.map((m) => {
                  const out = m.direction === "OUTBOUND";
                  const Tick = m.status === "SENT" ? DoneIcon : DoneAllIcon;
                  return (
                    <Box key={m.id} sx={{ display: "flex", justifyContent: out ? "flex-end" : "flex-start", mb: 1 }}>
                      <Box sx={{ maxWidth: "85%", px: 1.5, py: 1, borderRadius: 2, bgcolor: out ? "#d9fdd3" : "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.12)" }}>
                        <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                          {formatText(m.content)}
                        </Typography>
                        <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                          <Typography variant="caption" sx={{ color: "text.secondary" }}>
                            {new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                          </Typography>
                          {out && (m.status === "FAILED"
                            ? <Typography variant="caption" sx={{ color: "error.main" }}>failed</Typography>
                            : <Tick sx={{ fontSize: 15, color: m.status === "READ" ? "#1d9bf0" : "#6b7280" }} />)}
                        </Stack>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ) : (
              <Stack spacing={1.5} sx={{ alignItems: "flex-start", px: 2.5, py: 2 }}>
                <Chip size="small" color={PAY_COLOR[o.paymentStatus] || "default"} label={`Payment: ${o.paymentStatus || "-"}`} />
                <Typography variant="body2">Payment method: {o.paymentMethod || "Not selected"}</Typography>
                <Typography variant="body2">Source: {o.source === "QR_MENU" ? "QR menu" : "WhatsApp"}</Typography>
                <Typography variant="body2">Table: {o.tableNumber || "-"}</Typography>
                <Typography variant="body2">Note: {o.note || "-"}</Typography>
                {rating ? <Rating size="small" readOnly value={rating} /> : <Typography variant="body2" sx={{ color: "text.secondary" }}>No rating yet</Typography>}
              </Stack>
            )}
          </Box>

          {data.botPaused && (
            <Alert severity="info" action={<Button size="small" onClick={resumeBot}>Resume bot</Button>}>
              Bot is paused while you chat
            </Alert>
          )}
          <Stack direction="row" spacing={1.5} sx={{ p: 2, borderTop: "1px solid #e5e7eb" }}>
            <OutlinedInput size="small" fullWidth placeholder="Type a message..." value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
              sx={{ borderRadius: 2.5 }} />
            <IconButton aria-label="Send" disabled={sending || !text.trim()} onClick={send}
              sx={{ bgcolor: GREEN, color: "#fff", borderRadius: 2.5, width: 46,
                "&:hover": { bgcolor: "#056b34" }, "&.Mui-disabled": { bgcolor: "#9ccdb1", color: "#fff" } }}>
              <SendIcon />
            </IconButton>
          </Stack>
        </>
      )}
    </Stack>
  );

  if (inline) {
    if (!orderId) return null;
    return (
      <Box sx={{ width: 420, flexShrink: 0, position: "sticky", top: 0, height: "100vh", borderLeft: "1px solid #e5e7eb" }}>
        {content}
      </Box>
    );
  }
  return (
    <Drawer anchor="right" open={!!orderId} onClose={onClose}
      sx={{ "& .MuiDrawer-paper": { width: { xs: "100%", sm: 440 } } }}>
      {content}
    </Drawer>
  );
}