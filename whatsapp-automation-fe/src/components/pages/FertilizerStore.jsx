// src/pages/FertilizerStore.jsx
// Sirf businessType === "FERTILIZER" ke liye UI. Order logic PublicMenuPage me hi hai.
import { useEffect, useState } from "react";
import { Alert, Badge, Box, Button, CircularProgress, IconButton, InputBase, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckIcon from "@mui/icons-material/Check";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import GrassIcon from "@mui/icons-material/Grass";
import HeadsetMicIcon from "@mui/icons-material/HeadsetMic";
import HomeIcon from "@mui/icons-material/Home";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import PersonIcon from "@mui/icons-material/Person";
import PhoneIcon from "@mui/icons-material/Phone";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

const G = "#0a8a2a";
const DG = "#0b5d1e";
const LIGHT = "#e8f9e8";
const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const waLink = (n, t) => `https://wa.me/${n}?text=${encodeURIComponent(t)}`;
const flex = { display: "flex", alignItems: "center", gap: 1 };
const card = { border: "1px solid #e5e7eb", borderRadius: "16px", bgcolor: "#fff", p: 1.5, mb: 1.5 };
const mainBtn = {
  bgcolor: G, color: "#fff", borderRadius: "30px", py: 1.3, textTransform: "none", fontWeight: 800,
  "&:hover": { bgcolor: DG }, "&.Mui-disabled": { bgcolor: "#a7d5b1", color: "#fff" },
};
const lineBtn = { color: G, border: `1.5px solid ${G}`, borderRadius: "14px", py: 1, textTransform: "none", fontWeight: 800 };

const icon = (name = "") => {
  if (/खाद|fert|urea|dap|npk/i.test(name)) return "🌾";
  if (/बीज|seed/i.test(name)) return "🌱";
  if (/दवा|pest|spray|insect/i.test(name)) return "🧴";
  return "📦";
};

const Photo = ({ p, size }) =>
  p.imageUrl ? (
    <Box component="img" src={p.imageUrl} alt={p.name} loading="lazy"
      sx={{ width: size, height: size, maxWidth: "100%", objectFit: "contain", flexShrink: 0 }} />
  ) : (
    <Box sx={{ width: size, height: size, maxWidth: "100%", flexShrink: 0, display: "flex",
      alignItems: "center", justifyContent: "center", fontSize: 40 }}>🌾</Box>
  );

const Qty = ({ qty, onChange }) => (
  <Box sx={{ display: "inline-flex", alignItems: "center", border: "1px solid #d1e7d5", borderRadius: "20px" }}>
    <IconButton size="small" aria-label="Less" onClick={() => onChange(-1)} sx={{ color: G }}><RemoveIcon fontSize="small" /></IconButton>
    <Typography fontWeight={800} sx={{ minWidth: 30, textAlign: "center" }}>{qty}</Typography>
    <IconButton size="small" aria-label="More" onClick={() => onChange(1)} sx={{ color: G }}><AddIcon fontSize="small" /></IconButton>
  </Box>
);

const Heading = ({ Icon, title, sub }) => (
  <Box sx={{ ...flex, gap: 1.5, mb: 1.5 }}>
    <Icon sx={{ fontSize: 40, color: G }} />
    <Box>
      <Typography fontWeight={900} fontSize={20}>{title}</Typography>
      <Typography fontSize={13} color="text.secondary">{sub}</Typography>
    </Box>
  </Box>
);

const Field = ({ Icon, label, required, error, ...props }) => (
  <Box component="label" sx={{ ...flex, gap: 1.5, ...card, py: 0.8, mb: 1.2, borderColor: error ? "#dc2626" : "#e5e7eb",
    "&:focus-within": { borderColor: G } }}>
    <Icon sx={{ color: "#334155" }} />
    <Box sx={{ flex: 1 }}>
      <Typography fontSize={13} fontWeight={700}>
        {label} {required && <Box component="span" sx={{ color: "#dc2626" }}>*</Box>}
      </Typography>
      <InputBase fullWidth sx={{ fontSize: 14 }} {...props} />
      {error && <Typography fontSize={11} color="error">{error}</Typography>}
    </Box>
  </Box>
);

export default function FertilizerStore({
  business, categories, products, cart, cartItems, count, total, change,
  step, setStep, form, update, phoneOk, canPlace, coords, setCoords, getLocation, locating, locErr,
  placeOrder, placing, placeErr, order, tracking, waNumber,
}) {
  const [lang, setLang] = useState("en");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState(null);
  const [sort, setSort] = useState("popular");
  const t = (en, hi) => (lang === "hi" ? hi : en);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, cat]);

  const q = query.trim().toLowerCase();
  const list = products
    .filter((p) => (!cat || p.categoryId === cat) && (!q || p.name.toLowerCase().includes(q)))
    .sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : 0));
  const catName = categories.find((c) => c.id === cat)?.name;

  const goHome = () => { setCat(null); setStep("menu"); };
  const back = () => {
    if (step === "confirm") return setStep("cart");
    goHome();
  };
  const showBack = step !== "menu" || cat;

  const help = waNumber
    ? { component: "a", href: waLink(waNumber, "Help"), target: "_blank", rel: "noopener noreferrer" }
    : {};

  let body;

  if (step === "menu") {
    body = (
      <Box sx={{ pb: count ? 11 : 3 }}>
        {!cat && (
          <Box sx={{ position: "relative", borderRadius: "18px", overflow: "hidden", p: 2, pb: 4, mb: 1.5,
            background: "linear-gradient(180deg, #e0f2fe 0%, #f0fdf4 60%, #bbf7d0 100%)" }}>
            <Typography fontWeight={900} fontSize={24} lineHeight={1.3} color={DG} sx={{ maxWidth: "75%" }}>
              {t("Better inputs, better harvest", "खेती होगी और भी बेहतर")}
            </Typography>
            <Box sx={{ display: "inline-block", mt: 1, px: 1.5, py: 0.5, borderRadius: "20px", bgcolor: DG, color: "#fff", fontSize: 13, fontWeight: 700 }}>
              {t("Fertilizer, seeds & pesticides", "सही खाद – बेहतर उपज")}
            </Box>
            <Box aria-hidden sx={{ position: "absolute", right: 14, bottom: 6, fontSize: 52 }}>🚜</Box>
          </Box>
        )}

        <Box sx={{ ...flex, ...card, borderRadius: "30px", py: 0.6 }}>
          <SearchIcon sx={{ color: "#64748b" }} />
          <InputBase fullWidth value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search products...", "उत्पाद खोजें...")} />
        </Box>

        {!cat && !q && categories.length > 0 && (
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.2, mb: 2 }}>
            {categories.map((c) => {
              const first = products.find((p) => p.categoryId === c.id && p.imageUrl);
              return (
                <Button key={c.id} onClick={() => setCat(c.id)} sx={{ ...card, mb: 0, flexDirection: "column",
                  textTransform: "none", color: "#111827", fontWeight: 800 }}>
                  {first ? <Photo p={first} size={80} /> : <Box sx={{ fontSize: 48, height: 80 }}>{icon(c.name)}</Box>}
                  {c.name}
                </Button>
              );
            })}
          </Box>
        )}

        <Box sx={{ ...flex, justifyContent: "space-between", mb: 1.2 }}>
          <Typography fontWeight={900}>{catName || t("All Products", "सभी उत्पाद")}</Typography>
          <Box component="select" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}
            sx={{ border: "1px solid #d1d5db", borderRadius: "10px", p: 0.8, bgcolor: "#fff" }}>
            <option value="popular">{t("Default", "सामान्य")}</option>
            <option value="low">{t("Price: Low to High", "कम दाम पहले")}</option>
            <option value="high">{t("Price: High to Low", "ज़्यादा दाम पहले")}</option>
          </Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.2 }}>
          {list.map((p) => (
            <Box key={p.id} sx={{ ...card, mb: 0, display: "flex", flexDirection: "column", alignItems: "center", minWidth: 0 }}>
              <Photo p={p} size={120} />
              <Box sx={{ alignSelf: "stretch", mt: 1, mb: 1 }}>
                <Typography fontWeight={800} fontSize={14} lineHeight={1.3}>{p.name}</Typography>
                {p.unit && <Typography fontSize={12} color="text.secondary">({p.unit})</Typography>}
                <Typography fontWeight={900} color={G}>{money(p.price)}</Typography>
              </Box>
              <Box sx={{ mt: "auto", alignSelf: "stretch", textAlign: "center" }}>
                {cart[p.id] ? (
                  <Qty qty={cart[p.id]} onChange={(d) => change(p.id, d)} />
                ) : (
                  <Button fullWidth onClick={() => change(p.id, 1)} endIcon={<AddIcon />} sx={{ ...mainBtn, py: 0.5 }}>
                    {t("Add", "जोड़ें")}
                  </Button>
                )}
              </Box>
            </Box>
          ))}
        </Box>
        {!list.length && <Typography sx={{ textAlign: "center", py: 5 }}>{t("No products found.", "कोई उत्पाद नहीं मिला।")}</Typography>}

        {count > 0 && (
          <Box sx={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480,
            boxSizing: "border-box", p: 1.5, bgcolor: "#fff", borderTop: "1px solid #e5e7eb", zIndex: 6 }}>
            <Button fullWidth onClick={() => setStep("cart")} sx={mainBtn} startIcon={<ShoppingCartIcon />}>
              {count} {t(count === 1 ? "item" : "items", "आइटम")} • {money(total)} — {t("View Cart", "कार्ट देखें")}
            </Button>
          </Box>
        )}
      </Box>
    );
  } else if (step === "cart") {
    body = (
      <>
        <Heading Icon={ShoppingCartIcon} title={t("My Cart", "मेरी कार्ट")} sub={t("Review your items", "अपने आइटम जाँचें")} />
        {cartItems.map((p) => (
          <Box key={p.id} sx={{ ...card, ...flex, gap: 1.5 }}>
            <Photo p={p} size={100} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={800}>{p.name}</Typography>
              {p.unit && <Typography fontSize={13}>({p.unit})</Typography>}
              <Typography fontWeight={900} fontSize={20} color={G} sx={{ mb: 0.8 }}>{money(p.price)}</Typography>
              <Box sx={{ ...flex, justifyContent: "space-between" }}>
                <Qty qty={p.qty} onChange={(d) => change(p.id, d)} />
                <IconButton aria-label="Remove" color="error" onClick={() => change(p.id, -p.qty)}><DeleteOutlineIcon /></IconButton>
              </Box>
            </Box>
          </Box>
        ))}
        {!cartItems.length && <Typography sx={{ textAlign: "center", py: 5 }}>{t("Your cart is empty.", "आपकी कार्ट खाली है।")}</Typography>}

        <Box sx={{ ...card, ...flex, justifyContent: "space-between", bgcolor: "#f8fafc" }}>
          <Typography fontWeight={800}>कुल रकम / Total Amount</Typography>
          <Typography fontWeight={900} fontSize={24} color={G}>{money(total)}</Typography>
        </Box>

        <Button fullWidth disabled={!count} onClick={() => setStep("confirm")} sx={{ ...mainBtn, borderRadius: "16px", mb: 1.5 }}
          startIcon={<ShoppingBagIcon />} endIcon={<ArrowForwardIcon />}>
          <Box>
            {t("Proceed to Checkout", "चेकआउट के लिए आगे बढ़ें")}
            {lang === "en" && <Box sx={{ fontSize: 12, fontWeight: 500 }}>चेकआउट के लिए आगे बढ़ें</Box>}
          </Box>
        </Button>

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", bgcolor: LIGHT, borderRadius: "16px", py: 1.5, mb: 1.5, textAlign: "center" }}>
          {[[VerifiedUserIcon, t("Secure & Trusted", "सुरक्षित और भरोसेमंद")], [LocalShippingIcon, t("Home Delivery", "घर तक डिलीवरी")]].map(([I, label]) => (
            <Box key={label} sx={{ borderRight: "1px solid #c7e5c9", px: 0.5 }}>
              <I sx={{ color: G }} />
              <Typography fontSize={12} fontWeight={700}>{label}</Typography>
            </Box>
          ))}
          <Box {...help} sx={{ color: "inherit", textDecoration: "none", px: 0.5 }}>
            <HeadsetMicIcon sx={{ color: G }} />
            <Typography fontSize={12} fontWeight={700}>{t("Need Help? Contact Us", "मदद चाहिए? संपर्क करें")}</Typography>
          </Box>
        </Box>

        <Button fullWidth onClick={goHome} sx={lineBtn} startIcon={<HomeIcon />}>
          <Box>
            {t("Continue Shopping", "खरीदारी जारी रखें")}
            {lang === "en" && <Box sx={{ fontSize: 12, fontWeight: 500 }}>खरीदारी जारी रखें</Box>}
          </Box>
        </Button>
        <Box aria-hidden sx={{ mt: 2, textAlign: "center", fontSize: 40, borderRadius: "50% 50% 0 0 / 40px 40px 0 0", bgcolor: LIGHT, pt: 3 }}>
          🌾🌱🚜🌱🌾
        </Box>
      </>
    );
  } else if (step === "confirm") {
    body = (
      <>
        <Box sx={card}>
          <Heading Icon={LocationOnIcon} title={t("Delivery Details", "डिलीवरी की जानकारी")}
            sub={t("Please fill your delivery information", "अपनी डिलीवरी की जानकारी भरें")} />
          <Field Icon={PersonIcon} label={t("Name", "नाम")} required autoComplete="name" value={form.name}
            onChange={(e) => update("name", e.target.value)} placeholder={t("Enter your name", "अपना नाम लिखें")} />
          <Field Icon={PhoneIcon} label={t("Mobile (WhatsApp)", "मोबाइल (WhatsApp)")} required type="tel" autoComplete="tel"
            value={form.phone} inputProps={{ inputMode: "numeric", maxLength: 10 }}
            onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder={t("Enter mobile number", "मोबाइल नंबर लिखें")}
            error={form.phone && !phoneOk ? t("Enter a 10-digit number", "10 अंकों का नंबर लिखें") : ""} />
          <Button fullWidth onClick={getLocation} disabled={locating} startIcon={<MyLocationIcon />}
            sx={{ bgcolor: LIGHT, color: DG, borderRadius: "14px", py: 1.2, mb: 1.2, textTransform: "none", fontWeight: 800 }}>
            {locating ? t("Getting location...", "लोकेशन ले रहे हैं...")
              : coords ? t("Update my location", "लोकेशन अपडेट करें") : t("Use my current location", "मेरी लोकेशन इस्तेमाल करें")}
          </Button>
          {coords && (
            <Alert severity="success" onClose={() => setCoords(null)} sx={{ mb: 1.2 }}>
              {t("Location added.", "लोकेशन जुड़ गई।")} Address data © OpenStreetMap contributors
            </Alert>
          )}
          {locErr && <Alert severity="warning" sx={{ mb: 1.2 }}>{locErr}</Alert>}
          <Field Icon={HomeIcon} label={t("Delivery Address", "डिलीवरी का पता")} required multiline autoComplete="street-address"
            value={form.address} inputProps={{ maxLength: 300 }} onChange={(e) => update("address", e.target.value)}
            placeholder={t("Enter your full address", "गाँव सहित पूरा पता लिखें")} />
          <Field Icon={GrassIcon} label={t("Crop Name (Optional)", "फसल का नाम (वैकल्पिक)")} value={form.crop}
            inputProps={{ maxLength: 40 }} onChange={(e) => update("crop", e.target.value)}
            placeholder={t("e.g. Wheat, Rice, Maize", "जैसे गेहूं, धान, मक्का")} />
          <Field Icon={DescriptionOutlinedIcon} label={t("Suggestions (Optional)", "सुझाव (वैकल्पिक)")} multiline
            value={form.note} inputProps={{ maxLength: 90 }} onChange={(e) => update("note", e.target.value)}
            placeholder={t("Any special instruction...", "कोई खास निर्देश...")} />
        </Box>

        <Box sx={{ ...card, p: 0, overflow: "hidden" }}>
          <Box sx={{ ...flex, bgcolor: LIGHT, color: DG, p: 1.5 }}>
            <DescriptionOutlinedIcon />
            <Typography fontWeight={900}>{t("Order Summary", "ऑर्डर का विवरण")}</Typography>
          </Box>
          <Box sx={{ p: 1.5 }}>
            {cartItems.map((p) => (
              <Box key={p.id} sx={{ ...flex, mb: 1 }}>
                <Photo p={p} size={72} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography fontWeight={800} fontSize={14}>{p.name}</Typography>
                  {p.unit && <Typography fontSize={12}>({p.unit})</Typography>}
                  <Typography fontWeight={900} color={G}>{money(p.price)}</Typography>
                </Box>
                <Qty qty={p.qty} onChange={(d) => change(p.id, d)} />
              </Box>
            ))}
            <Box sx={{ ...flex, justifyContent: "space-between", borderTop: "1px solid #e5e7eb", pt: 1 }}>
              <Typography fontWeight={900}>{t("Total Amount", "कुल रकम")}</Typography>
              <Typography fontWeight={900} fontSize={20} color={G}>{money(total)}</Typography>
            </Box>
          </Box>
        </Box>

        {placeErr && <Alert severity="error" sx={{ mb: 1.5 }}>{placeErr}</Alert>}

        <Button fullWidth disabled={!canPlace || placing} onClick={placeOrder} sx={mainBtn}
          startIcon={waNumber && !placing ? <WhatsAppIcon /> : null}>
          {placing ? <CircularProgress size={24} color="inherit" /> : waNumber ? (
            <Box>
              {t("Confirm & Send on WhatsApp", "कन्फर्म करें और WhatsApp पर भेजें")}
              <Box sx={{ fontSize: 11, fontWeight: 500 }}>{t("Your order will be sent to us on WhatsApp", "आपका ऑर्डर WhatsApp पर हमें मिलेगा")}</Box>
            </Box>
          ) : t("Confirm Order", "ऑर्डर कन्फर्म करें")}
        </Button>
      </>
    );
  } else if (step === "success") {
    body = (
      <Box sx={{ textAlign: "center", pt: 4 }}>
        <Box sx={{ width: 100, height: 100, borderRadius: "50%", bgcolor: G, color: "#fff", mx: "auto",
          display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckIcon sx={{ fontSize: 64 }} />
        </Box>
        <Typography fontWeight={900} fontSize={22} sx={{ mt: 2 }}>
          {waNumber ? t("One last step!", "बस एक आखिरी कदम!") : t("Order Placed Successfully!", "ऑर्डर हो गया!")}
        </Typography>
        <Typography sx={{ mt: 1.5, mb: 3 }}>
          {t("Your order", "आपका ऑर्डर")} <b>#{order.orderNumber}</b>{" "}
          {waNumber ? t("— press Send in WhatsApp to send it to us.", "हमें भेजने के लिए WhatsApp में Send दबाएँ।")
            : t("is received.", "मिल गया है।")}
        </Typography>
        {waNumber && (
          <Button fullWidth component="a" href={waLink(waNumber, order.message)} target="_blank" rel="noopener noreferrer"
            startIcon={<WhatsAppIcon />} sx={{ ...lineBtn, mb: 1.5 }}>
            {t("Send order on WhatsApp", "WhatsApp पर ऑर्डर भेजें")}
          </Button>
        )}
        <Button fullWidth onClick={() => setStep("track")} startIcon={<LocalShippingIcon />} sx={{ ...mainBtn, mb: 1.5 }}>
          {t("Track Order", "ऑर्डर ट्रैक करें")}
        </Button>
        <Button fullWidth onClick={goHome} startIcon={<ShoppingCartIcon />} sx={lineBtn}>
          {t("Continue Shopping", "खरीदारी जारी रखें")}
        </Button>
      </Box>
    );
  } else {
    const RANK = { NEW: 0, CONFIRMED: 1, PROCESSING: 2, READY: 2, SHIPPED: 3, COMPLETED: 4 };
    const STEPS = [
      [["NEW"], t("Order Placed", "ऑर्डर मिला")],
      [["CONFIRMED"], t("Confirmed", "स्वीकार हुआ")],
      [["PROCESSING", "READY"], t("Packing", "पैकिंग")],
      [["SHIPPED"], t("On the way", "रास्ते में")],
      [["COMPLETED"], t("Delivered", "पहुँच गया")],
    ];
    body = !tracking ? (
      <Box sx={{ textAlign: "center", py: 6 }}><CircularProgress sx={{ color: G }} /></Box>
    ) : (
      <>
        <Box sx={{ ...card, bgcolor: tracking.status === "CANCELLED" ? "#b91c1c" : G, color: "#fff" }}>
          <Typography fontWeight={900} fontSize={18}>{t("Order", "ऑर्डर")} #{order.orderNumber}</Typography>
          <Typography>
            {tracking.status === "CANCELLED" ? t("Cancelled", "रद्द हो गया") : STEPS[RANK[tracking.status] ?? 0][1]}
          </Typography>
        </Box>
        {tracking.status !== "CANCELLED" && (
          <Box sx={card}>
            {STEPS.map(([keys, label], i) => {
              const done = i <= (RANK[tracking.status] ?? 0);
              const at = (tracking.timelines || []).find((x) => keys.includes(x.status))?.createdAt;
              return (
                <Box key={label} sx={{ display: "flex", gap: 1.5 }}>
                  <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <Box sx={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${done ? G : "#cbd5e1"}`,
                      bgcolor: done ? G : "#fff", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {done && <CheckIcon sx={{ fontSize: 17 }} />}
                    </Box>
                    {i < STEPS.length - 1 && <Box sx={{ width: 2, flex: 1, minHeight: 24, bgcolor: done ? G : "#e2e8f0" }} />}
                  </Box>
                  <Box sx={{ pb: 2 }}>
                    <Typography fontWeight={800}>{label}</Typography>
                    {at && (
                      <Typography fontSize={12} color="text.secondary">
                        {new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </Typography>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}
        {waNumber && (
          <Button fullWidth component="a" target="_blank" rel="noopener noreferrer" startIcon={<WhatsAppIcon />} sx={lineBtn}
            href={waLink(waNumber, tracking.status === "NEW" ? order.message : "track")}>
            {tracking.status === "NEW" ? t("Send order on WhatsApp", "WhatsApp पर ऑर्डर भेजें") : t("Get updates on WhatsApp", "WhatsApp पर अपडेट पाएँ")}
          </Button>
        )}
      </>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#eef0f2", display: "flex", justifyContent: "center" }}>
      <Box sx={{ width: "100%", maxWidth: 480, minHeight: "100vh", bgcolor: DG }}>
        <Box sx={{ ...flex, color: "#fff", px: 1.5, py: 1.5 }}>
          {showBack && <IconButton aria-label="Back" onClick={back} sx={{ color: "#fff" }}><ArrowBackIcon /></IconButton>}
          <Box aria-hidden sx={{ fontSize: 30 }}>🌿</Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography fontWeight={800} fontSize={15} lineHeight={1.25}>{business.name}</Typography>
            <Typography fontSize={12}>{business.tagline || "Fertilizer & Seeds"}</Typography>
          </Box>
          <Box sx={{ display: "flex", bgcolor: "rgba(255,255,255,.15)", borderRadius: "20px", p: 0.3 }}>
            {[["hi", "हिंदी"], ["en", "EN"]].map(([k, label]) => (
              <Box component="button" key={k} onClick={() => setLang(k)} sx={{ border: 0, cursor: "pointer", borderRadius: "20px",
                px: 1, py: 0.5, fontWeight: 800, bgcolor: lang === k ? LIGHT : "transparent", color: lang === k ? DG : "#fff" }}>
                {label}
              </Box>
            ))}
          </Box>
          {step === "menu" && (
            <IconButton aria-label="Cart" onClick={() => setStep("cart")} sx={{ color: "#fff" }}>
              <Badge badgeContent={count} color="error"><ShoppingCartIcon /></Badge>
            </IconButton>
          )}
        </Box>
        <Box sx={{ bgcolor: "#fff", borderRadius: "22px 22px 0 0", p: 1.5, minHeight: "calc(100vh - 80px)" }}>{body}</Box>
      </Box>
    </Box>
  );
}