// src/pages/PublicMenuPage.jsx
// Public product catalogue + cart + WhatsApp order flow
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
import TableRestaurantIcon from "@mui/icons-material/TableRestaurant";
import DeliveryDiningIcon from "@mui/icons-material/DeliveryDining";
import FertilizerStore from "./FertilizerStore";

const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const GREEN = "#16a34a";
const DARK = "#111827";
const HEADER_BG = "linear-gradient(135deg, #111827 0%, #1f2937 65%, #14532d 140%)";
const money = (n) => `₹${Number(n).toFixed(0)}`;
const waLink = (number, text) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
const mapLink = (c) => `https://maps.google.com/?q=${c.lat},${c.lng}`;

// Business type ke hisaab se text: RESTAURANT = food, FERTILIZER = khad/beej, baaki = shop
const SHOP_TEXT = {
  tagline: "Latest Smartphones at Best Prices",
  badge: "100% Genuine Products",
  search: "Search mobiles...",
  explore: "Explore Products",
  note: "e.g. Preferred colour or variant",
  processing: "Your order is being packed. It will be ready soon",
};

const FOOD_TEXT = {
  tagline: "Fresh & Tasty Food, Made for You",
  badge: "Freshly Prepared",
  search: "Search food & drinks...",
  explore: "Explore Menu",
  note: "e.g. Less spicy, no onion",
  processing: "Your order is being prepared. It will be ready soon",
};

const solid = {
  bgcolor: GREEN,
  color: "#fff",
  borderRadius: 10,
  py: 1.4,
  fontWeight: 800,
  textTransform: "none",
  boxShadow: "0 5px 14px rgba(22,163,74,.18)",
  "&:hover": { bgcolor: "#15803d", color: "#fff", boxShadow: "0 7px 18px rgba(22,163,74,.24)" },
};

const outline = {
  borderColor: GREEN,
  color: GREEN,
  borderRadius: 10,
  py: 1.4,
  fontWeight: 700,
  textTransform: "none",
};

const card = {
  border: "1px solid #e8eaed",
  borderRadius: "14px",
  bgcolor: "#fff",
  boxShadow: "0 2px 8px rgba(15,23,42,.035)",
};

const field = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "14px",
    bgcolor: "#f8fafc",
    fontSize: 14,
    "& fieldset": { borderColor: "#e5e7eb" },
    "&:hover fieldset": { borderColor: "#bbf7d0" },
    "&.Mui-focused fieldset": { borderColor: GREEN, borderWidth: 1 },
  },
  "& .MuiInputLabel-root.Mui-focused": { color: GREEN },
};

const row = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 1,
};

const clamp = (lines) => ({
  display: "-webkit-box",
  WebkitLineClamp: lines,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
});

const Shell = ({ children }) => (
  <Box sx={{ minHeight: "100vh", bgcolor: "#eef0f2", display: "flex", justifyContent: "center" }}>
    <Box sx={{ width: "100%", maxWidth: 480, minHeight: "100vh", bgcolor: "#fff", pb: 12,
      boxShadow: "0 0 35px rgba(15,23,42,.06)" }}>
      {children}
    </Box>
  </Box>
);

const TopBar = ({ title, onBack }) => (
  <Box sx={{ ...row, p: 1.5, color: "#fff", background: HEADER_BG, position: "sticky", top: 0, zIndex: 5,
    borderBottomLeftRadius: 22, borderBottomRightRadius: 22 }}>
    <IconButton onClick={onBack} sx={{ color: "#fff" }}>
      <ArrowBackIcon />
    </IconButton>
    <Typography fontWeight={800} sx={{ flex: 1, textAlign: "center", pr: 5 }}>
      {title}
    </Typography>
  </Box>
);

const Qty = ({ qty, onChange }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 0.35, bgcolor: "#f0fdf4",
    border: "1px solid #bbf7d0", borderRadius: 5, px: 0.25 }}>
    <IconButton size="small" onClick={() => onChange(-1)} sx={{ color: "#15803d" }}>
      <RemoveIcon fontSize="small" />
    </IconButton>
    <Typography fontWeight={800} fontSize={13} sx={{ minWidth: 14, textAlign: "center" }}>
      {qty}
    </Typography>
    <IconButton size="small" onClick={() => onChange(1)} sx={{ color: "#15803d" }}>
      <AddIcon fontSize="small" />
    </IconButton>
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
  const categoryScrollRef = useRef(null);

  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(orderKey));
    } catch {
      return null;
    }
  });
  const [step, setStep] = useState(order ? "success" : "menu");
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "", crop: "" });
  const [orderType, setOrderType] = useState("dinein"); // "dinein" | "delivery" (sirf restaurant)
  const [table, setTable] = useState(""); // customer khud type karta hai
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const autoAddress = useRef("");
  const [placing, setPlacing] = useState(false);
  const [placeErr, setPlaceErr] = useState("");
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    try {
      sessionStorage.removeItem(orderKey);
    } catch {
      // Ignore storage errors.
    }
  }, [orderKey]);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/public/menu/${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) {
          setLoadErr("Couldn't load the products. Please scan the QR code again.");
        }
      });

    return () => {
      active = false;
    };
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

  const isFood = data?.business?.businessType === "RESTAURANT";
  const text = isFood ? FOOD_TEXT : SHOP_TEXT;
  const products = data?.products || [];
  const categories = data?.categories || [];
  const waNumber = data?.business?.whatsappNumber || null;
  const q = query.trim().toLowerCase();

  const visible = products.filter(
    (p) => (cat === "All" || p.categoryId === cat) && (!q || p.name.toLowerCase().includes(q))
  );

  const cartItems = products
    .filter((p) => cart[p.id] > 0)
    .map((p) => ({ ...p, qty: cart[p.id] }));

  const total = cartItems.reduce((s, p) => s + p.price * p.qty, 0);
  const count = cartItems.reduce((s, p) => s + p.qty, 0);

  const categoryCount = (categoryId) => {
    if (categoryId === "All") return products.length;
    return products.filter((p) => p.categoryId === categoryId).length;
  };

  const change = (id, d) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + d) }));

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const dineIn = isFood && orderType === "dinein";

  const phoneOk = /^\d{10}$/.test(form.phone);
  const address = form.address.trim();
  // Fertilizer me crop ka naam note ke saath jata hai
  const note = [form.crop.trim() && `Crop: ${form.crop.trim()}`, form.note.trim()].filter(Boolean).join(", ");
  const hasPlace = dineIn ? !!table.trim() : !!(address || coords);
  const canPlace = form.name.trim() && phoneOk && hasPlace && count > 0;

  // GPS coordinates -> readable address (OpenStreetMap)
  const fillAddress = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      if (!res.ok) throw new Error();

      const found = String((await res.json()).display_name || "").slice(0, 300);
      if (!found) throw new Error();

      const previous = autoAddress.current;
      autoAddress.current = found;

      // Never overwrite an address the customer typed or edited.
      setForm((prev) =>
        !prev.address.trim() || prev.address === previous ? { ...prev, address: found } : prev
      );
    } catch {
      setLocErr("Location added, but we couldn't find the address. Please type it.");
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      return setLocErr("Location isn't supported here. Please type your address.");
    }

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

    // Dine-in me table number hi address field me jata hai, taaki backend badalna na pade
    const orderAddress = dineIn ? `Dine-in - Table ${table.trim()}` : address;
    const orderCoords = dineIn ? null : coords;

    try {
      const res = await fetch(`${API_URL}/public/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          name: form.name.trim(),
          phone: form.phone,
          address: orderAddress,
          location: orderCoords,
          note,
          items: cartItems.map((p) => ({ productId: p.id, quantity: p.qty })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Order failed. Please try again.");
      }

      // First line must stay "confirm <order number>" - the bot reads it.
      const message = [
        `confirm ${json.orderNumber}`,
        "",
        `Name: ${form.name.trim()}`,
        `Mobile: ${form.phone}`,
        ...(dineIn ? [`Dine-in: Table ${table.trim()}`] : []),
        ...(!dineIn && address ? [`Address: ${address}`] : []),
        ...(orderCoords ? [`Location: ${mapLink(orderCoords)}`] : []),
        ...(note ? [`Note: ${note}`] : []),
        "",
        ...cartItems.map((p) => `• ${p.name} x${p.qty} = ${money(p.price * p.qty)}`),
        "",
        `Total: ${money(json.totalAmount)}`,
      ].join("\n");

      const placed = { ...json, message, dineIn };

      setOrder(placed);
      setTracking(null);
      setCart({});
      setStep("success");

      if (waNumber) {
        const url = waLink(waNumber, message);
        if (waWin) {
          waWin.location.href = url;
        } else {
          try {
            sessionStorage.setItem(orderKey, JSON.stringify(placed));
          } catch {
            // Ignore storage errors.
          }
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

  if (loadErr) {
    return (
      <Shell>
        <Alert severity="error" sx={{ m: 2 }}>{loadErr}</Alert>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <Box sx={{ p: 6, textAlign: "center" }}>
          <CircularProgress sx={{ color: GREEN }} />
        </Box>
      </Shell>
    );
  }

  if (data.business.businessType === "FERTILIZER") {
    return (
      <FertilizerStore
        {...{ business: data.business, categories, products, cart, cartItems, count, total, change,
          step, setStep, form, update, phoneOk, canPlace, coords, setCoords, getLocation, locating, locErr,
          placeOrder, placing, placeErr, order, tracking, waNumber }}
      />
    );
  }

  if (step === "menu") {
    const categoryItems = [{ id: "All", name: "All" }, ...categories];

    return (
      <Shell>
        {/* Store header */}
        <Box sx={{ color: "#fff", px: 2.5, pt: 3, pb: 3.2, borderBottomLeftRadius: 22, borderBottomRightRadius: 22,
          background: HEADER_BG }}>
          <Typography variant="h5" fontWeight={900} letterSpacing={-0.4}>
            {data.business.name}
          </Typography>
          <Typography sx={{ opacity: 0.78, mt: 0.5, fontSize: 14 }}>
            {data.business.tagline || text.tagline}
          </Typography>
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.7, mt: 1.5, px: 1.2, py: 0.55,
            borderRadius: 10, bgcolor: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.12)" }}>
            <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "#4ade80" }} />
            <Typography fontSize={11} fontWeight={600} sx={{ color: "#e5e7eb" }}>
              {text.badge}
            </Typography>
          </Box>
        </Box>

        {/* Sticky search and category navigation */}
        <Box sx={{ position: "sticky", top: 0, bgcolor: "#fff", zIndex: 4, pt: 1.5, pb: 1.3,
          boxShadow: "0 5px 15px rgba(15,23,42,.045)" }}>
          <Box sx={{ px: 1.5 }}>
            <TextField
              type="search"
              size="small"
              fullWidth
              placeholder={text.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: "#6b7280" }} />
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: 10,
                  bgcolor: "#f8fafc",
                  fontSize: 14,
                  "& fieldset": { borderColor: "#e5e7eb" },
                  "&:hover fieldset": { borderColor: "#bbf7d0" },
                  "&.Mui-focused fieldset": { borderColor: GREEN, borderWidth: 1 },
                },
              }}
            />
          </Box>

          <Box sx={{ px: 1.8, mt: 1.7, mb: 0.8 }}>
            <Box sx={{ ...row, mb: 1 }}>
              <Typography fontSize={13} fontWeight={800} color="#111827" letterSpacing={0.1}>
                {text.explore}
              </Typography>
              <Typography fontSize={11} color="#9ca3af">
                Swipe to see more
              </Typography>
            </Box>

            <Box
              ref={categoryScrollRef}
              sx={{ display: "flex", alignItems: "center", gap: 1, overflowX: "auto", overflowY: "hidden",
                whiteSpace: "nowrap", pb: 0.4, scrollBehavior: "smooth", WebkitOverflowScrolling: "touch",
                scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
            >
              {categoryItems.map((c) => {
                const selected = cat === c.id;

                return (
                  <Button
                    key={c.id}
                    disableElevation
                    onClick={() => setCat(c.id)}
                    sx={{
                      flex: "0 0 auto",
                      minWidth: "auto",
                      minHeight: 37,
                      px: 1.8,
                      py: 0.8,
                      borderRadius: 10,
                      textTransform: "none",
                      fontSize: 12,
                      fontWeight: selected ? 800 : 650,
                      letterSpacing: 0,
                      color: selected ? "#fff" : "#4b5563",
                      bgcolor: selected ? "#17251f" : "#f3f4f6",
                      border: selected ? "1px solid #17251f" : "1px solid #edf0f2",
                      boxShadow: selected ? "0 4px 10px rgba(23,37,31,.16)" : "none",
                      "&:hover": { bgcolor: selected ? "#17251f" : "#e9edef" },
                      transition: "all .18s ease",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.65 }}>
                      {c.name}
                      <Box component="span" sx={{ minWidth: 17, height: 17, px: 0.35, display: "inline-flex",
                        alignItems: "center", justifyContent: "center", borderRadius: 10, fontSize: 9, fontWeight: 800,
                        bgcolor: selected ? "rgba(255,255,255,.18)" : "#e5e7eb",
                        color: selected ? "#fff" : "#6b7280" }}>
                        {categoryCount(c.id)}
                      </Box>
                    </Box>
                  </Button>
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* Product grid */}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.35,
          px: 1.5, pt: 1.4, pb: 2 }}>
          {visible.map((p) => (
            <Box
              key={p.id}
              sx={{ ...card, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0,
                transition: "transform .18s ease, box-shadow .18s ease", "&:active": { transform: "scale(.985)" } }}
            >
              {/* Food photo poora card bharta hai, mobile photo bina kate dikhti hai */}
              <Box
                component="img"
                src={p.imageUrl || "https://placehold.co/300x200?text=Product"}
                alt={p.name}
                loading="lazy"
                sx={{ width: "100%", height: 150, display: "block", bgcolor: "#fff", boxSizing: "border-box",
                  objectFit: isFood ? "cover" : "contain", pt: isFood ? 0 : 1 }}
              />
              <Box sx={{ p: 1.15, flex: 1, display: "flex", flexDirection: "column" }}>
                {/* lamba naam 2 line me */}
                <Typography fontWeight={750} fontSize={13} color="#1f2937" sx={{ ...clamp(2), lineHeight: 1.35 }}>
                  {p.name}
                </Typography>
                {p.caption && (
                  <Typography fontSize={11} color="#6b7280" sx={{ ...clamp(2), lineHeight: 1.45, mt: 0.4 }}>
                    {p.caption}
                  </Typography>
                )}
                <Box sx={{ ...row, mt: "auto", pt: 0.9 }}>
                  <Typography fontWeight={850} fontSize={14} color="#111827">
                    {money(p.price)}
                  </Typography>
                  {cart[p.id] ? (
                    <Qty qty={cart[p.id]} onChange={(d) => change(p.id, d)} />
                  ) : (
                    <IconButton
                      size="small"
                      onClick={() => change(p.id, 1)}
                      sx={{ width: 31, height: 31, bgcolor: GREEN, color: "#fff",
                        boxShadow: "0 3px 8px rgba(22,163,74,.2)", "&:hover": { bgcolor: "#15803d" } }}
                    >
                      <AddIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              </Box>
            </Box>
          ))}
        </Box>

        {!visible.length && (
          <Box sx={{ p: 5, textAlign: "center" }}>
            <Typography fontWeight={700} color="#374151">
              {q ? "No items match your search." : "No items in this category yet."}
            </Typography>
            <Typography fontSize={12} color="text.secondary" sx={{ mt: 0.6 }}>
              Try another category or search item.
            </Typography>
          </Box>
        )}

        {/* Floating cart bar */}
        {count > 0 && (
          <Box sx={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%",
            maxWidth: 480, boxSizing: "border-box", p: 1.5, bgcolor: "rgba(255,255,255,.96)",
            backdropFilter: "blur(12px)", borderTop: "1px solid #edf0f2", zIndex: 6 }}>
            <Button
              fullWidth
              size="large"
              variant="contained"
              onClick={() => setStep("cart")}
              sx={solid}
              startIcon={
                <Badge badgeContent={count} color="error">
                  <ShoppingCartIcon />
                </Badge>
              }
            >
              View Cart • {money(total)}
            </Button>
          </Box>
        )}
      </Shell>
    );
  }

  if (step === "cart") {
    return (
      <Shell>
        <TopBar title="Your Cart" onBack={() => setStep("menu")} />
        <Box sx={{ p: 1.5, display: "grid", gap: 1.35 }}>
          {cartItems.map((p) => (
            <Box key={p.id} sx={{ ...card, ...row, p: 1.15, gap: 1.2 }}>
              <Box
                component="img"
                src={p.imageUrl || "https://placehold.co/120x120?text=Product"}
                alt=""
                sx={{ width: 68, height: 68, flexShrink: 0, borderRadius: "12px",
                  objectFit: isFood ? "cover" : "contain" }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={750} fontSize={13} sx={clamp(2)}>{p.name}</Typography>
                {p.caption && (
                  <Typography fontSize={11} color="#6b7280" sx={clamp(1)}>{p.caption}</Typography>
                )}
                <Box sx={{ ...row, mt: 0.8 }}>
                  <Typography fontWeight={850} fontSize={14}>{money(p.price * p.qty)}</Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Qty qty={p.qty} onChange={(d) => change(p.id, d)} />
                    <IconButton size="small" color="error" onClick={() => change(p.id, -p.qty)}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              </Box>
            </Box>
          ))}

          {!cartItems.length && (
            <Typography sx={{ py: 6, textAlign: "center" }} color="text.secondary">
              Your cart is empty.
            </Typography>
          )}

          <Box sx={{ ...card, ...row, p: 1.8 }}>
            <Typography fontWeight={700}>Total Amount</Typography>
            <Typography fontWeight={850}>{money(total)}</Typography>
          </Box>

          <Button
            fullWidth
            size="large"
            variant="contained"
            disabled={!cartItems.length}
            onClick={() => setStep("confirm")}
            sx={{ ...solid, mt: 1 }}
          >
            Place Order
          </Button>
        </Box>
      </Shell>
    );
  }

  if (step === "confirm") {
    return (
      <Shell>
        <TopBar title="Confirm Your Order" onBack={() => setStep("cart")} />
        <Box sx={{ p: 2, display: "grid", gap: 1.5 }}>
          {/* Sirf restaurant: table par baithe hain ya ghar par mangwana hai */}
          {isFood && (
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
              {[
                { id: "dinein", label: "At Restaurant", icon: <TableRestaurantIcon /> },
                { id: "delivery", label: "Home Delivery", icon: <DeliveryDiningIcon /> },
              ].map((o) => (
                <Button
                  key={o.id}
                  variant={orderType === o.id ? "contained" : "outlined"}
                  startIcon={o.icon}
                  onClick={() => setOrderType(o.id)}
                  sx={orderType === o.id ? solid : outline}
                >
                  {o.label}
                </Button>
              ))}
            </Box>
          )}

          {dineIn && (
            <TextField
              label="Table Number"
              placeholder="e.g. 5 or A2"
              sx={field}
              value={table}
              inputProps={{ maxLength: 10 }}
              helperText="Type the number written on your table"
              onChange={(e) => setTable(e.target.value)}
            />
          )}

          <TextField label="Name" autoComplete="name" sx={field} value={form.name}
            onChange={(e) => update("name", e.target.value)} />

          <TextField
            label="Mobile (WhatsApp)"
            type="tel"
            autoComplete="tel"
            sx={field}
            value={form.phone}
            inputProps={{ inputMode: "numeric", maxLength: 10 }}
            onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
            error={!!form.phone && !phoneOk}
            helperText={
              form.phone && !phoneOk ? "Enter a 10-digit number" : "Order updates will be sent to this number"
            }
          />

          {!dineIn && (
            <>
              <Button variant="outlined" startIcon={<MyLocationIcon />} onClick={getLocation}
                disabled={locating} sx={outline}>
                {locating ? "Getting location..." : coords ? "Update my location" : "Use my current location"}
              </Button>

              {coords && (
                <Alert severity="success" onClose={() => setCoords(null)}>
                  Location added.{" "}
                  <a href={mapLink(coords)} target="_blank" rel="noreferrer">
                    Check on map
                  </a>
                </Alert>
              )}

              {locErr && <Alert severity="warning">{locErr}</Alert>}

              {coords && (
                <Typography variant="caption" color="text.secondary">
                  Address data © OpenStreetMap contributors
                </Typography>
              )}

              <TextField
                label="Delivery Address"
                multiline
                minRows={3}
                autoComplete="street-address"
                sx={field}
                value={form.address}
                inputProps={{ maxLength: 300 }}
                helperText="Check the address and add your house no. / landmark"
                onChange={(e) => update("address", e.target.value)}
              />
            </>
          )}

          <TextField
            label="Suggestions (optional)"
            multiline
            minRows={2}
            placeholder={text.note}
            sx={field}
            value={form.note}
            inputProps={{ maxLength: 150 }}
            onChange={(e) => update("note", e.target.value)}
          />

          <Box sx={{ ...card, p: 1.8, display: "grid", gap: 0.8 }}>
            <Typography fontWeight={800} fontSize={13}>
              Order Items
            </Typography>

            {cartItems.map((p) => (
              <Box key={p.id} sx={row}>
                <Typography fontSize={14}>{p.name}</Typography>
                <Typography fontSize={14} color="text.secondary" noWrap>
                  x{p.qty} &nbsp; {money(p.price * p.qty)}
                </Typography>
              </Box>
            ))}

            <Box sx={{ ...row, pt: 1.2, borderTop: "1px solid #e5e7eb" }}>
              <Typography fontWeight={700}>Total Amount</Typography>
              <Typography fontWeight={850}>{money(total)}</Typography>
            </Box>
          </Box>

          {placeErr && <Alert severity="error">{placeErr}</Alert>}

          <Button
            size="large"
            variant="contained"
            disabled={!canPlace || placing}
            onClick={placeOrder}
            startIcon={waNumber && !placing ? <WhatsAppIcon /> : null}
            sx={solid}
          >
            {placing ? (
              <CircularProgress size={24} color="inherit" />
            ) : waNumber ? (
              "Confirm & Send on WhatsApp"
            ) : (
              "Confirm Order"
            )}
          </Button>
        </Box>
      </Shell>
    );
  }

  if (step === "success") {
    return (
      <Shell>
        <Box sx={{ p: 4, pt: 10, textAlign: "center" }}>
          <CheckCircleIcon sx={{ fontSize: 96, color: GREEN }} />
          <Typography variant="h5" fontWeight={800} sx={{ mt: 2 }}>
            {waNumber ? "One last step!" : "Order Placed Successfully!"}
          </Typography>
          <Typography sx={{ mt: 1.5 }} color="text.secondary">
            {waNumber ? (
              <>
                Press <b>Send</b> in WhatsApp to send order <b>#{order.orderNumber}</b> to the{" "}
                {isFood ? "restaurant" : "store"}.
              </>
            ) : (
              <>
                Your order <b>#{order.orderNumber}</b> is received.
              </>
            )}
          </Typography>

          <WhatsAppButton number={waNumber} text={order.message} label="Send order on WhatsApp" />

          <Button fullWidth size="large" variant="contained" onClick={() => setStep("track")}
            sx={{ ...solid, mt: 1.5 }}>
            Track Order
          </Button>
        </Box>
      </Shell>
    );
  }

  const place = isFood ? "restaurant" : "store";
  const LABEL = {
    NEW: `Order received. Waiting for the ${place} to accept`,
    CONFIRMED: "Order accepted",
    PROCESSING: text.processing,
    READY: "Your order is ready!",
    SHIPPED: "Your order is on the way",
    COMPLETED: order.dineIn ? "Order served. Enjoy your meal!" : "Order delivered. Thank you!",
    CANCELLED: `Sorry, the ${place} couldn't accept your order`,
  };

  return (
    <Shell>
      <TopBar title={`Order #${order.orderNumber}`} onBack={() => setStep("menu")} />

      <Box sx={{ p: 3, textAlign: "center" }}>
        {!tracking ? (
          <CircularProgress sx={{ color: GREEN }} />
        ) : (
          <>
            <Chip
              label={tracking.status}
              sx={{ bgcolor: tracking.status === "CANCELLED" ? "#fee2e2" : "#dcfce7", fontWeight: 700 }}
            />

            <Typography sx={{ mt: 2 }} fontWeight={600}>
              {LABEL[tracking.status]}
            </Typography>

            <Box sx={{ mt: 3, textAlign: "left" }}>
              {(tracking.timelines || []).map((t, i) => (
                <Typography key={i} variant="body2" color="text.secondary" sx={{ py: 0.4 }}>
                  {new Date(t.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{" "}
                  — {t.status}
                </Typography>
              ))}
            </Box>

            <WhatsAppButton
              number={waNumber}
              text={tracking.status === "NEW" ? order.message : "track"}
              label={tracking.status === "NEW" ? "Send order on WhatsApp" : "Get updates on WhatsApp"}
            />
          </>
        )}
      </Box>
    </Shell>
  );
}