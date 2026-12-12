// src/pages/PublicMenuPage.jsx
// Route (outside login): /menu/:businessId?table=05
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  Box, Typography, Button, IconButton, Chip, TextField,
  CircularProgress, Badge, Alert, InputAdornment,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import SearchIcon from "@mui/icons-material/Search";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"; // <-- set your backend URL
const GREEN = "#16a34a";
const DARK = "#111827";
const money = (n) => `₹${Number(n).toFixed(0)}`;
const waLink = (number, text = "track") => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const Shell = ({ children }) => (
  <Box sx={{ minHeight: "100vh", bgcolor: "#e5e7eb", display: "flex", justifyContent: "center" }}>
    <Box sx={{ width: "100%", maxWidth: 480, bgcolor: "#fff", minHeight: "100vh", position: "relative", pb: 12 }}>
      {children}
    </Box>
  </Box>
);

const TopBar = ({ title, onBack }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 1.5, bgcolor: DARK, color: "#fff" }}>
    <IconButton onClick={onBack} sx={{ color: "#fff" }}><ArrowBackIcon /></IconButton>
    <Typography fontWeight={700} sx={{ flex: 1, textAlign: "center", pr: 5 }}>{title}</Typography>
  </Box>
);

const Img = ({ src, size = 56 }) => (
  <Box
    component="img"
    src={src || "https://placehold.co/120x120?text=Food"}
    alt=""
    sx={{ width: size, height: size, borderRadius: 2, objectFit: "cover", flexShrink: 0 }}
  />
);

// Button that opens WhatsApp with a prefilled message for the business number.
// "confirm KP-1012" sends the order to the restaurant; "track" asks for the latest status.
const WhatsAppButton = ({ number, text, label, sx }) => {
  if (!number) return null;
  return (
    <Button
      component="a"
      href={waLink(number, text)}
      target="_blank"
      rel="noopener noreferrer"
      fullWidth
      size="large"
      variant="outlined"
      startIcon={<WhatsAppIcon />}
      sx={{ borderColor: GREEN, color: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, ...sx }}
    >
      {label}
    </Button>
  );
};

export default function PublicMenuPage() {
  const { businessId } = useParams();
  const [sp] = useSearchParams();
  const orderKey = `waOrder:${businessId}`;

  const [data, setData] = useState(null); // {business, categories, products}
  const [loadErr, setLoadErr] = useState("");
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState({}); // { productId: qty }
  // {orderNumber, totalAmount} - restored if WhatsApp opened in the same tab
  const [order, setOrder] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(orderKey)); } catch { return null; }
  });
  const [step, setStep] = useState(order ? "success" : "menu"); // menu | cart | confirm | success | track
  const [form, setForm] = useState({ name: "", phone: "", table: sp.get("table") || "" });
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState("");
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    try { sessionStorage.removeItem(orderKey); } catch { /* ignore */ }
  }, [orderKey]);

  // ---- menu load ----
  useEffect(() => {
    fetch(`${API_URL}/public/menu/${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setLoadErr("Couldn't load the menu. Please scan the QR code again."));
  }, [businessId]);

  // ---- order tracking (poll) ----
  useEffect(() => {
    if (step !== "track" || !order) return;
    const load = () =>
      fetch(`${API_URL}/public/orders/${order.orderNumber}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then(setTracking)
        .catch(() => {});
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [step, order]);

  const products = data?.products || [];
  const waNumber = data?.business?.whatsappNumber || null;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.products || []).filter(
      (p) => (cat === "All" || p.categoryId === cat) && (!q || p.name.toLowerCase().includes(q))
    );
  }, [data, cat, query]);
  const cartItems = products.filter((p) => cart[p.id] > 0).map((p) => ({ ...p, qty: cart[p.id] }));
  const total = cartItems.reduce((s, p) => s + p.price * p.qty, 0);
  const count = cartItems.reduce((s, p) => s + p.qty, 0);

  const change = (id, d) =>
    setCart((c) => {
      const q = Math.max(0, (c[id] || 0) + d);
      const n = { ...c, [id]: q };
      if (!q) delete n[id];
      return n;
    });

  const phoneOk = /^\d{10}$/.test(form.phone);
  const canPlace = form.name.trim() && phoneOk && form.table.trim() && count > 0;

  const placeOrder = async () => {
    setPlacing(true);
    setPlaceErr("");

    // Open the tab right on click, otherwise the browser blocks the popup
    const waWin = waNumber ? window.open("", "_blank") : null;
    if (waWin) waWin.opener = null;

    try {
      const res = await fetch(`${API_URL}/public/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          name: form.name.trim(),
          phone: form.phone,
          table: form.table.trim(),
          items: cartItems.map((p) => ({ productId: p.id, quantity: p.qty })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Order failed. Please try again.");

      // First line must stay "confirm <order number>" - the bot reads it
      const message = [
        `confirm ${json.orderNumber}`,
        "",
        `Name: ${form.name.trim()}`,
        `Mobile: ${form.phone}`,
        `Table: ${form.table.trim()}`,
        "",
        ...cartItems.map((p) => `• ${p.name} x${p.qty} = ${money(p.price * p.qty)}`),
        "",
        `Total: ${money(json.totalAmount)}`,
      ].join("\n");
      const placed = { ...json, message };

      setOrder(placed);
      setTracking(null);
      setCart({});
      setStep("success");

      if (waNumber) {
        const url = waLink(waNumber, message);
        if (waWin) {
          waWin.location.href = url;
        } else {
          // Some QR scanner browsers can't open a new tab
          try { sessionStorage.setItem(orderKey, JSON.stringify(placed)); } catch { /* ignore */ }
          window.location.href = url;
        }
      }
    } catch (e) {
      waWin?.close();
      setPlaceErr(e.message);
    } finally {
      setPlacing(false);
    }
  };

  if (loadErr) return <Shell><Alert severity="error" sx={{ m: 2 }}>{loadErr}</Alert></Shell>;
  if (!data) return <Shell><Box sx={{ p: 6, textAlign: "center" }}><CircularProgress sx={{ color: GREEN }} /></Box></Shell>;

  // ================= 1. MENU =================
  if (step === "menu")
    return (
      <Shell>
        <Box sx={{ bgcolor: DARK, color: "#fff", px: 2.5, pt: 3, pb: 3 }}>
          <Typography variant="h5" fontWeight={800}>{data.business.name}</Typography>
          <Typography sx={{ opacity: 0.8, mt: 0.5 }}>
            Delicious Food, Always Fresh{form.table && ` • Table ${form.table}`}
          </Typography>
        </Box>

        <Box sx={{ position: "sticky", top: 0, bgcolor: "#fff", zIndex: 2 }}>
          <Box sx={{ px: 1.5, pt: 1.5, pb: 1 }}>
            <TextField
              type="search"
              size="small"
              fullWidth
              placeholder="Search items..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
                ),
                sx: { borderRadius: 3, bgcolor: "#f3f4f6" },
              }}
            />
          </Box>
          <Box sx={{ display: "flex", gap: 1, overflowX: "auto", px: 1.5, pb: 1.5 }}>
            {[{ id: "All", name: "All" }, ...data.categories].map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                onClick={() => setCat(c.id)}
                sx={{
                  fontWeight: 600,
                  bgcolor: cat === c.id ? DARK : "#f3f4f6",
                  color: cat === c.id ? "#fff" : DARK,
                  "&:hover": { bgcolor: cat === c.id ? DARK : "#e5e7eb" },
                }}
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5, px: 1.5 }}>
          {visible.map((p) => (
            <Box key={p.id} sx={{ border: "1px solid #e5e7eb", borderRadius: 3, overflow: "hidden" }}>
              <Box component="img" src={p.imageUrl || "https://placehold.co/300x200?text=Food"} alt={p.name}
                sx={{ width: "100%", height: 110, objectFit: "cover" }} />
              <Box sx={{ p: 1.2 }}>
                <Typography fontWeight={700} fontSize={14} noWrap>{p.name}</Typography>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 0.5 }}>
                  <Typography fontWeight={700}>{money(p.price)}</Typography>
                  {cart[p.id] ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <IconButton size="small" onClick={() => change(p.id, -1)}><RemoveIcon fontSize="small" /></IconButton>
                      <Typography fontWeight={700}>{cart[p.id]}</Typography>
                      <IconButton size="small" onClick={() => change(p.id, 1)}><AddIcon fontSize="small" /></IconButton>
                    </Box>
                  ) : (
                    <IconButton size="small" onClick={() => change(p.id, 1)}
                      sx={{ bgcolor: GREEN, color: "#fff", "&:hover": { bgcolor: "#15803d" } }}>
                      <AddIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
        {!visible.length && <Typography sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>{query.trim() ? "No items match your search." : "No items in this category yet."}</Typography>}

        {count > 0 && (
          <Box sx={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, p: 1.5, bgcolor: "#fff", borderTop: "1px solid #e5e7eb" }}>
            <Button fullWidth size="large" variant="contained" onClick={() => setStep("cart")}
              startIcon={<Badge badgeContent={count} color="error"><ShoppingCartIcon /></Badge>}
              sx={{ bgcolor: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, "&:hover": { bgcolor: "#15803d" } }}>
              View Cart • {money(total)}
            </Button>
          </Box>
        )}
      </Shell>
    );

  // ================= 2. CART =================
  if (step === "cart")
    return (
      <Shell>
        <TopBar title="Your Cart" onBack={() => setStep("menu")} />
        <Box sx={{ p: 2 }}>
          {cartItems.map((p) => (
            <Box key={p.id} sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.5, borderBottom: "1px solid #f3f4f6" }}>
              <Img src={p.imageUrl} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} noWrap>{p.name}</Typography>
                <Typography color="text.secondary">{money(p.price)}</Typography>
              </Box>
              <IconButton size="small" onClick={() => change(p.id, -1)}><RemoveIcon fontSize="small" /></IconButton>
              <Typography fontWeight={700}>{p.qty}</Typography>
              <IconButton size="small" onClick={() => change(p.id, 1)}><AddIcon fontSize="small" /></IconButton>
              <IconButton size="small" color="error" onClick={() => change(p.id, -p.qty)}><DeleteOutlineIcon fontSize="small" /></IconButton>
            </Box>
          ))}
          {!cartItems.length && <Typography sx={{ py: 6, textAlign: "center" }} color="text.secondary">Your cart is empty.</Typography>}
          <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
            <Typography fontWeight={600}>Total Amount</Typography>
            <Typography fontWeight={800}>{money(total)}</Typography>
          </Box>
          <Button fullWidth size="large" variant="contained" disabled={!cartItems.length} onClick={() => setStep("confirm")}
            sx={{ mt: 3, bgcolor: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, "&:hover": { bgcolor: "#15803d" } }}>
            Place Order
          </Button>
        </Box>
      </Shell>
    );

  // ================= 3. CONFIRM =================
  if (step === "confirm")
    return (
      <Shell>
        <TopBar title="Confirm Your Order" onBack={() => setStep("cart")} />
        <Box sx={{ p: 2.5 }}>
          <Box sx={{ display: "grid", gap: 1.5 }}>
            <TextField label="Name" name="customerName" autoComplete="name" fullWidth value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
            <TextField label="Mobile (WhatsApp)" name="phone" type="tel" autoComplete="tel" fullWidth value={form.phone} inputProps={{ inputMode: "numeric", maxLength: 10 }}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
              error={!!form.phone && !phoneOk} helperText={form.phone && !phoneOk ? "Enter a 10-digit number" : "Order updates will be sent to this number"} />
            <TextField label="Table No." name="tableNumber" fullWidth value={form.table} onChange={(e) => setForm((prev) => ({ ...prev, table: e.target.value }))} />
          </Box>

          <Typography fontWeight={700} sx={{ mt: 3, mb: 1 }}>Order Items:</Typography>
          {cartItems.map((p) => (
            <Box key={p.id} sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}>
              <Typography>{p.name}</Typography>
              <Typography color="text.secondary">x{p.qty} &nbsp; {money(p.price * p.qty)}</Typography>
            </Box>
          ))}
          <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2, pt: 1.5, borderTop: "1px solid #e5e7eb" }}>
            <Typography fontWeight={700}>Total Amount:</Typography>
            <Typography fontWeight={800}>{money(total)}</Typography>
          </Box>

          {placeErr && <Alert severity="error" sx={{ mt: 2 }}>{placeErr}</Alert>}
          <Button fullWidth size="large" variant="contained" disabled={!canPlace || placing} onClick={placeOrder}
            startIcon={waNumber && !placing ? <WhatsAppIcon /> : null}
            sx={{ mt: 3, bgcolor: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, "&:hover": { bgcolor: "#15803d" } }}>
            {placing ? <CircularProgress size={24} color="inherit" /> : waNumber ? "Confirm & Send on WhatsApp" : "Confirm Order"}
          </Button>
        </Box>
      </Shell>
    );

  // ================= 4. SUCCESS =================
  if (step === "success")
    return (
      <Shell>
        <Box sx={{ p: 4, pt: 10, textAlign: "center" }}>
          <CheckCircleIcon sx={{ fontSize: 96, color: GREEN }} />
          <Typography variant="h5" fontWeight={800} sx={{ mt: 2 }}>
            {waNumber ? "One last step!" : "Order Placed Successfully!"}
          </Typography>
          <Typography sx={{ mt: 1.5 }} color="text.secondary">
            {waNumber
              ? <>Press <b>Send</b> in WhatsApp to send order <b>#{order.orderNumber}</b> to the restaurant.</>
              : <>Your order <b>#{order.orderNumber}</b> is received.</>}
          </Typography>
          <WhatsAppButton number={waNumber} text={order.message} label="Send order on WhatsApp" sx={{ mt: 4 }} />
          <Button fullWidth size="large" variant="contained" onClick={() => setStep("track")}
            sx={{ mt: 1.5, bgcolor: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, "&:hover": { bgcolor: "#15803d" } }}>
            Track Order
          </Button>
        </Box>
      </Shell>
    );

  // ================= 5. TRACK =================
  const LABEL = {
    NEW: "Order received. Waiting for the restaurant to accept",
    CONFIRMED: "Order accepted",
    PROCESSING: "Your order is being prepared. It will be ready soon",
    READY: "Your order is ready!",
    SHIPPED: "Your order is on the way",
    COMPLETED: "Order delivered. Thank you!",
    CANCELLED: "Sorry, the restaurant couldn't accept your order",
  };
  return (
    <Shell>
      <TopBar title={`Order #${order.orderNumber}`} onBack={() => setStep("menu")} />
      <Box sx={{ p: 3, textAlign: "center" }}>
        {!tracking ? <CircularProgress sx={{ color: GREEN }} /> : (
          <>
            <Chip label={tracking.status} sx={{ bgcolor: tracking.status === "CANCELLED" ? "#fee2e2" : "#dcfce7", fontWeight: 700 }} />
            <Typography sx={{ mt: 2 }} fontWeight={600}>{LABEL[tracking.status]}</Typography>
            <Box sx={{ mt: 3, textAlign: "left" }}>
              {(tracking.timelines || []).map((t, i) => (
                <Typography key={i} variant="body2" color="text.secondary" sx={{ py: 0.4 }}>
                  {new Date(t.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — {t.status}
                </Typography>
              ))}
            </Box>
            <WhatsAppButton
              number={waNumber}
              text={tracking.status === "NEW" ? order.message : "track"}
              label={tracking.status === "NEW" ? "Send order on WhatsApp" : "Get updates on WhatsApp"}
              sx={{ mt: 4 }}
            />
          </>
        )}
      </Box>
    </Shell>
  );
}