// src/pages/PublicMenuPage.jsx  -> /menu/:businessId
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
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
import MyLocationIcon from "@mui/icons-material/MyLocation";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const GREEN = "#16a34a";
const DARK = "#111827";
const money = (n) => `₹${Number(n).toFixed(0)}`;
const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
const mapLink = (c) => `https://maps.google.com/?q=${c.lat},${c.lng}`;
const solid = { bgcolor: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700, "&:hover": { bgcolor: "#15803d" } };
const outline = { borderColor: GREEN, color: GREEN, borderRadius: 3, py: 1.4, fontWeight: 700 };
const row = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 };

const Shell = ({ children }) => (
  <Box sx={{ minHeight: "100vh", bgcolor: "#e5e7eb", display: "flex", justifyContent: "center" }}>
    <Box sx={{ width: "100%", maxWidth: 480, bgcolor: "#fff", pb: 12 }}>{children}</Box>
  </Box>
);

const TopBar = ({ title, onBack }) => (
  <Box sx={{ ...row, p: 1.5, bgcolor: DARK, color: "#fff" }}>
    <IconButton onClick={onBack} sx={{ color: "#fff" }}><ArrowBackIcon /></IconButton>
    <Typography fontWeight={700} sx={{ flex: 1, textAlign: "center", pr: 5 }}>{title}</Typography>
  </Box>
);

const Qty = ({ qty, onChange }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
    <IconButton size="small" onClick={() => onChange(-1)}><RemoveIcon fontSize="small" /></IconButton>
    <Typography fontWeight={700}>{qty}</Typography>
    <IconButton size="small" onClick={() => onChange(1)}><AddIcon fontSize="small" /></IconButton>
  </Box>
);

const WhatsAppButton = ({ number, text, label }) =>
  number ? (
    <Button component="a" href={waLink(number, text)} target="_blank" rel="noopener noreferrer"
      fullWidth size="large" variant="outlined" startIcon={<WhatsAppIcon />} sx={{ ...outline, mt: 3 }}>
      {label}
    </Button>
  ) : null;

export default function PublicMenuPage() {
  const { businessId } = useParams();
  const orderKey = `waOrder:${businessId}`;

  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(orderKey)); } catch { return null; }
  });
  const [step, setStep] = useState(order ? "success" : "menu");
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "" });
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const autoAddress = useRef(""); // last address filled from GPS
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState("");
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    try { sessionStorage.removeItem(orderKey); } catch { /* ignore */ }
  }, [orderKey]);

  useEffect(() => {
    fetch(`${API_URL}/public/menu/${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setLoadErr("Couldn't load the menu. Please scan the QR code again."));
  }, [businessId]);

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
  const q = query.trim().toLowerCase();
  const visible = products.filter(
    (p) => (cat === "All" || p.categoryId === cat) && (!q || p.name.toLowerCase().includes(q))
  );
  const cartItems = products.filter((p) => cart[p.id] > 0).map((p) => ({ ...p, qty: cart[p.id] }));
  const total = cartItems.reduce((s, p) => s + p.price * p.qty, 0);
  const count = cartItems.reduce((s, p) => s + p.qty, 0);

  const change = (id, d) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + d) }));
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const phoneOk = /^\d{10}$/.test(form.phone);
  const address = form.address.trim();
  const note = form.note.trim();
  const canPlace = form.name.trim() && phoneOk && (address || coords) && count > 0;

  // GPS coordinates -> readable address (OpenStreetMap)
  const fillAddress = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      if (!res.ok) throw new Error();
      const text = String((await res.json()).display_name || "").slice(0, 300);
      if (!text) throw new Error();
      const previous = autoAddress.current;
      autoAddress.current = text;
      // Never overwrite an address the customer typed or edited
      setForm((prev) =>
        !prev.address.trim() || prev.address === previous ? { ...prev, address: text } : prev
      );
    } catch {
      setLocErr("Location added, but we couldn't find the address. Please type it.");
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) return setLocErr("Location isn't supported here. Please type your address.");
    setLocating(true);
    setLocErr("");
    navigator.geolocation.getCurrentPosition(
      async ({ coords: c }) => {
        setCoords({ lat: c.latitude, lng: c.longitude });
        await fillAddress(c.latitude, c.longitude);
        setLocating(false);
      },
      () => {
        setLocErr("Couldn't get your location. Allow permission or type your address.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const placeOrder = async () => {
    setPlacing(true);
    setPlaceErr("");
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
          address,
          location: coords,
          note,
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
        ...(address ? [`Address: ${address}`] : []),
        ...(coords ? [`Location: ${mapLink(coords)}`] : []),
        ...(note ? [`Note: ${note}`] : []),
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
        if (waWin) waWin.location.href = url;
        else {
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

  if (step === "menu")
    return (
      <Shell>
        <Box sx={{ bgcolor: DARK, color: "#fff", px: 2.5, py: 3 }}>
          <Typography variant="h5" fontWeight={800}>{data.business.name}</Typography>
          <Typography sx={{ opacity: 0.8, mt: 0.5 }}>Delicious Food, Always Fresh</Typography>
        </Box>
        <Box sx={{ position: "sticky", top: 0, bgcolor: "#fff", zIndex: 2, p: 1.5 }}>
          <TextField type="search" size="small" fullWidth placeholder="Search items..." value={query}
            onChange={(e) => setQuery(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
              sx: { borderRadius: 3, bgcolor: "#f3f4f6" },
            }} />
          <Box sx={{ display: "flex", gap: 1, overflowX: "auto", mt: 1 }}>
            {[{ id: "All", name: "All" }, ...data.categories].map((c) => (
              <Chip key={c.id} label={c.name} onClick={() => setCat(c.id)}
                sx={{
                  fontWeight: 600,
                  bgcolor: cat === c.id ? DARK : "#f3f4f6",
                  color: cat === c.id ? "#fff" : DARK,
                  "&:hover": { bgcolor: cat === c.id ? DARK : "#e5e7eb" },
                }} />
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
                <Box sx={{ ...row, mt: 0.5 }}>
                  <Typography fontWeight={700}>{money(p.price)}</Typography>
                  {cart[p.id] ? (
                    <Qty qty={cart[p.id]} onChange={(d) => change(p.id, d)} />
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
        {!visible.length && (
          <Typography sx={{ p: 4, textAlign: "center" }} color="text.secondary">
            {q ? "No items match your search." : "No items in this category yet."}
          </Typography>
        )}
        {count > 0 && (
          <Box sx={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, p: 1.5, bgcolor: "#fff" }}>
            <Button fullWidth size="large" variant="contained" onClick={() => setStep("cart")} sx={solid}
              startIcon={<Badge badgeContent={count} color="error"><ShoppingCartIcon /></Badge>}>
              View Cart • {money(total)}
            </Button>
          </Box>
        )}
      </Shell>
    );

  if (step === "cart")
    return (
      <Shell>
        <TopBar title="Your Cart" onBack={() => setStep("menu")} />
        <Box sx={{ p: 2 }}>
          {cartItems.map((p) => (
            <Box key={p.id} sx={{ ...row, py: 1.5, borderBottom: "1px solid #f3f4f6" }}>
              <Box component="img" src={p.imageUrl || "https://placehold.co/120x120?text=Food"} alt=""
                sx={{ width: 56, height: 56, borderRadius: 2, objectFit: "cover" }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} noWrap>{p.name}</Typography>
                <Typography color="text.secondary">{money(p.price)}</Typography>
              </Box>
              <Qty qty={p.qty} onChange={(d) => change(p.id, d)} />
              <IconButton size="small" color="error" onClick={() => change(p.id, -p.qty)}><DeleteOutlineIcon fontSize="small" /></IconButton>
            </Box>
          ))}
          {!cartItems.length && <Typography sx={{ py: 6, textAlign: "center" }} color="text.secondary">Your cart is empty.</Typography>}
          <Box sx={{ ...row, mt: 2 }}>
            <Typography fontWeight={600}>Total Amount</Typography>
            <Typography fontWeight={800}>{money(total)}</Typography>
          </Box>
          <Button fullWidth size="large" variant="contained" disabled={!cartItems.length}
            onClick={() => setStep("confirm")} sx={{ ...solid, mt: 3 }}>
            Place Order
          </Button>
        </Box>
      </Shell>
    );

  if (step === "confirm")
    return (
      <Shell>
        <TopBar title="Confirm Your Order" onBack={() => setStep("cart")} />
        <Box sx={{ p: 2.5, display: "grid", gap: 1.5 }}>
          <TextField label="Name" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} />
          <TextField label="Mobile (WhatsApp)" type="tel" autoComplete="tel" value={form.phone}
            inputProps={{ inputMode: "numeric", maxLength: 10 }}
            onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
            error={!!form.phone && !phoneOk}
            helperText={form.phone && !phoneOk ? "Enter a 10-digit number" : "Order updates will be sent to this number"} />

          <Button variant="outlined" startIcon={<MyLocationIcon />} onClick={getLocation} disabled={locating} sx={outline}>
            {locating ? "Getting location..." : coords ? "Update my location" : "Use my current location"}
          </Button>
          {coords && (
            <Alert severity="success" onClose={() => setCoords(null)}>
              Location added. <a href={mapLink(coords)} target="_blank" rel="noreferrer">Check on map</a>
            </Alert>
          )}
          {locErr && <Alert severity="warning">{locErr}</Alert>}
          {coords && (
            <Typography variant="caption" color="text.secondary">Address data © OpenStreetMap contributors</Typography>
          )}
          <TextField label="Delivery Address" multiline minRows={3} autoComplete="street-address"
            value={form.address} inputProps={{ maxLength: 300 }} helperText="Check the address and add your house no. / landmark"
            onChange={(e) => update("address", e.target.value)} />
          <TextField label="Suggestions (optional)" multiline minRows={2} placeholder="e.g. Less spicy, no onion"
            value={form.note} inputProps={{ maxLength: 150 }}
            onChange={(e) => update("note", e.target.value)} />

          <Typography fontWeight={700} sx={{ mt: 1 }}>Order Items:</Typography>
          {cartItems.map((p) => (
            <Box key={p.id} sx={row}>
              <Typography>{p.name}</Typography>
              <Typography color="text.secondary">x{p.qty} &nbsp; {money(p.price * p.qty)}</Typography>
            </Box>
          ))}
          <Box sx={{ ...row, pt: 1.5, borderTop: "1px solid #e5e7eb" }}>
            <Typography fontWeight={700}>Total Amount:</Typography>
            <Typography fontWeight={800}>{money(total)}</Typography>
          </Box>

          {placeErr && <Alert severity="error">{placeErr}</Alert>}
          <Button size="large" variant="contained" disabled={!canPlace || placing} onClick={placeOrder}
            startIcon={waNumber && !placing ? <WhatsAppIcon /> : null} sx={solid}>
            {placing ? <CircularProgress size={24} color="inherit" /> : waNumber ? "Confirm & Send on WhatsApp" : "Confirm Order"}
          </Button>
        </Box>
      </Shell>
    );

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
          <WhatsAppButton number={waNumber} text={order.message} label="Send order on WhatsApp" />
          <Button fullWidth size="large" variant="contained" onClick={() => setStep("track")} sx={{ ...solid, mt: 1.5 }}>
            Track Order
          </Button>
        </Box>
      </Shell>
    );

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
            <WhatsAppButton number={waNumber}
              text={tracking.status === "NEW" ? order.message : "track"}
              label={tracking.status === "NEW" ? "Send order on WhatsApp" : "Get updates on WhatsApp"} />
          </>
        )}
      </Box>
    </Shell>
  );
}