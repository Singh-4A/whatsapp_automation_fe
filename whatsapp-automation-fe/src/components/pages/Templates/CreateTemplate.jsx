import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  Menu,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  CircularProgress,
  Autocomplete,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";
import VideoLibraryRoundedIcon from "@mui/icons-material/VideoLibraryRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import TitleRoundedIcon from "@mui/icons-material/TitleRounded";
import ReplyRoundedIcon from "@mui/icons-material/ReplyRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { createTemplateApi, uploadTemplateMediaApi } from "../../api/templates.api";
import convertToJpg from "../../utils/convertToJpg "
import { getBusinesses, getWhatsAppByBusiness } from "../../api/whatsapp.api";

// -------------------------------
// Options
// -------------------------------
const LANG_OPTIONS = [
  { value: "en", label: "English (en)" },
  { value: "hi", label: "Hindi (hi)" },
  { value: "pa", label: "Punjabi (pa)" },
];

const CATEGORY_OPTIONS = [
  { value: "MARKETING", label: "Marketing" },
  { value: "UTILITY", label: "Utility" },
  { value: "AUTHENTICATION", label: "Authentication" },
];

const DEFAULTS_BY_LANG = {
  en: {
    headerText: "Manu Technology",
    body: "Hi {{1}}, welcome to Manu Technology!",
    footer: "",
    button_visit: "Visit website",
    button_call: "Call phone number",
    button_copy: "Copy offer code",
    button_qr: "Interested",
  },
  hi: {
    headerText: "Manu Technology",
    body: "नमस्ते {{1}}, Manu Technology में आपका स्वागत है!",
    footer: "",
    button_visit: "वेबसाइट देखें",
    button_call: "फ़ोन करें",
    button_copy: "ऑफ़र कोड कॉपी करें",
    button_qr: "रुचि है",
  },
  pa: {
    headerText: "Manu Technology",
    body: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ {{1}}, Manu Technology ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ!",
    footer: "",
    button_visit: "ਵੈੱਬਸਾਈਟ ਵੇਖੋ",
    button_call: "ਫੋਨ ਕਰੋ",
    button_copy: "ਆਫਰ ਕੋਡ ਕਾਪੀ ਕਰੋ",
    button_qr: "ਦਿਲਚਸਪੀ ਹੈ",
  },
};

const BUTTON_TYPES = {
  QUICK_REPLY: "QUICK_REPLY",
  URL: "URL",
  PHONE_NUMBER: "PHONE_NUMBER",
  COPY_CODE: "COPY_CODE",
};

const HEADER_TYPES = [
  { value: "NONE", label: "None", icon: <TitleRoundedIcon fontSize="small" /> },
  { value: "TEXT", label: "Text", icon: <TitleRoundedIcon fontSize="small" /> },
  { value: "IMAGE", label: "Image", icon: <ImageRoundedIcon fontSize="small" /> },
  { value: "VIDEO", label: "Video", icon: <VideoLibraryRoundedIcon fontSize="small" /> },
  { value: "DOCUMENT", label: "Document", icon: <DescriptionRoundedIcon fontSize="small" /> },
];

// ✅ Meta-style hard limits (YOU WANTED 3)
const META_BUTTON_LIMITS = {
  total: 3,
  url: 2,
  phone: 1,
  copy: 1,
};

// -------------------------------
// Helpers
// -------------------------------
function isMetaNameValid(name) {
  return /^[a-z0-9_]{3,64}$/.test(String(name || "").trim());
}

function safeUrl(u) {
  try {
    // eslint-disable-next-line no-new
    new URL(String(u || "").trim());
    return true;
  } catch {
    return false;
  }
}

function extractVarNumbers(text) {
  const s = String(text || "");
  const re = /{{\s*(\d+)\s*}}/g;
  const set = new Set();
  let m;
  while ((m = re.exec(s)) !== null) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n > 0) set.add(n);
  }
  return Array.from(set).sort((a, b) => a - b);
}

function applyVars(text, varsMap) {
  return String(text || "").replace(/{{\s*(\d+)\s*}}/g, (_, n) => {
    const key = Number(n);
    return varsMap[key] ?? `{{${n}}}`;
  });
}

function validateButton(b) {
  const errors = {};
  const text = String(b.text || "").trim();

  if (!text) errors.text = "Button text required";
  else if (text.length > 25) errors.text = "Max 25 characters";

  if (b.type === BUTTON_TYPES.URL) {
    const url = String(b.url || "").trim();
    if (!url) errors.url = "Website URL required";
    else if (!safeUrl(url)) errors.url = "Invalid URL";
  }

  if (b.type === BUTTON_TYPES.PHONE_NUMBER) {
    const pn = String(b.phoneNumber || "").trim();
    if (!pn) errors.phoneNumber = "Phone number required";
    else if (pn.length < 6) errors.phoneNumber = "Number too short";
  }

  if (b.type === BUTTON_TYPES.COPY_CODE) {
    const code = String(b.code || "").trim();
    if (!code) errors.code = "Offer code required";
    else if (code.length > 20) errors.code = "Max 20 characters";
  }

  return errors;
}

function canAddButton(type, counts) {
  if (counts.total >= META_BUTTON_LIMITS.total) {
    return { ok: false, reason: `Meta allows max ${META_BUTTON_LIMITS.total} buttons` };
  }
  if (type === BUTTON_TYPES.URL && counts.url >= META_BUTTON_LIMITS.url) {
    return { ok: false, reason: `Meta allows max ${META_BUTTON_LIMITS.url} URL buttons` };
  }
  if (type === BUTTON_TYPES.PHONE_NUMBER && counts.phone >= META_BUTTON_LIMITS.phone) {
    return { ok: false, reason: `Meta allows max ${META_BUTTON_LIMITS.phone} Phone button` };
  }
  if (type === BUTTON_TYPES.COPY_CODE && counts.copy >= META_BUTTON_LIMITS.copy) {
    return { ok: false, reason: `Meta allows max ${META_BUTTON_LIMITS.copy} Copy Code button` };
  }
  return { ok: true, reason: "" };
}

// -------------------------------
// Section
// -------------------------------
function Section({ title, children }) {
  return (
    <Box
      sx={{
        p: { xs: 1.6, md: 2 },
        border: "1px solid #E5E7EB",
        borderRadius: "16px",
        bgcolor: "white",
        minWidth: 0,
      }}
    >
      <Typography sx={{ fontSize: 15.5, fontWeight: 950, color: "#0f172a", mb: 1 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

// -------------------------------
// WhatsApp Preview
// -------------------------------
function WaPreview({
  language,
  category,
  headerType,
  headerText,
  headerUrl,
  bodyPreview,
  footerText,
  buttons,
}) {
  const chatScrollRef = useRef(null);

  const quickReplies = buttons.filter((b) => b.type === BUTTON_TYPES.QUICK_REPLY);
  const ctas = buttons.filter((b) => b.type !== BUTTON_TYPES.QUICK_REPLY);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTop = 0;
  }, [headerType, headerText, headerUrl, bodyPreview, footerText, buttons.length]);

  const renderHeaderMedia = () => {
    if (headerType === "NONE") return null;

    if (headerType === "TEXT") {
      return (
        <Typography sx={{ fontSize: 14, fontWeight: 900, mb: 1 }}>
          {headerText.trim() || "—"}
        </Typography>
      );
    }

    if (!headerUrl?.trim()) {
      const label = headerType === "IMAGE" ? "IMAGE" : headerType === "VIDEO" ? "VIDEO" : "DOCUMENT";
      return (
        <Box
          sx={{
            mb: 1,
            borderRadius: "14px",
            border: "1px solid rgba(2,6,23,0.10)",
            bgcolor: "#f1f5f9",
            height: 120,
            display: "grid",
            placeItems: "center",
            textAlign: "center",
            px: 2,
          }}
        >
          <Typography sx={{ fontWeight: 950, color: "#0f172a" }}>{label}</Typography>
          <Typography sx={{ fontSize: 12.5, color: "#64748b", fontWeight: 700 }}>
            Upload / Paste header URL
          </Typography>
        </Box>
      );
    }

    return (
      <Box
        sx={{
          borderRadius: "14px",
          overflow: "hidden",
          mb: 1,
          border: "1px solid rgba(2,6,23,0.08)",
          bgcolor: "#0b1220",
        }}
      >
        {headerType === "IMAGE" ? (
          <Box component="img" src={headerUrl} alt="header" sx={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
        ) : headerType === "VIDEO" ? (
          <Box component="video" src={headerUrl} controls style={{ width: "100%", height: "180px", objectFit: "cover", display: "block" }} />
        ) : (
          <Box sx={{ height: 180, display: "grid", placeItems: "center", color: "white", gap: 0.6, textAlign: "center" }}>
            <DescriptionRoundedIcon />
            <Typography sx={{ fontWeight: 900 }}>DOCUMENT</Typography>
          </Box>
        )}

        <Box sx={{ bgcolor: "white", px: 1.1, py: 0.8 }}>
          <Typography sx={{ fontSize: 12, color: "#64748b" }}>
            {(headerUrl || "—").slice(0, 42)}
            {headerUrl && headerUrl.length > 42 ? "..." : ""}
          </Typography>
        </Box>
      </Box>
    );
  };

  const renderCtas = () => {
    if (!ctas.length) return null;

    return (
      <Box sx={{ mt: 1, borderTop: "1px solid rgba(2,6,23,0.08)" }}>
        {ctas.map((b, idx) => {
          const icon = b.type === BUTTON_TYPES.URL ? "↗" : b.type === BUTTON_TYPES.PHONE_NUMBER ? "📞" : "🏷️";
          return (
            <Box
              key={idx}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                py: 1.05,
                borderTop: idx === 0 ? "none" : "1px solid rgba(2,6,23,0.08)",
                color: "#0ea5e9",
                fontWeight: 950,
                userSelect: "none",
              }}
            >
              <span style={{ opacity: 0.9 }}>{icon}</span>
              <span>{String(b.text || "").trim() || "—"}</span>
            </Box>
          );
        })}
      </Box>
    );
  };

  const renderQuickReplies = () => {
    if (!quickReplies.length) return null;
    return (
      <Box sx={{ mt: 1.1, display: "flex", flexWrap: "wrap", gap: 1 }}>
        {quickReplies.map((b, idx) => (
          <Box
            key={idx}
            sx={{
              px: 1.5,
              py: 0.9,
              borderRadius: "999px",
              bgcolor: "white",
              border: "1px solid rgba(2,6,23,0.12)",
              color: "#0f172a",
              fontWeight: 900,
              fontSize: 13,
              boxShadow: "0 6px 16px rgba(2,6,23,0.08)",
            }}
          >
            {String(b.text || "").trim() || `Button ${idx + 1}`}
          </Box>
        ))}
      </Box>
    );
  };

  return (
    <Box sx={{ width: "100%", height: "100%", minWidth: 0, minHeight: 0, display: "flex", alignItems: "stretch", justifyContent: "center", overflow: "visible" }}>
      <Box sx={{ width: "100%", height: "100%", minWidth: 0, display: "flex", justifyContent: "center" }}>
        <Box
          sx={{
            width: "100%",
            height: "100%",
            maxWidth: 520,
            minWidth: 0,
            borderRadius: "38px",
            bgcolor: "#0b1220",
            border: { xs: "10px solid #0b1220", md: "12px solid #0b1220" },
            boxShadow: "0 24px 80px rgba(2,6,23,0.22)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box sx={{ height: 66, bgcolor: "#0f766e", color: "white", px: 2, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flex: "0 0 auto" }}>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <Box sx={{ width: 36, height: 36, borderRadius: "12px", bgcolor: "rgba(255,255,255,0.18)", display: "grid", placeItems: "center", fontWeight: 950 }}>
                W
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 950, fontSize: 14, lineHeight: 1 }}>Manu Technologies</Typography>
                <Typography sx={{ opacity: 0.9, fontSize: 11, lineHeight: 1.1 }}>Template message</Typography>
              </Box>
            </Stack>

            <Chip label="WhatsApp" size="small" sx={{ bgcolor: "rgba(255,255,255,0.18)", color: "white", fontWeight: 900 }} />
          </Box>

          <Box ref={chatScrollRef} sx={{ flex: 1, minHeight: 0, bgcolor: "#efece7", px: 2, py: 2, overflow: "auto" }}>
            <Box sx={{ maxWidth: "92%", bgcolor: "white", borderRadius: "18px", p: 1.6, boxShadow: "0 10px 28px rgba(2,6,23,0.12)" }}>
              {renderHeaderMedia()}

              <Typography sx={{ fontSize: 14, color: "#0f172a", whiteSpace: "pre-wrap", lineHeight: 1.35 }}>
                {bodyPreview || "—"}
              </Typography>

              {footerText?.trim() ? <Typography sx={{ mt: 0.9, fontSize: 12.5, color: "#64748b" }}>{footerText.trim()}</Typography> : null}

              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography sx={{ fontSize: 12, color: "#94a3b8", fontWeight: 800 }}>Template</Typography>
                <Typography sx={{ fontSize: 12, color: "#94a3b8", fontWeight: 900 }}>11:03</Typography>
              </Stack>

              {renderCtas()}
            </Box>

            {renderQuickReplies()}

            <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: "wrap" }}>
              <Chip label={`Language: ${language}`} sx={{ fontWeight: 900 }} />
              <Chip label={`Category: ${category}`} sx={{ fontWeight: 900 }} />
              <Chip label={`Buttons: ${buttons.length}`} sx={{ fontWeight: 900 }} />
            </Stack>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

// -------------------------------
// Main
// -------------------------------
export default function CreateTemplate() {
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState("MARKETING");

  const [headerType, setHeaderType] = useState("TEXT");
  const [headerText, setHeaderText] = useState(DEFAULTS_BY_LANG.en.headerText);
  const [headerUrl, setHeaderUrl] = useState("");

  const [bodyText, setBodyText] = useState(DEFAULTS_BY_LANG.en.body);
  const [footerText, setFooterText] = useState(DEFAULTS_BY_LANG.en.footer);

  const varNums = useMemo(() => extractVarNumbers(bodyText), [bodyText]);
  const [varValues, setVarValues] = useState({ 1: "John", 2: "Tomorrow 5 PM", 3: "" });
  const previewBody = useMemo(() => applyVars(bodyText, varValues), [bodyText, varValues]);

  const [buttons, setButtons] = useState([]);
  const [btnMenuAnchor, setBtnMenuAnchor] = useState(null);

  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ open: false, msg: "", sev: "success" });



  const [businesses, setBusinesses] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [waAccounts, setWaAccounts] = useState([]);
  const [selectedWa, setSelectedWa] = useState(null);

  const navigate = useNavigate();


  const [touched, setTouched] = useState({
    name: false,
    body: false,
    headerText: false,
    headerUrl: false,
  });

  useEffect(() => {
    const d = DEFAULTS_BY_LANG[language] || DEFAULTS_BY_LANG.en;

    const bodies = Object.values(DEFAULTS_BY_LANG).map((x) => x.body);
    const footers = Object.values(DEFAULTS_BY_LANG).map((x) => x.footer);
    const headers = Object.values(DEFAULTS_BY_LANG).map((x) => x.headerText);

    if (!bodyText.trim() || bodies.includes(bodyText)) setBodyText(d.body);
    if (!footerText.trim() || footers.includes(footerText)) setFooterText(d.footer);

    if (headerType === "TEXT" && (!headerText.trim() || headers.includes(headerText))) {
      setHeaderText(d.headerText);
    }

    setButtons((prev) =>
      prev.map((b) => {
        const t = String(b.text || "").trim();
        const dEN = DEFAULTS_BY_LANG.en;

        const isDefaultVisit = t === dEN.button_visit;
        const isDefaultCall = t === dEN.button_call;
        const isDefaultCopy = t === dEN.button_copy;
        const isDefaultQr = t === dEN.button_qr;

        if (b.type === BUTTON_TYPES.URL && (isDefaultVisit || !t)) return { ...b, text: d.button_visit };
        if (b.type === BUTTON_TYPES.PHONE_NUMBER && (isDefaultCall || !t)) return { ...b, text: d.button_call };
        if (b.type === BUTTON_TYPES.COPY_CODE && (isDefaultCopy || !t)) return { ...b, text: d.button_copy };
        if (b.type === BUTTON_TYPES.QUICK_REPLY && (isDefaultQr || !t)) return { ...b, text: d.button_qr };
        return b;
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);



  // 🔥 Load Businesses
  useEffect(() => {
    const fetchBusinesses = async () => {
      try {
        const res = await getBusinesses({ page: 1, limit: 100 });

        const list = res?.data?.data ?? res?.data ?? [];
        setBusinesses(list || []);
      } catch (err) {
        console.error("Failed to fetch businesses", err);
      }
    };

    fetchBusinesses();
  }, []);




  // 🔥 Load WA Accounts based on selected business
  useEffect(() => {
    if (!selectedBusiness?.id) {
      setWaAccounts([]);
      setSelectedWa(null);
      return;
    }

    const fetchWa = async () => {
      try {
        const data = await getWhatsAppByBusiness(selectedBusiness.id);
        setWaAccounts(data?.data || []);
        console.log(data?.data,"gat")
      } catch (err) {
        console.error("Failed to fetch WA accounts", err);
      }
    };

    fetchWa();
  }, [selectedBusiness]);


  const counts = useMemo(() => {
    const quick = buttons.filter((b) => b.type === BUTTON_TYPES.QUICK_REPLY).length;
    const url = buttons.filter((b) => b.type === BUTTON_TYPES.URL).length;
    const phone = buttons.filter((b) => b.type === BUTTON_TYPES.PHONE_NUMBER).length;
    const copy = buttons.filter((b) => b.type === BUTTON_TYPES.COPY_CODE).length;
    return { quick, url, phone, copy, total: buttons.length };
  }, [buttons]);

  // ✅ disable menu items based on current counts
  const canAddQuick = useMemo(() => canAddButton(BUTTON_TYPES.QUICK_REPLY, counts), [counts]);
  const canAddUrl = useMemo(() => canAddButton(BUTTON_TYPES.URL, counts), [counts]);
  const canAddPhone = useMemo(() => canAddButton(BUTTON_TYPES.PHONE_NUMBER, counts), [counts]);
  const canAddCopy = useMemo(() => canAddButton(BUTTON_TYPES.COPY_CODE, counts), [counts]);

  const duplicateTextMap = useMemo(() => {
    const map = new Map();
    for (const b of buttons) {
      const t = String(b.text || "").trim().toLowerCase();
      if (!t) continue;
      map.set(t, (map.get(t) || 0) + 1);
    }
    return map;
  }, [buttons]);

  const buttonErrors = useMemo(() => {
    return buttons.map((b) => {
      const e = validateButton(b);
      const t = String(b.text || "").trim().toLowerCase();
      if (t && (duplicateTextMap.get(t) || 0) > 1) e.text = "You can't enter the same text for multiple buttons";
      return e;
    });
  }, [buttons, duplicateTextMap]);

  const hasButtonErrors = useMemo(() => buttonErrors.some((e) => Object.keys(e).length > 0), [buttonErrors]);

  const nameError = useMemo(() => {
    const v = name.trim();
    if (!touched.name) return "";
    if (!v) return "Template name is required";
    if (!isMetaNameValid(v)) return "Use lowercase + underscore (min 3)";
    return "";
  }, [name, touched.name]);

  const bodyError = useMemo(() => {
    const v = bodyText.trim();
    if (!touched.body) return "";
    if (!v) return "Body text is required";
    return "";
  }, [bodyText, touched.body]);

  const headerTextError = useMemo(() => {
    if (headerType !== "TEXT") return "";
    if (!touched.headerText) return "";
    const v = headerText.trim();
    if (!v) return "Header text is required";
    if (v.length > 60) return "Header text max 60 chars";
    return "";
  }, [headerType, headerText, touched.headerText]);

  const headerUrlError = useMemo(() => {
    if (headerType === "NONE" || headerType === "TEXT") return "";
    if (!touched.headerUrl) return "";
    const v = headerUrl?.trim();
    if (!v) return "Header media URL is required";
    if (!safeUrl(v)) return "Invalid URL";
    return "";
  }, [headerType, headerUrl, touched.headerUrl]);

  const isFormValid = useMemo(() => {
    if (!name.trim()) return false;
    if (!isMetaNameValid(name.trim())) return false;
    if (!bodyText.trim()) return false;
    if (!selectedBusiness) return false;
    if (!selectedWa) return false;

    if (headerType === "TEXT") {
      if (!headerText.trim()) return false;
      if (headerText.trim().length > 60) return false;
    } else if (headerType !== "NONE") {
      if (!headerUrl.trim()) return false;
      if (!safeUrl(headerUrl.trim())) return false;
    }

    // ✅ HARD META LIMITS (3)
    if (counts.total > META_BUTTON_LIMITS.total) return false;
    if (counts.url > META_BUTTON_LIMITS.url) return false;
    if (counts.phone > META_BUTTON_LIMITS.phone) return false;
    if (counts.copy > META_BUTTON_LIMITS.copy) return false;

    if (hasButtonErrors) return false;
    return true;
  }, [name, bodyText, headerType, headerText, headerUrl, counts, hasButtonErrors]);

  const varsArray = useMemo(() => {
    if (!varNums.length) return [];
    const max = Math.max(...varNums);
    const arr = [];
    for (let i = 1; i <= max; i++) arr.push(varValues[i] ?? "");
    return arr;
  }, [varNums, varValues]);

  const payload = useMemo(() => {
    const p = {
      name: name.trim(),
      category,
      language,
      bodyText,
      businessId: selectedBusiness?.id,
      phoneNumberId: selectedWa?.phoneNumberId,
    };

    if (varsArray.length) p.variables = varsArray;
    if (footerText.trim()) p.footerText = footerText.trim();

    if (headerType === "TEXT") p.header = { type: "TEXT", text: headerText.trim() };
    else if (headerType !== "NONE") p.header = { type: headerType, url: headerUrl.trim() };

    if (buttons.length) {
      // ✅ never send >3
      p.buttons = buttons.slice(0, META_BUTTON_LIMITS.total).map((b) => {
        const base = { type: b.type, text: String(b.text || "").trim() };
        if (b.type === BUTTON_TYPES.URL) return { ...base, urlType: b.urlType || "STATIC", url: String(b.url || "").trim() };
        if (b.type === BUTTON_TYPES.PHONE_NUMBER) return { ...base, countryCode: b.countryCode || "IN", phoneNumber: String(b.phoneNumber || "").trim() };
        if (b.type === BUTTON_TYPES.COPY_CODE) return { ...base, code: String(b.code || "").trim() };
        return base;
      });
    }

    return p;
  }, [name, category, language, bodyText, varsArray, footerText, headerType, headerText, headerUrl, buttons]);

  const addButton = (type) => {
    const check = canAddButton(type, counts);
    if (!check.ok) {
      setToast({ open: true, msg: check.reason, sev: "warning" });
      return;
    }

    const d = DEFAULTS_BY_LANG[language] || DEFAULTS_BY_LANG.en;

    if (type === BUTTON_TYPES.QUICK_REPLY) setButtons((p) => [...p, { type, text: d.button_qr }]);
    if (type === BUTTON_TYPES.URL) setButtons((p) => [...p, { type, text: d.button_visit, urlType: "STATIC", url: "" }]);
    if (type === BUTTON_TYPES.PHONE_NUMBER) setButtons((p) => [...p, { type, text: d.button_call, countryCode: "IN", phoneNumber: "" }]);
    if (type === BUTTON_TYPES.COPY_CODE) setButtons((p) => [...p, { type, text: d.button_copy, code: "" }]);
  };

  const onFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["IMAGE", "VIDEO", "DOCUMENT"].includes(headerType)) {
      setToast({ open: true, msg: "Select Image/Video/Document header first", sev: "warning" });
      return;
    }

    try {
      setUploading(true);

      let finalFile = file;

      // ✅ IMAGE ko JPG me convert karo
      if (headerType === "IMAGE") {
        finalFile = await convertToJpg(file);
      }

      const url = await uploadTemplateMediaApi({
        file: finalFile,
        mediaType: headerType,
      });

      setHeaderUrl(url);
      setTouched((p) => ({ ...p, headerUrl: true }));
      setToast({ open: true, msg: "Uploaded successfully", sev: "success" });
    } catch (err) {
      setToast({ open: true, msg: err?.message || "Upload failed", sev: "error" });
    } finally {
      setUploading(false);
    }
  };
  const onCreate = async () => {
    setTouched({ name: true, body: true, headerText: true, headerUrl: true });

    if (!isFormValid) {
      setToast({ open: true, msg: "Please fix required fields", sev: "warning" });
      return;
    }

    try {
      setSubmitting(true);
      await createTemplateApi(payload);
      setToast({ open: true, msg: "Template created", sev: "success" });
      navigate("/templates");
      const d = DEFAULTS_BY_LANG[language] || DEFAULTS_BY_LANG.en;
      setName("");
      setBodyText(d.body);
      setFooterText(d.footer);
      setHeaderType("TEXT");
      setHeaderText(d.headerText);
      setHeaderUrl("");
      setButtons([]);
      setVarValues({ 1: "John", 2: "Tomorrow 5 PM", 3: "" });
      setTouched({ name: false, body: false, headerText: false, headerUrl: false });
    } catch (e) {
      const msg = e?.response?.data?.message || "Failed to create template";
      setToast({ open: true, msg: String(msg), sev: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const onBack = () => {
    navigate("/templates");   // 👈 yaha apna exact route path dalna
  };


  return (
    <Box sx={{ width: "100%", minHeight: "calc(100vh - 64px)", display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0, overflowX: "hidden", overflowY: "visible" }}>
      {/* Top bar */}
      <Box sx={{ borderRadius: "18px", border: "1px solid #E5E7EB", bgcolor: "#f8fafc", px: { xs: 1.5, md: 2 }, py: 1.4, display: "flex", alignItems: { xs: "stretch", md: "center" }, justifyContent: "space-between", gap: 1.2, flexWrap: "wrap", minWidth: 0 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>Create your template</Typography>
          <Typography sx={{ mt: 0.3, color: "#64748b", fontSize: 13, fontWeight: 650 }}>
            Meta limit: max {META_BUTTON_LIMITS.total} buttons
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            onClick={onBack}
            startIcon={<ArrowBackRoundedIcon />}
            sx={{ borderRadius: "999px", textTransform: "none", fontWeight: 950 }}
          >
            Back
          </Button>

          <Button
            variant="contained"
            onClick={onCreate}
            startIcon={
              submitting ? (
                <CircularProgress size={16} sx={{ color: "white" }} />
              ) : (
                <AddRoundedIcon />
              )
            }
            sx={{ borderRadius: "999px", textTransform: "none", fontWeight: 950 }}
          >
            Create
          </Button>
        </Stack>

      </Box>

      {/* Content */}
      <Box sx={{ display: "flex", flexDirection: { xs: "column", lg: "row" }, gap: 1.5, width: "100%", minWidth: 0, overflowX: "hidden", overflowY: "visible", alignItems: "stretch" }}>
        {/* LEFT */}
        <Box sx={{ minWidth: 0, flex: { lg: "0 0 58.333%" }, width: { xs: "100%", lg: "58.333%" } }}>
          <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            <Section title="Template details">
              <Stack spacing={1.2}>
                {/* 🔥 Business Selection */}
                <Autocomplete
                  options={businesses}
                  getOptionLabel={(option) => option.name || ""}
                  value={selectedBusiness}
                  onChange={(e, value) => setSelectedBusiness(value)}
                  renderInput={(params) => (
                    <TextField {...params} label="Select Business*" fullWidth />
                  )}
                />

                {/* 🔥 WhatsApp Account Selection */}
                <Autocomplete
                  options={waAccounts}
                  getOptionLabel={(option) =>
                    option.phoneNumber
                      ? `${option.phoneNumber}`
                      : ""
                  }
                  value={selectedWa}
                  onChange={(e, value) => setSelectedWa(value)}
                  disabled={!selectedBusiness}
                  renderInput={(params) => (
                    <TextField {...params} label="Select WhatsApp Account*" fullWidth />
                  )}
                />

                <TextField
                  label="Template name*"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                  fullWidth
                  error={Boolean(nameError)}
                  helperText={nameError || "Use lowercase + underscore (example: test_template_article)"}
                />

                <Grid container spacing={1.2}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth>
                      <InputLabel>Template language*</InputLabel>
                      <Select label="Template language*" value={language} onChange={(e) => setLanguage(e.target.value)}>
                        {LANG_OPTIONS.map((o) => (
                          <MenuItem key={o.value} value={o.value}>
                            {o.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth>
                      <InputLabel>Template category*</InputLabel>
                      <Select label="Template category*" value={category} onChange={(e) => setCategory(e.target.value)}>
                        {CATEGORY_OPTIONS.map((o) => (
                          <MenuItem key={o.value} value={o.value}>
                            {o.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Stack>
            </Section>

            <Section title="Header">
              <Typography sx={{ color: "#64748b", fontSize: 12.5, fontWeight: 650, mb: 1 }}>Optional. Text / Image / Video / Document.</Typography>

              <ToggleButtonGroup
                exclusive
                value={headerType}
                onChange={(e, val) => {
                  if (!val) return;
                  setHeaderType(val);

                  if (val === "NONE") {
                    setHeaderText("");
                    setHeaderUrl("");
                    setTouched((p) => ({ ...p, headerText: false, headerUrl: false }));
                    return;
                  }

                  if (val === "TEXT") {
                    const d = DEFAULTS_BY_LANG[language] || DEFAULTS_BY_LANG.en;
                    setHeaderUrl("");
                    setHeaderText((prev) => (prev?.trim() ? prev : d.headerText));
                    setTouched((p) => ({ ...p, headerText: false, headerUrl: false }));
                    return;
                  }

                  setHeaderText("");
                  setTouched((p) => ({ ...p, headerText: false, headerUrl: false }));
                }}
                sx={{ flexWrap: "wrap", gap: 1, "& .MuiToggleButton-root": { borderRadius: "999px", textTransform: "none", fontWeight: 900, px: 2, py: 1 } }}
              >
                {HEADER_TYPES.map((h) => (
                  <ToggleButton key={h.value} value={h.value}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {h.icon}
                      <span>{h.label}</span>
                    </Stack>
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>

              <Box sx={{ mt: 1.4, minHeight: 130 }}>
                <Box sx={{ display: headerType === "TEXT" ? "block" : "none" }}>
                  <TextField
                    label="Header text*"
                    value={headerText}
                    onChange={(e) => setHeaderText(e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, headerText: true }))}
                    fullWidth
                    error={Boolean(headerTextError)}
                    helperText={headerTextError || `${String(headerText || "").length}/60`}
                    inputProps={{ maxLength: 60 }}
                  />
                </Box>

                <Box sx={{ display: headerType === "NONE" ? "block" : "none" }}>
                  <Typography sx={{ color: "#94a3b8", fontWeight: 700, fontSize: 13 }}>No header will be sent.</Typography>
                </Box>

                <Box sx={{ display: headerType !== "NONE" && headerType !== "TEXT" ? "block" : "none" }}>
                  <Stack spacing={1}>
                    <TextField
                      label="Header media URL*"
                      value={headerUrl}
                      onChange={(e) => setHeaderUrl(e.target.value)}
                      onBlur={() => setTouched((p) => ({ ...p, headerUrl: true }))}
                      fullWidth
                      error={Boolean(headerUrlError)}
                      helperText={headerUrlError || "Paste URL or upload file"}
                      placeholder="https://..."
                    />

                    <input
                      ref={fileRef}
                      type="file"
                      hidden
                      accept={
                        headerType === "IMAGE"
                          ? "image/*"
                          : headerType === "VIDEO"
                            ? "video/*"
                            : ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      }
                      onChange={onFileSelected}
                    />

                    <Button
                      variant="outlined"
                      startIcon={uploading ? <CircularProgress size={16} /> : <CloudUploadRoundedIcon />}
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                      sx={{ borderRadius: "999px", textTransform: "none", fontWeight: 900, width: "fit-content" }}
                    >
                      Upload {String(headerType || "").toLowerCase()}
                    </Button>
                  </Stack>
                </Box>
              </Box>
            </Section>

            <Section title="Body">
              <TextField
                label="Body text*"
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, body: true }))}
                fullWidth
                multiline
                minRows={5}
                error={Boolean(bodyError)}
                helperText={bodyError || "Use variables like {{1}}, {{2 }} …"}
              />

              <Box sx={{ mt: 1.4 }}>
                <Typography sx={{ fontWeight: 950, color: "#0f172a", mb: 0.6 }}>Variables (preview)</Typography>

                <Grid container spacing={1.2}>
                  {(varNums.length ? varNums : [1]).map((n) => (
                    <Grid item xs={12} sm={6} key={n}>
                      <TextField
                        label={`{{${n}}} value`}
                        value={varValues[n] ?? ""}
                        onChange={(e) => setVarValues((prev) => ({ ...prev, [n]: e.target.value }))}
                        fullWidth
                      />
                    </Grid>
                  ))}
                </Grid>
              </Box>

              <TextField sx={{ mt: 1.5 }} label="Footer (optional)" value={footerText} onChange={(e) => setFooterText(e.target.value)} fullWidth />
            </Section>

            <Section title="Buttons (optional)">
              <Typography sx={{ color: "#64748b", fontSize: 12.5, fontWeight: 650, mb: 1 }}>
                ✅ Meta hard limit: max {META_BUTTON_LIMITS.total} buttons
              </Typography>

              <Button
                variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={(e) => {
                  if (counts.total >= META_BUTTON_LIMITS.total) {
                    setToast({ open: true, msg: `Meta allows max ${META_BUTTON_LIMITS.total} buttons`, sev: "warning" });
                    return;
                  }
                  setBtnMenuAnchor(e.currentTarget);
                }}
                disabled={counts.total >= META_BUTTON_LIMITS.total}
                sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 900 }}
              >
                Add button
              </Button>

              <Menu anchorEl={btnMenuAnchor} open={Boolean(btnMenuAnchor)} onClose={() => setBtnMenuAnchor(null)}>
                <MenuItem disabled={!canAddQuick.ok} onClick={() => { setBtnMenuAnchor(null); addButton(BUTTON_TYPES.QUICK_REPLY); }}>
                  <ReplyRoundedIcon fontSize="small" style={{ marginRight: 10 }} />
                  Custom (Quick reply)
                </MenuItem>

                <MenuItem disabled={!canAddUrl.ok} onClick={() => { setBtnMenuAnchor(null); addButton(BUTTON_TYPES.URL); }}>
                  <LinkRoundedIcon fontSize="small" style={{ marginRight: 10 }} />
                  Visit website
                </MenuItem>

                <MenuItem disabled={!canAddPhone.ok} onClick={() => { setBtnMenuAnchor(null); addButton(BUTTON_TYPES.PHONE_NUMBER); }}>
                  <CallRoundedIcon fontSize="small" style={{ marginRight: 10 }} />
                  Call phone number
                </MenuItem>

                <MenuItem disabled={!canAddCopy.ok} onClick={() => { setBtnMenuAnchor(null); addButton(BUTTON_TYPES.COPY_CODE); }}>
                  <LocalOfferRoundedIcon fontSize="small" style={{ marginRight: 10 }} />
                  Copy offer code
                </MenuItem>
              </Menu>

              <Box sx={{ mt: 1.4 }}>
                {buttons.length === 0 ? (
                  <Typography sx={{ color: "#94a3b8", fontWeight: 650, fontSize: 13 }}>No buttons added.</Typography>
                ) : (
                  <Stack spacing={1.2}>
                    {buttons.map((b, idx) => {
                      const errs = buttonErrors[idx] || {};
                      const title =
                        b.type === BUTTON_TYPES.QUICK_REPLY
                          ? "Custom"
                          : b.type === BUTTON_TYPES.URL
                            ? "Visit website"
                            : b.type === BUTTON_TYPES.PHONE_NUMBER
                              ? "Call phone number"
                              : "Copy offer code";

                      return (
                        <Box
                          key={idx}
                          sx={{
                            border: "1px solid",
                            borderColor: Object.keys(errs).length ? "rgba(239,68,68,0.55)" : "rgba(2,6,23,0.10)",
                            borderRadius: "12px",
                            p: 1.2,
                            bgcolor: "#fff",
                          }}
                        >
                          <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Chip label={title} sx={{ fontWeight: 900 }} />
                            <IconButton
                              onClick={() => setButtons((prev) => prev.filter((_, i) => i !== idx))}
                              sx={{ borderRadius: "10px", border: "1px solid rgba(2,6,23,0.10)" }}
                              title="Remove"
                            >
                              <CloseRoundedIcon />
                            </IconButton>
                          </Stack>

                          <Grid container spacing={1.2} sx={{ mt: 0.6 }}>
                            <Grid item xs={12} md={b.type === BUTTON_TYPES.URL || b.type === BUTTON_TYPES.PHONE_NUMBER ? 4 : 12}>
                              <TextField
                                label="Button text"
                                value={b.text}
                                error={Boolean(errs.text)}
                                helperText={errs.text || `${String(b.text || "").length}/25`}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, text: v } : x)));
                                }}
                                fullWidth
                                inputProps={{ maxLength: 25 }}
                              />
                            </Grid>

                            {b.type === BUTTON_TYPES.URL ? (
                              <>
                                <Grid item xs={12} md={4}>
                                  <FormControl fullWidth>
                                    <InputLabel>URL type</InputLabel>
                                    <Select
                                      label="URL type"
                                      value={b.urlType || "STATIC"}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, urlType: v } : x)));
                                      }}
                                    >
                                      <MenuItem value="STATIC">Static</MenuItem>
                                      <MenuItem value="DYNAMIC">Dynamic</MenuItem>
                                    </Select>
                                  </FormControl>
                                </Grid>

                                <Grid item xs={12} md={4}>
                                  <TextField
                                    label="Website URL"
                                    value={b.url || ""}
                                    error={Boolean(errs.url)}
                                    helperText={errs.url || ""}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, url: v } : x)));
                                    }}
                                    fullWidth
                                    placeholder="https://example.com"
                                  />
                                </Grid>
                              </>
                            ) : null}

                            {b.type === BUTTON_TYPES.PHONE_NUMBER ? (
                              <>
                                <Grid item xs={12} md={4}>
                                  <FormControl fullWidth>
                                    <InputLabel>Country</InputLabel>
                                    <Select
                                      label="Country"
                                      value={b.countryCode || "IN"}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, countryCode: v } : x)));
                                      }}
                                    >
                                      <MenuItem value="IN">IN (+91)</MenuItem>
                                      <MenuItem value="US">US (+1)</MenuItem>
                                      <MenuItem value="AE">AE (+971)</MenuItem>
                                      <MenuItem value="GB">GB (+44)</MenuItem>
                                    </Select>
                                  </FormControl>
                                </Grid>

                                <Grid item xs={12} md={4}>
                                  <TextField
                                    label="Phone number"
                                    value={b.phoneNumber || ""}
                                    error={Boolean(errs.phoneNumber)}
                                    helperText={errs.phoneNumber || ""}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, phoneNumber: v } : x)));
                                    }}
                                    fullWidth
                                    placeholder="+919720343752"
                                  />
                                </Grid>
                              </>
                            ) : null}

                            {b.type === BUTTON_TYPES.COPY_CODE ? (
                              <Grid item xs={12}>
                                <TextField
                                  label="Offer code"
                                  value={b.code || ""}
                                  error={Boolean(errs.code)}
                                  helperText={errs.code || `${String(b.code || "").length}/20`}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    setButtons((prev) => prev.map((x, i) => (i === idx ? { ...x, code: v } : x)));
                                  }}
                                  fullWidth
                                  inputProps={{ maxLength: 20 }}
                                  placeholder="SAVE20"
                                />
                              </Grid>
                            ) : null}
                          </Grid>
                        </Box>
                      );
                    })}
                  </Stack>
                )}

                <Stack direction="row" spacing={1} sx={{ mt: 1.2, flexWrap: "wrap" }}>
                  <Chip label={`Total: ${counts.total}/${META_BUTTON_LIMITS.total}`} sx={{ fontWeight: 900 }} />
                  <Chip label={`Website: ${counts.url}/${META_BUTTON_LIMITS.url}`} sx={{ fontWeight: 900 }} />
                  <Chip label={`Phone: ${counts.phone}/${META_BUTTON_LIMITS.phone}`} sx={{ fontWeight: 900 }} />
                  <Chip label={`Offer: ${counts.copy}/${META_BUTTON_LIMITS.copy}`} sx={{ fontWeight: 900 }} />
                </Stack>
              </Box>
            </Section>
          </Stack>
        </Box>

        {/* RIGHT / PREVIEW */}
        <Box sx={{ minWidth: 0, width: { xs: "100%", lg: "41.667%" }, flex: { lg: "0 0 41.667%" }, alignSelf: "flex-start", position: { xs: "static", lg: "sticky" }, top: { lg: 12 }, zIndex: 1, maxWidth: "100%" }}>
          <Card sx={{ width: "100%", minWidth: 0, borderRadius: "18px", boxShadow: "none", border: "1px solid #E5E7EB", overflow: "visible" }}>
            <CardContent sx={{ p: 2, display: "flex", flexDirection: "column", height: { lg: "calc(100vh - 140px)" }, minHeight: { xs: 560, lg: "calc(100vh - 140px)" }, minWidth: 0, borderRadius: "18px", overflow: "hidden" }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography sx={{ fontSize: 16, fontWeight: 950, color: "#0f172a" }}>Preview</Typography>
                  <Typography sx={{ mt: 0.3, color: "#64748b", fontSize: 12.5, fontWeight: 650 }}>Live preview (approx)</Typography>
                </Box>

                {isFormValid ? <Chip label="Ready" color="success" sx={{ fontWeight: 900 }} /> : <Chip label="Fix" sx={{ fontWeight: 900, bgcolor: "rgba(245, 158, 11, 0.16)" }} />}
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Box sx={{ flex: 1, minHeight: 0, minWidth: 0 }}>
                <WaPreview language={language} category={category} headerType={headerType} headerText={headerText} headerUrl={headerUrl} bodyPreview={previewBody} footerText={footerText} buttons={buttons} />
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>

      <Snackbar open={toast.open} autoHideDuration={2200} onClose={() => setToast((p) => ({ ...p, open: false }))} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
        <Alert severity={toast.sev} sx={{ borderRadius: "14px" }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
