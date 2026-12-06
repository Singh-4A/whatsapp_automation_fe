// src/components/pages/Campaigns/AudiencePicker.jsx
//
// Audience chunne ka chhota form (Schedule aur Run Now dialog ke andar lagane ke liye).
// Parent ko onChange mein ye milta hai:
//   { recipients, contactIds, sendToAll, label, error, busy }
//
// Use:
//   const [aud, setAud] = useState({ recipients: 0, contactIds: [], sendToAll: true, label: "", error: "", busy: false });
//   <AudiencePicker resetKey={audKey} onChange={setAud} />

import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  TextField,
  Typography,
} from "@mui/material";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";

import {
  digitsOf,
  fetchAudience,
  fetchContacts,
  fetchStats,
  fetchTags,
  importContacts as importContactsApi,
  mapContact,
} from "../../api/contactsApi";
import { MAX_RECIPIENTS, MIN_RECIPIENTS, validateRecipients } from "./scheduleRules";

const BRAND = "#20c18e";
const BRAND_DARK = "#18a97c";

const OPTIONS = [
  { key: "all", title: "All Contacts", icon: PeopleAltRoundedIcon, color: BRAND, bg: "#e3f8f0" },
  { key: "tags", title: "By Tags", icon: SellOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "VIP, Regular, New" },
  { key: "select", title: "Select Contacts", icon: PersonRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Choose manually" },
  { key: "csv", title: "Import CSV", icon: CloudUploadOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Upload your list" },
  { key: "recent", title: "Recent Customers", icon: AccessTimeRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Last 30 days" },
  { key: "optin", title: "Marketing Opt-in", icon: StarRoundedIcon, color: "#F59E0B", bg: "#fff3dc", sub: "Only opted-in" },
];

const SAMPLE_CSV = "phone,name,tags\n9876543210,Rohit,VIP\n9123456780,Sneha,New|Regular\n";

function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length && /phone/i.test(lines[0])) lines.shift();
  return lines
    .map((line) => {
      const [phone = "", name = "", tagsRaw = ""] = line.split(",").map((c) => c.trim());
      return { phone, name, tags: tagsRaw ? tagsRaw.split(/[|;]/).map((t) => t.trim()).filter(Boolean) : [] };
    })
    .filter((r) => digitsOf(r.phone).length >= 8);
}

export default function AudiencePicker({ resetKey = 0, onChange }) {
  const [type, setType] = useState("all");
  const [stats, setStats] = useState({ optedIn: 0 });
  const [tagList, setTagList] = useState([]);
  const [pickedTags, setPickedTags] = useState([]);
  const [picked, setPicked] = useState([]);
  const [pickQuery, setPickQuery] = useState("");
  const [pickOptions, setPickOptions] = useState([]);
  const [pickLoading, setPickLoading] = useState(false);
  const [auto, setAuto] = useState({ count: 0, contactIds: [], loading: false, error: "" });

  const csvRef = useRef(null);
  const [csvFile, setCsvFile] = useState(null);
  const [csvConsent, setCsvConsent] = useState(true);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvError, setCsvError] = useState("");
  const [csvDone, setCsvDone] = useState(null);

  const apiType = type === "optin" ? "all" : type; // backend sirf opted-in hi deta hai

  // dialog dobara khulne par sab reset
  useEffect(() => {
    setType("all"); setPickedTags([]); setPicked([]); setPickQuery("");
    setCsvFile(null); setCsvError(""); setCsvDone(null);
  }, [resetKey]);

  useEffect(() => {
    fetchStats().then((r) => setStats(r.data || {})).catch(() => {});
    fetchTags().then((r) => setTagList((r.data || []).map((t) => t.name))).catch(() => {});
  }, [resetKey]);

  // select contacts: server search (sirf opted-in)
  useEffect(() => {
    if (type !== "select") return undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      setPickLoading(true);
      fetchContacts({ page: 1, limit: 20, search: pickQuery.trim(), status: "optin" })
        .then((r) => !cancelled && setPickOptions((r.data || []).map(mapContact)))
        .catch(() => {})
        .finally(() => !cancelled && setPickLoading(false));
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [type, pickQuery]);

  // all / optin / tags / recent: count backend se
  useEffect(() => {
    if (!["all", "optin", "tags", "recent"].includes(type)) return undefined;
    if (type === "tags" && !pickedTags.length) {
      setAuto({ count: 0, contactIds: [], loading: false, error: "" });
      return undefined;
    }
    let cancelled = false;
    setAuto((a) => ({ ...a, loading: true, error: "" }));
    fetchAudience({ type: apiType, tags: pickedTags })
      .then((r) => !cancelled && setAuto({ count: r.data.count, contactIds: r.data.contactIds || [], loading: false, error: "" }))
      .catch((e) => !cancelled && setAuto({ count: 0, contactIds: [], loading: false, error: e.message }));
    return () => { cancelled = true; };
  }, [type, apiType, pickedTags, resetKey]);

  const manual = type === "select" || type === "csv";
  const recipients = manual ? picked.length : auto.count;
  const contactIds = manual ? picked.map((c) => c.id) : apiType === "all" ? [] : auto.contactIds;
  const sendToAll = apiType === "all";
  const recipientsError = validateRecipients(recipients);
  const warn = !auto.loading && !csvBusy && !!recipientsError;
  const label = OPTIONS.find((o) => o.key === type)?.title || "";

  // parent ko khabar do
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const idsKey = contactIds.join(",");
  useEffect(() => {
    onChangeRef.current?.({
      recipients,
      contactIds,
      sendToAll,
      label,
      error: recipientsError,
      busy: auto.loading || csvBusy,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipients, idsKey, sendToAll, label, recipientsError, auto.loading, csvBusy]);

  // ---- csv ----
  const pickCsv = (f) => {
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) { setCsvError("Sirf .csv file upload karein"); return; }
    setCsvError(""); setCsvDone(null); setCsvFile(f);
  };

  const downloadSample = () => {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "contacts-sample.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const uploadCsv = async () => {
    if (!csvFile) { setCsvError("Pehle CSV file choose karein"); return; }
    const parsed = parseCsv(await csvFile.text());
    if (!parsed.length) { setCsvError("Koi valid phone number nahi mila"); return; }
    if (parsed.length > MAX_RECIPIENTS) { setCsvError(`Max ${MAX_RECIPIENTS} contacts (CSV mein ${parsed.length} hain)`); return; }

    setCsvBusy(true); setCsvError("");
    try {
      await importContactsApi(parsed, csvConsent);
      const found = await Promise.all(
        parsed.map((r) =>
          fetchContacts({ page: 1, limit: 5, search: digitsOf(r.phone).slice(-10), status: "optin" })
            .then((res) => (res.data || []).map(mapContact)[0] || null)
            .catch(() => null)
        )
      );
      const list = [...new Map(found.filter(Boolean).map((c) => [c.id, c])).values()];
      if (!list.length) { setCsvError("Import hue par opted-in nahi mile. Consent wala box tick karein"); return; }
      setPicked(list);
      setCsvDone({ found: list.length, missing: parsed.length - list.length });
    } catch (e) {
      setCsvError(e?.message || "Import fail ho gaya");
    } finally {
      setCsvBusy(false);
    }
  };

  return (
    <Box>
      <Typography fontWeight={800} fontSize={14} mb={1}>Select Audience</Typography>

      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
        {OPTIONS.map((o) => {
          const active = type === o.key;
          const Icon = o.icon;
          const sub = o.key === "all" ? `${Number(stats.optedIn || 0).toLocaleString()} contacts` : o.sub;
          return (
            <Box
              key={o.key} role="button" tabIndex={0} onClick={() => setType(o.key)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setType(o.key)}
              sx={{
                display: "flex", alignItems: "center", gap: 1.2, p: 1, borderRadius: "12px", cursor: "pointer",
                border: `1.5px solid ${active ? BRAND : "#E3E8EF"}`, bgcolor: active ? "#effaf5" : "#fff",
                "&:focus-visible": { outline: `2px solid ${BRAND}`, outlineOffset: 2 },
              }}
            >
              <Box sx={{ width: 34, height: 34, borderRadius: "50%", bgcolor: o.bg, color: o.color, display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon sx={{ fontSize: 18 }} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} fontSize={13} noWrap>{o.title}</Typography>
                <Typography fontSize={11.5} color="text.secondary" noWrap>{sub}</Typography>
              </Box>
              {active
                ? <CheckCircleRoundedIcon sx={{ color: BRAND, fontSize: 20 }} />
                : <Box sx={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid #CBD5E1" }} />}
            </Box>
          );
        })}
      </Box>

      {type === "tags" && (
        <Autocomplete
          multiple size="small" options={tagList} value={pickedTags} onChange={(_, v) => setPickedTags(v)}
          renderInput={(params) => <TextField {...params} placeholder="Select tags" />}
          sx={{ mt: 1.5 }}
        />
      )}

      {type === "select" && (
        <Autocomplete
          multiple size="small" value={picked} options={pickOptions} loading={pickLoading}
          filterOptions={(x) => x}
          onChange={(_, v) => setPicked(v.slice(0, MAX_RECIPIENTS))}
          getOptionDisabled={() => picked.length >= MAX_RECIPIENTS}
          onInputChange={(_, v, reason) => { if (reason === "input") setPickQuery(v); }}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionLabel={(c) => `${c.name || "Unknown"} (${c.phone})`}
          noOptionsText="Koi opted-in contact nahi mila"
          renderInput={(params) => (
            <TextField {...params} placeholder={picked.length ? "" : "Naam ya number se search karein..."}
              helperText={`Sirf opted-in · ${MIN_RECIPIENTS} se ${MAX_RECIPIENTS} tak chun sakte hain`} />
          )}
          sx={{ mt: 1.5 }}
        />
      )}

      {type === "csv" && (
        <Box sx={{ mt: 1.5 }}>
          <Box
            onClick={() => csvRef.current?.click()}
            sx={{ border: "2px dashed #C7D0DD", bgcolor: "#FAFBFD", borderRadius: "12px", py: 2, px: 2, textAlign: "center", cursor: "pointer" }}
          >
            <CloudUploadOutlinedIcon sx={{ fontSize: 32, color: BRAND }} />
            <Typography fontWeight={700} fontSize={13} sx={{ wordBreak: "break-all" }}>
              {csvFile ? csvFile.name : "CSV file chunein"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              phone,name,tags · {MIN_RECIPIENTS} se {MAX_RECIPIENTS} contacts
            </Typography>
            <input ref={csvRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => pickCsv(e.target.files?.[0])} />
          </Box>

          {csvError && <Alert severity="error" sx={{ mt: 1 }}>{csvError}</Alert>}
          {csvDone && (
            <Alert severity={csvDone.missing ? "warning" : "success"} sx={{ mt: 1 }}>
              {csvDone.found} contacts add ho gaye{csvDone.missing ? `, ${csvDone.missing} opted-in nahi mile` : ""}.
            </Alert>
          )}

          <FormControlLabel
            control={<Checkbox size="small" checked={csvConsent} onChange={(e) => setCsvConsent(e.target.checked)} sx={{ "&.Mui-checked": { color: BRAND } }} />}
            label={<Typography fontSize={12.5}>In contacts ne marketing messages ke liye consent diya hai</Typography>}
          />

          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
            <Button size="small" startIcon={<DownloadRoundedIcon />} onClick={downloadSample} sx={{ textTransform: "none", fontWeight: 700, color: BRAND_DARK }}>
              Download Sample
            </Button>
            <Button
              size="small" variant="contained" onClick={uploadCsv} disabled={csvBusy || !csvFile}
              startIcon={csvBusy ? <CircularProgress size={14} color="inherit" /> : <CloudUploadOutlinedIcon />}
              sx={{ textTransform: "none", fontWeight: 800, bgcolor: BRAND, boxShadow: "none", "&:hover": { bgcolor: BRAND_DARK, boxShadow: "none" } }}
            >
              Import &amp; use
            </Button>
          </Box>
        </Box>
      )}

      {auto.error && <Alert severity="error" sx={{ mt: 1.5 }}>{auto.error}</Alert>}

      <Box sx={{ mt: 1.5, p: 1.2, borderRadius: "12px", bgcolor: warn ? "#fff4e5" : "#e3f8ee", border: warn ? "1px solid #ffd8a8" : "1px solid #c9eedc", display: "flex", alignItems: "center", gap: 1.2 }}>
        <Box sx={{ width: 30, height: 30, borderRadius: "50%", bgcolor: warn ? "#f59e0b" : BRAND, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
          {auto.loading ? <CircularProgress size={16} color="inherit" /> : <CheckCircleRoundedIcon sx={{ fontSize: 18 }} />}
        </Box>
        <Box>
          <Typography fontWeight={800} fontSize={13.5}>Total Recipients: {recipients.toLocaleString()}</Typography>
          <Typography fontSize={12} color="text.secondary">
            {recipientsError || `Message sirf in ${recipients.toLocaleString()} contacts ko jayega`}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}