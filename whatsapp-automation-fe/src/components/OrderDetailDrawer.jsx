import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert, Avatar, Box, Button, Chip, Drawer, IconButton, Link, Menu, MenuItem,
  OutlinedInput, Rating, Stack, Tab, Tabs, Typography, useMediaQuery,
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
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PhoneIcon from "@mui/icons-material/Phone";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import SendIcon from "@mui/icons-material/Send";
import DoneIcon from "@mui/icons-material/Done";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ShareIcon from "@mui/icons-material/Share";
import TableRestaurantIcon from "@mui/icons-material/TableRestaurant";
import { printInvoice, shareInvoice, splitPlace } from "../../src/components/utils/invoicePdf";
import useOrderSound from "../hooks/useOrderSound";

const API_URL = import.meta.env.VITE_API_BASE_URL || "https://whatsapp-automation-be-fcij.onrender.com/api";
export const GREEN = "#078a43";

// ECOMMERCE (mobile shop, kirana) me "Preparing" ki jagah "Packing" dikhega
export const isShop = () => localStorage.getItem("businessType") === "ECOMMERCE";

export const STATUS_UI = {
  NEW: { label: "Pending", bg: "#fef3c7", color: "#b45309" },
  CONFIRMED: { label: "Accepted", bg: "#dbe6ff", color: "#1d3fd8" },
  PROCESSING: { get label() { return isShop() ? "Packing" : "Preparing"; }, bg: "#f0ddff", color: "#7e22ce" },
  READY: { label: "Ready", bg: "#dcfce7", color: "#15803d" },
  SHIPPED: { label: "On the way", bg: "#ffedd5", color: "#c2410c" },
  COMPLETED: { label: "Delivered", bg: "#eceef1", color: "#374151" },
  CANCELLED: { label: "Rejected", bg: "#fee2e2", color: "#b91c1c" },
};

export const NEXT_ACTIONS = {
  NEW: [["CONFIRMED", "Accept order"], ["CANCELLED", "Reject order"]],
  get CONFIRMED() { return [["PROCESSING", isShop() ? "Start packing" : "Start preparing"]]; },
  PROCESSING: [["READY", "Mark ready"]],
  READY: [["COMPLETED", "Mark delivered"]],
  SHIPPED: [["COMPLETED", "Mark delivered"]],
};

const MessageBody = ({ m, onLoad }) => {
  const url = m.meta?.media?.url;
  return (
    <>
      {url && (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt="Customer image" onLoad={onLoad}
            style={{ display: "block", width: 220, maxWidth: "100%", borderRadius: 8, marginBottom: 4 }} />
        </a>
      )}
      {!(url && m.content === "📷 Image") && formatText(m.content)}
    </>
  );
};

export const formatPhone = (p) => (p ? `+${String(p).replace(/^\+/, "")}` : "");

const PAY_COLOR = { PAID: "success", FAILED: "error", PENDING: "warning" };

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
  const isMobile = useMediaQuery("(max-width:899.95px)", { noSsr: true });
  const [more, setMore] = useState(null);
  const [notice, setNotice] = useState("");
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
    setMore(null);
    setNotice("");
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const count = data?.messages.length;
  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, view, isMobile]);

  // image load hone ke baad chat niche tak scroll
  const scrollDown = () => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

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
  const { table, address } = splitPlace(o);

  const share = async () => {
    try {
      if ((await shareInvoice(o)) === "downloaded") {
        setNotice("PDF download ho gayi. WhatsApp chat me 📎 se attach karke bhej do.");
      }
    } catch {
      setError("Couldn't create the PDF");
    }
  };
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
                <Avatar src={o.contact?.profilePicUrl || undefined} sx={{ width: 56, height: 56, bgcolor: "#e3e9fb", color: "#1e3a8a" }}><PersonIcon fontSize="large" /></Avatar>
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
                {table && (
                  <InfoBlock icon={<TableRestaurantIcon />} title="Table">
                    <Box component="span" sx={{ fontSize: 22, fontWeight: 800 }}>{table}</Box>
                    <br />Dine-in
                  </InfoBlock>
                )}
                {table && (address || hasPin) && <Box sx={{ borderLeft: "1px solid #cfe8d9" }} />}
                {(!table || address || hasPin) && (
                <InfoBlock icon={<LocationOnOutlinedIcon />} title="Address">
                  {address || "-"}
                  {hasPin && (
                    <Link target="_blank" rel="noreferrer" sx={{ display: "block", color: GREEN }}
                      href={`https://maps.google.com/?q=${o.deliveryLat},${o.deliveryLng}`}>
                      View on map
                    </Link>
                  )}
                </InfoBlock>
                )}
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
                <Stack spacing={1}>
                  <Button fullWidth variant="contained" disabled={!actions.length} onClick={(e) => setAnchor(e.currentTarget)}
                    startIcon={<AutorenewIcon />} endIcon={<KeyboardArrowDownIcon />}
                    sx={{ textTransform: "none", fontWeight: 700, bgcolor: "#ee6c0a", "&:hover": { bgcolor: "#d45f07" } }}>
                    Update Status
                  </Button>
                  <Stack direction="row" spacing={1}>
                    <Button fullWidth variant="outlined" color="inherit" startIcon={<PrintOutlinedIcon />}
                      onClick={() => !printInvoice(o) && setError("Allow pop-ups to print the invoice")}
                      sx={{ textTransform: "none", fontWeight: 700, borderColor: "#d1d5db" }}>
                      Print Invoice
                    </Button>
                    <Button fullWidth variant="contained" startIcon={<ShareIcon />} onClick={share}
                      sx={{ textTransform: "none", fontWeight: 700, color: "#fff", bgcolor: GREEN, "&:hover": { bgcolor: "#056b34" } }}>
                      Share PDF
                    </Button>
                  </Stack>
                  {notice && <Alert severity="info" onClose={() => setNotice("")}>{notice}</Alert>}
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
                        <Typography variant="body2" component="div" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                          <MessageBody m={m} onLoad={scrollDown} />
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
                <Typography variant="body2">Table: {table || "-"}</Typography>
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

  const name = o?.customerName || o?.contact?.name || "Customer";
  const initial = name.trim().charAt(0).toUpperCase();
  const timeOf = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const dayOf = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const chipSx = { flexShrink: 0, textTransform: "none", fontWeight: 700, color: "#111a36", bgcolor: "#fff",
    border: "1px solid #e3e6f0", borderRadius: 6, px: 1.75, "&:hover": { bgcolor: "#fff" } };

  // Mobile screen: WhatsApp chat jaisa design
  const mobileContent = (
    <Stack sx={{ height: "100%", bgcolor: "#f1efea" }}>
      <Stack direction="row" spacing={1}
        sx={{ alignItems: "center", bgcolor: GREEN, color: "#fff", px: 1, pt: "calc(12px + env(safe-area-inset-top))", pb: 1.5, borderRadius: "0 0 14px 14px" }}>
        <IconButton onClick={onClose} aria-label="Back" sx={{ color: "#fff" }}><ArrowBackIcon /></IconButton>
        <Avatar src={o?.contact?.profilePicUrl || undefined} sx={{ width: 48, height: 48, bgcolor: "#e0e5f6", color: "#33457a", fontWeight: 800 }}>{o ? initial : ""}</Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 800, fontSize: 18 }}>{o ? name : "Loading..."}</Typography>
          {o && <Typography noWrap variant="body2" sx={{ opacity: 0.9 }}>{lastText}</Typography>}
        </Box>
        {o?.contact?.phone && (
          <IconButton aria-label="Call customer" href={`tel:${formatPhone(o.contact.phone)}`} sx={{ color: "#fff" }}><PhoneIcon /></IconButton>
        )}
        {o && <IconButton aria-label="More" onClick={(e) => setMore(e.currentTarget)} sx={{ color: "#fff" }}><MoreVertIcon /></IconButton>}
      </Stack>

      {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}

      {o && (
        <>
          {/* Order summary strip */}
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mx: 1.5, mt: 1.25, px: 1.5, py: 1, bgcolor: "#fff", borderRadius: 3 }}>
            <LocalMallOutlinedIcon sx={{ color: GREEN }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap sx={{ fontWeight: 800, fontSize: 14 }}>{o.orderNumber} · ₹{o.totalAmount}{table ? ` · Table ${table}` : ""}</Typography>
              <Typography noWrap variant="caption" component="div" sx={{ color: "text.secondary" }}>
                {o.items.map((i) => `${i.productName} x ${i.quantity}`).join(", ")}
              </Typography>
            </Box>
            <Chip size="small" label={ui.label || o.status} sx={{ bgcolor: ui.bg, color: ui.color, fontWeight: 700 }} />
          </Stack>

          {view === "chat" ? (
            <Box ref={chatRef} sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 1.5, py: 1.25 }}>
              {data.messages.map((m, idx) => {
                const out = m.direction === "OUTBOUND";
                const Tick = m.status === "SENT" ? DoneIcon : DoneAllIcon;
                const newDay = idx === 0 || dayOf(m.createdAt) !== dayOf(data.messages[idx - 1].createdAt);
                return (
                  <Box key={m.id}>
                    {newDay && (
                      <Box sx={{ textAlign: "center", mb: 1.25 }}>
                        <Chip size="small" label={dayOf(m.createdAt)} sx={{ bgcolor: "#dfe3ea", fontWeight: 600 }} />
                      </Box>
                    )}
                    <Stack direction="row" spacing={1} sx={{ justifyContent: out ? "flex-end" : "flex-start", alignItems: "flex-start", mb: 1.25 }}>
                      {!out && <Avatar src={o.contact?.profilePicUrl || undefined} sx={{ width: 36, height: 36, fontSize: 15, bgcolor: "#e0e5f6", color: "#33457a" }}>{initial}</Avatar>}
                      <Box sx={{ maxWidth: "78%", px: 1.5, py: 1, borderRadius: out ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                        bgcolor: out ? "#d9fdd3" : "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.1)" }}>
                        <Typography component="div" sx={{ fontSize: 15, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                          <MessageBody m={m} onLoad={scrollDown} />
                        </Typography>
                        <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                          <Typography variant="caption" sx={{ color: "text.secondary" }}>{timeOf(m.createdAt)}</Typography>
                          {out && (m.status === "FAILED"
                            ? <Typography variant="caption" sx={{ color: "error.main" }}>failed</Typography>
                            : <Tick sx={{ fontSize: 16, color: m.status === "READ" ? "#1d9bf0" : "#6b7280" }} />)}
                        </Stack>
                      </Box>
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          ) : (
            <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", m: 1.5, p: 2, bgcolor: "#fff", borderRadius: 3 }}>
              <Stack spacing={1.25} sx={{ alignItems: "flex-start" }}>
                {o.items.map((i) => (
                  <Stack key={i.id} direction="row" sx={{ width: "100%", justifyContent: "space-between" }}>
                    <Typography>{i.productName} x {i.quantity}</Typography>
                    <Typography>₹{i.quantity * i.price}</Typography>
                  </Stack>
                ))}
                <Typography sx={{ color: GREEN, fontWeight: 800, fontSize: 20 }}>Total: ₹{o.totalAmount}</Typography>
                <Typography variant="body2">Phone: {formatPhone(o.contact?.phone)}</Typography>
                {table && <Typography sx={{ fontWeight: 800 }}>Table: {table}</Typography>}
                {(!table || address) && <Typography variant="body2">Address: {address || "-"}</Typography>}
                {hasPin && (
                  <Link variant="body2" target="_blank" rel="noreferrer" sx={{ color: GREEN }}
                    href={`https://maps.google.com/?q=${o.deliveryLat},${o.deliveryLng}`}>View on map</Link>
                )}
                <Typography variant="body2">Order time: {dayOf(o.createdAt)}, {timeOf(o.createdAt)}</Typography>
                <Chip size="small" color={PAY_COLOR[o.paymentStatus] || "default"} label={`Payment: ${o.paymentStatus || "-"}`} />
                <Typography variant="body2">Payment method: {o.paymentMethod || "Not selected"}</Typography>
                <Typography variant="body2">Source: {o.source === "QR_MENU" ? "QR menu" : "WhatsApp"}</Typography>
                <Typography variant="body2">Note: {o.note || "-"}</Typography>
                {rating ? <Rating size="small" readOnly value={rating} /> : <Typography variant="body2" sx={{ color: "text.secondary" }}>No rating yet</Typography>}
              </Stack>
            </Box>
          )}

          <Box sx={{ bgcolor: "#f8f9fd", borderRadius: "18px 18px 0 0", px: 1.25, pt: 1.25, pb: "calc(10px + env(safe-area-inset-bottom))" }}>
            <Stack direction="row" spacing={1}>
              <OutlinedInput fullWidth placeholder="Type a message..." value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
                sx={{ bgcolor: "#fff", borderRadius: 6, height: 50 }} />
              <IconButton aria-label="Send" disabled={sending || !text.trim()} onClick={send}
                sx={{ bgcolor: GREEN, color: "#fff", width: 50, height: 50, flexShrink: 0,
                  "&:hover": { bgcolor: "#056b34" }, "&.Mui-disabled": { bgcolor: "#9ccdb1", color: "#fff" } }}>
                <SendIcon />
              </IconButton>
            </Stack>

            <Box sx={{ display: "flex", gap: 1, overflowX: "auto", py: 1.25, "&::-webkit-scrollbar": { display: "none" } }}>
              <Button startIcon={<AutorenewIcon />} disabled={!actions.length} onClick={(e) => setAnchor(e.currentTarget)} sx={chipSx}>
                Update Status
              </Button>
              <Button startIcon={view === "chat" ? <DescriptionOutlinedIcon /> : <ForumIcon />}
                onClick={() => setView(view === "chat" ? "details" : "chat")} sx={chipSx}>
                {view === "chat" ? "Order Details" : "Chat"}
              </Button>
              <Button startIcon={<PrintOutlinedIcon />} sx={chipSx}
                onClick={() => !printInvoice(o) && setError("Allow pop-ups to print the invoice")}>
                Print
              </Button>
              <Button startIcon={<ShareIcon />} onClick={share} sx={chipSx}>
                Share PDF
              </Button>
            </Box>

            {notice && <Alert severity="info" onClose={() => setNotice("")} sx={{ mb: 1 }}>{notice}</Alert>}

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "center", bgcolor: "#e3f7ea", borderRadius: 4, py: 0.75 }}>
              <SmartToyOutlinedIcon sx={{ color: GREEN }} />
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {data.botPaused ? "Bot is Paused" : "Bot is Active"} · {windowOpen ? "Reply window open" : "Template required"}
              </Typography>
              {data.botPaused && <Button size="small" onClick={resumeBot}>Resume</Button>}
            </Stack>
          </Box>

          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
            {actions.map(([status, label]) => (
              <MenuItem key={status} onClick={() => changeStatus(status)}>{label}</MenuItem>
            ))}
          </Menu>
          <Menu anchorEl={more} open={!!more} onClose={() => setMore(null)}>
            <MenuItem onClick={() => { setView("details"); setMore(null); }}>Order details</MenuItem>
            <MenuItem onClick={() => { setMore(null); if (!printInvoice(o)) setError("Allow pop-ups to print the invoice"); }}>Print invoice</MenuItem>
          </Menu>
        </>
      )}
    </Stack>
  );

  if (inline && !isMobile) {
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
      {isMobile ? mobileContent : content}
    </Drawer>
  );
}