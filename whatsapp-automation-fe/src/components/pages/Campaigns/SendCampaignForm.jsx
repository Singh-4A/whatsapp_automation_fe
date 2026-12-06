// src/components/pages/Campaigns/SendCampaignPage.jsx
//
// Route:  <Route path="/campaigns/send" element={<SendCampaignPage />} />
//
// Flow: Audience -> Template -> Review -> Send (ya Schedule for Later)
// Schedule rule: abhi se kam se kam 5 minute baad, zyada se zyada 15 din tak (scheduleRules.js)
//
// LAYOUT FIXES (is version mein):
//  - Page ab poori available width leta hai (maxWidth 1800, chhota padding)
//  - Bottom bar ab position:sticky hai (fixed nahi) -> sidebar ki width hardcode nahi karni padti,
//    aur wo content ko dhakti bhi nahi
//  - Desktop grid: left flexible + right preview 400px (xl par 440px)
//  - Template cards: auto-fill grid (mobile pe 2 columns, desktop pe zyada)
//  - Mobile pe buttons chhote labels ke saath, text white + single line
//  - Preview card desktop par sticky, aur lamba ho to apne andar scroll hota hai

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Alert,
    Autocomplete,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControlLabel,
    Paper,
    Skeleton,
    Snackbar,
    TextField,
    Typography,
} from "@mui/material";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import ChatRoundedIcon from "@mui/icons-material/ChatRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";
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
import {
    MAX_RECIPIENTS,
    MIN_RECIPIENTS,
    getScheduleBounds,
    validateRecipients,
    validateSchedule,
} from "./scheduleRules";
import ScheduleDateTimeField from "./ScheduleDateTimeField";
import { getTemplatesApi } from "../../api/templates.api";
import { configureCampaign, runCampaign } from "../../api/campaignApi";
import { createWhatsAppCampaignWithFlow, getWhatsAppByBusiness, updateChatbotNode } from "../../api/whatsapp.api";

const BRAND = "#20c18e";
const BRAND_DARK = "#18a97c";
const WA_GREEN = "#075E54";

const AUDIENCE_OPTIONS = [
    { key: "all", title: "All Contacts", icon: PeopleAltRoundedIcon, color: BRAND, bg: "#e3f8f0" },
    { key: "tags", title: "By Tags", icon: SellOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "VIP, Regular, New" },
    { key: "select", title: "Select Contacts", icon: PersonRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Choose manually" },
    { key: "csv", title: "Import CSV", icon: CloudUploadOutlinedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Upload your list" },
    { key: "recent", title: "Recent Customers", icon: AccessTimeRoundedIcon, color: "#2563EB", bg: "#e5eeff", sub: "Last 30 days" },
    { key: "optin", title: "Marketing Opt-in", icon: StarRoundedIcon, color: "#F59E0B", bg: "#fff3dc", sub: "Only opted-in contacts" },
];

const STEPS = [
    { title: "Audience", sub: "Select your recipients" },
    { title: "Template", sub: "Choose template" },
    { title: "Review", sub: "Check details" },
    { title: "Send", sub: "Launch campaign" },
];

// ------------------------------ helpers ------------------------------------
const pickList = (resp) => {
    const d = resp?.data ?? resp;
    if (Array.isArray(d)) return d;
    if (Array.isArray(d?.data)) return d.data;
    if (Array.isArray(d?.templates)) return d.templates;
    return [];
};

const getComp = (tpl, type) =>
    (Array.isArray(tpl?.components) ? tpl.components : []).find(
        (c) => String(c?.type || "").toUpperCase() === type
    );

// Preview ke liye {{1}} = contact naam, {{2}} = business naam (campaignRunner jaisa hi)
const fillVars = (text, vars) =>
    String(text || "").replace(/\{\{\s*(\d+)\s*\}\}/g, (_, n) => vars[Number(n) - 1] ?? "");

const isApproved = (t) => !t?.status || String(t.status).toUpperCase() === "APPROVED";

const fmtDateTime = (v) => {
    const d = new Date(v);
    return isNaN(d.getTime())
        ? "—"
        : d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
};

const SAMPLE_CSV = "phone,name,tags\n9876543210,Rohit,VIP\n9123456780,Sneha,New|Regular\n";

// CSV: phone,name(optional),tags(optional) -> [{ phone, name, tags }]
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

// ------------------------------ preview ------------------------------------
function MessagePreview({ template, businessName }) {
    const header = getComp(template, "HEADER");
    const body = getComp(template, "BODY");
    const footer = getComp(template, "FOOTER");
    const buttons = getComp(template, "BUTTONS")?.buttons || [];
    const vars = ["Customer", businessName || "Our Store"];

    const headerFormat = String(header?.format || "").toUpperCase();
    const headerImg = headerFormat === "IMAGE" ? header?.example?.header_handle?.[0] : null;
    const bodyText = body?.text || template?.bodyText || "";
    const time = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

    return (
        <Box
            sx={{
                mx: "auto", width: "100%", maxWidth: 340, borderRadius: "34px", p: "10px",
                bgcolor: "#0f172a", boxShadow: "0 10px 30px rgba(15,23,42,0.18)",
            }}
        >
            <Box sx={{ borderRadius: "26px", overflow: "hidden", bgcolor: "#ECE5DD", minHeight: { xs: 320, sm: 420 } }}>
                {/* WhatsApp top bar */}
                <Box sx={{ bgcolor: WA_GREEN, color: "#fff", px: 1.5, py: 1.2, display: "flex", alignItems: "center", gap: 1 }}>
                    <ArrowBackIosNewRoundedIcon sx={{ fontSize: 16 }} />
                    <Box sx={{ width: 34, height: 34, borderRadius: "50%", bgcolor: "#fff", color: WA_GREEN, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                        {(businessName || "B").slice(0, 1).toUpperCase()}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography noWrap fontWeight={700} fontSize={14} lineHeight={1.2}>
                            {businessName || "Your Business"}
                        </Typography>
                        <Typography fontSize={11} sx={{ opacity: 0.8 }}>Business account</Typography>
                    </Box>
                    <VideocamRoundedIcon sx={{ fontSize: 20 }} />
                    <CallRoundedIcon sx={{ fontSize: 18 }} />
                    <MoreVertRoundedIcon sx={{ fontSize: 18 }} />
                </Box>

                <Box sx={{ p: 1.5 }}>
                    <Box sx={{ textAlign: "center", mb: 1.2 }}>
                        <Chip label="Today" size="small" sx={{ bgcolor: "#e1ebf2", fontSize: 11, height: 22 }} />
                    </Box>

                    {!template ? (
                        <Box sx={{ textAlign: "center", py: { xs: 5, sm: 8 }, px: 2, color: "text.secondary" }}>
                            <ChatRoundedIcon sx={{ fontSize: 40, opacity: 0.4 }} />
                            <Typography variant="body2" mt={1}>Template chunte hi message preview yahan dikhega</Typography>
                        </Box>
                    ) : (
                        <Box sx={{ bgcolor: "#fff", borderRadius: "10px", borderTopLeftRadius: 0, p: 0.8, boxShadow: "0 1px 1px rgba(0,0,0,0.1)", maxWidth: "94%" }}>
                            {headerImg && (
                                <Box component="img" src={headerImg} alt="" sx={{ width: "100%", borderRadius: "8px", display: "block", mb: 0.8, maxHeight: 180, objectFit: "cover" }} />
                            )}
                            {headerFormat === "TEXT" && header?.text && (
                                <Typography fontWeight={700} fontSize={14} px={0.7} pt={0.4}>{fillVars(header.text, vars)}</Typography>
                            )}
                            <Typography fontSize={14} px={0.7} py={0.4} sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                {fillVars(bodyText, vars) || `Template: ${template.name}`}
                            </Typography>
                            {footer?.text && (
                                <Typography fontSize={12} color="text.secondary" px={0.7}>{footer.text}</Typography>
                            )}
                            <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 0.4, px: 0.7, pb: 0.3 }}>
                                <Typography fontSize={11} color="text.secondary">{time}</Typography>
                                <DoneAllRoundedIcon sx={{ fontSize: 15, color: "#53bdeb" }} />
                            </Box>
                            {buttons.length > 0 && (
                                <Box sx={{ borderTop: "1px solid #eef1f4", mt: 0.5 }}>
                                    {buttons.map((b, i) => (
                                        <Typography key={i} align="center" fontSize={13.5} fontWeight={600} color="#0a7cff" py={0.9}
                                            sx={{ borderTop: i ? "1px solid #eef1f4" : 0 }}>
                                            {b.text}
                                        </Typography>
                                    ))}
                                </Box>
                            )}
                        </Box>
                    )}
                </Box>
            </Box>
        </Box>
    );
}

// ------------------------------ page ---------------------------------------
export default function SendCampaignPage() {
    const navigate = useNavigate();

    // bottom bar ki left/width page ke asli area se measure hoti hai (sidebar ho ya na ho, sahi baithegi)
    const rootRef = useRef(null);
    const [barPos, setBarPos] = useState({ left: 0, width: null });
    useEffect(() => {
        const el = rootRef.current;
        if (!el) return undefined;
        const update = () => {
            const r = el.getBoundingClientRect();
            setBarPos({ left: r.left, width: r.width });
        };
        update();
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
        ro?.observe(el);
        window.addEventListener("resize", update);
        return () => { ro?.disconnect(); window.removeEventListener("resize", update); };
    }, []);

    // audience
    const [audienceType, setAudienceType] = useState("all");
    const [stats, setStats] = useState({ optedIn: 0 });
    const [tagList, setTagList] = useState([]);
    const [pickedTags, setPickedTags] = useState([]);
    const [picked, setPicked] = useState([]);
    const [pickQuery, setPickQuery] = useState("");
    const [pickOptions, setPickOptions] = useState([]);
    const [pickLoading, setPickLoading] = useState(false);
    const [auto, setAuto] = useState({ count: 0, contactIds: [], loading: false, error: "" });

    // csv import (isi page par)
    const csvInputRef = useRef(null);
    const [csvFile, setCsvFile] = useState(null);
    const [csvDrag, setCsvDrag] = useState(false);
    const [csvConsent, setCsvConsent] = useState(true);
    const [csvBusy, setCsvBusy] = useState(false);
    const [csvError, setCsvError] = useState("");
    const [csvDone, setCsvDone] = useState(null); // { found, missing }

    // template
    const [templates, setTemplates] = useState([]);
    const [tplLoading, setTplLoading] = useState(true);
    const [tplError, setTplError] = useState("");
    const [templateId, setTemplateId] = useState("");

    // campaign
    const [name, setName] = useState("");
    const [nameError, setNameError] = useState("");

    // dialogs
    const [reviewOpen, setReviewOpen] = useState(false);
    const [reviewMode, setReviewMode] = useState("now"); // now | later
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [scheduledAt, setScheduledAt] = useState("");
    const [scheduleError, setScheduleError] = useState("");
    const [bounds, setBounds] = useState(getScheduleBounds());
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(null); // { mode, scheduledAt }
    const [toast, setToast] = useState(null);

    const business = useMemo(() => {
        // apne auth/business context se naam lagayein; localStorage fallback sirf example hai
        try { return JSON.parse(localStorage.getItem("business") || "{}"); } catch { return {}; }
    }, []);

    const template = templates.find((t) => String(t.id) === String(templateId)) || null;
    const businessId = String(template?.businessId || business?.id || "");

    const apiType = audienceType === "optin" ? "all" : audienceType; // backend sirf opted-in hi bhejta hai

    // ---------- initial data ----------
    useEffect(() => {
        fetchStats().then((r) => setStats(r.data || {})).catch(() => { });
        fetchTags().then((r) => setTagList((r.data || []).map((t) => t.name))).catch(() => { });

        let cancelled = false;
        setTplLoading(true);
        getTemplatesApi({ status: "APPROVED" })
            .then((r) => !cancelled && setTemplates(pickList(r).filter(isApproved)))
            .catch((e) => !cancelled && setTplError(e?.message || "Templates load nahi hue"))
            .finally(() => !cancelled && setTplLoading(false));
        return () => { cancelled = true; };
    }, []);

    // select contacts: server side search (sirf opted-in)
    useEffect(() => {
        if (audienceType !== "select") return undefined;
        let cancelled = false;
        const t = setTimeout(() => {
            setPickLoading(true);
            fetchContacts({ page: 1, limit: 20, search: pickQuery.trim(), status: "optin" })
                .then((r) => !cancelled && setPickOptions((r.data || []).map(mapContact)))
                .catch(() => { })
                .finally(() => !cancelled && setPickLoading(false));
        }, 300);
        return () => { cancelled = true; clearTimeout(t); };
    }, [audienceType, pickQuery]);

    // all / optin / tags / recent: count backend se
    useEffect(() => {
        if (!["all", "optin", "tags", "recent"].includes(audienceType)) return undefined;
        if (audienceType === "tags" && !pickedTags.length) {
            setAuto({ count: 0, contactIds: [], loading: false, error: "" });
            return undefined;
        }
        let cancelled = false;
        setAuto((a) => ({ ...a, loading: true, error: "" }));
        fetchAudience({ type: apiType, tags: pickedTags })
            .then((r) => !cancelled && setAuto({ count: r.data.count, contactIds: r.data.contactIds || [], loading: false, error: "" }))
            .catch((e) => !cancelled && setAuto({ count: 0, contactIds: [], loading: false, error: e.message }));
        return () => { cancelled = true; };
    }, [audienceType, apiType, pickedTags]);

    const manual = audienceType === "select" || audienceType === "csv"; // dono mein `picked` list use hoti hai
    const recipients = manual ? picked.length : auto.count;
    const contactIds = manual ? picked.map((c) => c.id) : apiType === "all" ? [] : auto.contactIds;
    const sendToAll = apiType === "all";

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

    // CSV import -> phir un numbers ko dhoondh kar is campaign ki audience bana do
    const uploadCsv = async () => {
        if (!csvFile) { setCsvError("Pehle CSV file choose karein"); return; }
        const parsed = parseCsv(await csvFile.text());
        if (!parsed.length) { setCsvError("Koi valid phone number nahi mila. CSV format check karein"); return; }
        if (parsed.length > MAX_RECIPIENTS) { setCsvError(`Ek campaign mein max ${MAX_RECIPIENTS} contacts hi chal sakte hain (CSV mein ${parsed.length} hain)`); return; }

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
            if (!list.length) { setCsvError("Contacts import hue par opted-in nahi mile. Consent wala box tick karein"); return; }
            setPicked(list);
            setCsvDone({ found: list.length, missing: parsed.length - list.length });
            fetchStats().then((r) => setStats(r.data || {})).catch(() => { });
        } catch (e) {
            setCsvError(e?.message || "Import fail ho gaya");
        } finally {
            setCsvBusy(false);
        }
    };
    const audienceLabel = AUDIENCE_OPTIONS.find((o) => o.key === audienceType)?.title;

    // stepper: kaun sa step abhi active hai
    const recipientsError = validateRecipients(recipients);
    const recipientsOk = !recipientsError;
    const showRecipientsWarn = !auto.loading && !csvBusy && !!recipientsError;
    const activeStep = done ? 3 : reviewOpen ? 2 : recipientsOk && template ? 2 : recipientsOk ? 1 : 0;

    // ---------- actions ----------
    const showToast = (message, severity = "success") => setToast({ message, severity });

    const validateBase = () => {
        if (recipientsError) { showToast(recipientsError, "warning"); return false; }
        if (!template) { showToast("Ek approved template chunein", "warning"); return false; }
        if (!name.trim()) { setNameError("Campaign ka naam daalein"); return false; }
        setNameError("");
        return true;
    };

    const openReview = (mode) => {
        if (!validateBase()) return;
        setReviewMode(mode);
        setReviewOpen(true);
    };

    const openSchedule = () => {
        if (!validateBase()) return;
        setBounds(getScheduleBounds());
        setScheduleError("");
        setScheduleOpen(true);
    };

    const confirmSchedule = () => {
        const err = validateSchedule(scheduledAt);
        if (err) { setScheduleError(err); return; }
        setScheduleOpen(false);
        openReview("later");
    };

    const submit = async () => {
        if (reviewMode === "later") {
            const err = validateSchedule(scheduledAt);
            if (err) { setReviewOpen(false); setScheduleError(err); setScheduleOpen(true); return; }
        }

        setBusy(true);
        try {
            // WhatsApp account: template se, warna business ka pehla account
            let whatsappAccountId = template?.whatsAppAccountId || "";
            if (!whatsappAccountId) {
                const accRes = await getWhatsAppByBusiness({ businessId });
                const accList = accRes?.data?.data || accRes?.data || accRes || [];
                whatsappAccountId = Array.isArray(accList) ? accList[0]?.id || "" : "";
            }
            if (!whatsappAccountId) throw new Error("WhatsApp account nahi mila");

            // modal jaisa hi flow campaign banao (image + buttons isi se jate hain)
            const res = await createWhatsAppCampaignWithFlow({
                businessId,
                name: name.trim(),
                whatsappAccountId,
                templateId: String(template.id),
                contactIds: sendToAll ? [] : contactIds,
                sendToAll,
                type: "FLOW",
            });
            const d = res?.data?.data || res?.data || {};
            const id = d?.campaign?.id;
            const startNodeId = d?.startNode?.id;
            if (!id) throw new Error("Campaign create nahi hua");

            if (startNodeId) {
                await updateChatbotNode(startNodeId, {
                    type: "TEMPLATE",
                    templateId: String(template.id),
                    message: "",
                });
            }

            if (reviewMode === "now") {
                await runCampaign(id, { sendToAll, contactIds: sendToAll ? [] : contactIds });
                setDone({ mode: "now" });
            } else {
                await configureCampaign(id, {
                    name: name.trim(),
                    status: "SCHEDULED",
                    scheduledAt: new Date(scheduledAt).toISOString(),
                    sendToAll,
                    contactIds: sendToAll ? [] : contactIds,
                });
                setDone({ mode: "later", scheduledAt });
            }
            setReviewOpen(false);
        } catch (e) {
            showToast(e?.response?.data?.message || e?.message || "Kuch gadbad ho gayi", "error");
        } finally {
            setBusy(false);
        }
    };
    const resetAll = () => {
        setDone(null); setName(""); setTemplateId(""); setScheduledAt("");
        setPicked([]); setPickedTags([]); setAudienceType("all");
    };

    // common card style
    const cardSx = { p: { xs: 1.5, sm: 2, md: 2.5 }, borderRadius: "18px", border: "1px solid #E8ECF2" };

    // ---------- UI ----------
    return (
        <Box ref={rootRef} sx={{ bgcolor: "#f6f8fb", minHeight: "100%", width: "100%" }}>
            <Box
                sx={{
                    // chhota padding + bada maxWidth => desktop par white space kam
                    p: { xs: 1, sm: 1.5, md: 2 },
                    pb: { xs: 12, md: 11 }, // fixed bottom bar ke liye jagah
                    width: "100%", maxWidth: 1800, mx: "auto", boxSizing: "border-box",
                }}
            >
                {/* header */}
                <Paper elevation={0} sx={{ borderRadius: "20px", border: "1px solid #E8ECF2", overflow: "hidden" }}>
                    <Box sx={{ p: { xs: 1.5, md: 2.5 }, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                        <Box sx={{ width: { xs: 44, md: 52 }, height: { xs: 44, md: 52 }, borderRadius: "16px", bgcolor: "#dcf5eb", color: BRAND, display: "grid", placeItems: "center", flexShrink: 0 }}>
                            <SendRoundedIcon />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 160 }}>
                            <Typography fontWeight={800} fontSize={{ xs: 19, md: 24 }}>Send Campaign</Typography>
                            <Typography variant="body2" color="text.secondary">
                                Send offers, updates and promotions to your customers
                            </Typography>
                        </Box>
                        <Button
                            startIcon={<ArrowBackRoundedIcon />} onClick={() => navigate("/campaigns")}
                            sx={{ textTransform: "none", fontWeight: 700, bgcolor: "#e3f8f0", color: BRAND_DARK, borderRadius: "10px", px: 2, whiteSpace: "nowrap", "&:hover": { bgcolor: "#d3f1e6" } }}
                        >
                            Back to Campaigns
                        </Button>
                    </Box>

                    <Divider />

                    {/* stepper */}
                    <Box sx={{ px: { xs: 1.5, md: 3 }, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                        {STEPS.map((s, i) => {
                            const state = i < activeStep ? "done" : i === activeStep ? "active" : "todo";
                            return (
                                <Box key={s.title} sx={{ display: "flex", alignItems: "center", gap: 1.2, flex: i < STEPS.length - 1 ? 1 : "0 0 auto", minWidth: 0 }}>
                                    <Box
                                        sx={{
                                            width: 34, height: 34, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
                                            fontWeight: 800, fontSize: 14, color: "#fff",
                                            bgcolor: state === "todo" ? "#8d99ab" : BRAND,
                                        }}
                                    >
                                        {state === "done" ? <CheckCircleRoundedIcon sx={{ fontSize: 20 }} /> : i + 1}
                                    </Box>
                                    <Box sx={{ display: { xs: state === "active" ? "block" : "none", md: "block" }, minWidth: 0 }}>
                                        <Typography fontWeight={700} fontSize={15} color={state === "todo" ? "text.primary" : BRAND_DARK} noWrap>{s.title}</Typography>
                                        <Typography fontSize={12} color="text.secondary" noWrap sx={{ display: { xs: "none", sm: "block" } }}>{s.sub}</Typography>
                                    </Box>
                                    {i < STEPS.length - 1 && (
                                        <Box sx={{ flex: 1, height: 2, bgcolor: i < activeStep ? BRAND : "#dfe5ec", mx: { xs: 0.5, md: 2 }, minWidth: 12, borderRadius: 2 }} />
                                    )}
                                </Box>
                            );
                        })}
                    </Box>
                </Paper>

                {/* success state */}
                {done && (
                    <Alert
                        severity="success" sx={{ mt: 2, borderRadius: "14px" }}
                        action={
                            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                                <Button color="inherit" size="small" onClick={() => navigate("/campaigns")}>View campaigns</Button>
                                <Button color="inherit" size="small" onClick={resetAll}>New campaign</Button>
                            </Box>
                        }
                    >
                        {done.mode === "now"
                            ? `"${name}" send hona shuru ho gaya hai.`
                            : `"${name}" ${fmtDateTime(done.scheduledAt)} ke liye schedule ho gaya.`}
                    </Alert>
                )}

                {/* main grid: left flexible, right preview fixed width */}
                <Box
                    sx={{
                        display: "grid", gap: 2, mt: 2, alignItems: "start",
                        gridTemplateColumns: {
                            xs: "minmax(0, 1fr)",
                            lg: "minmax(0, 1fr) 400px",
                            xl: "minmax(0, 1fr) 440px",
                        },
                    }}
                >
                    {/* LEFT */}
                    <Box sx={{ display: "grid", gap: 2, minWidth: 0 }}>
                        {/* campaign name */}
                        <Paper elevation={0} sx={cardSx}>
                            <Typography fontWeight={800} fontSize={16} mb={1}>Campaign name</Typography>
                            <TextField
                                fullWidth size="small" placeholder="e.g. Diwali Mobile Sale"
                                value={name} onChange={(e) => { setName(e.target.value); setNameError(""); }}
                                error={!!nameError} helperText={nameError || "Sirf aapko dikhega, customers ko nahi"}
                                inputProps={{ maxLength: 80 }}
                            />
                        </Paper>

                        {/* audience */}
                        <Paper elevation={0} sx={cardSx}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
                                <Box sx={{ width: 46, height: 46, borderRadius: "50%", bgcolor: "#dcf5eb", color: BRAND, display: "grid", placeItems: "center", flexShrink: 0 }}>
                                    <PeopleAltRoundedIcon />
                                </Box>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography fontWeight={800} fontSize={17}>Select Audience</Typography>
                                    <Typography variant="body2" color="text.secondary">Choose who will receive this campaign</Typography>
                                </Box>
                            </Box>

                            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
                                {AUDIENCE_OPTIONS.map((o) => {
                                    const active = audienceType === o.key;
                                    const Icon = o.icon;
                                    const sub = o.key === "all" ? `${Number(stats.optedIn || 0).toLocaleString()} contacts` : o.sub;
                                    return (
                                        <Box
                                            key={o.key} onClick={() => setAudienceType(o.key)} role="button" tabIndex={0}
                                            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setAudienceType(o.key)}
                                            sx={{
                                                display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderRadius: "14px", cursor: "pointer",
                                                border: `1.5px solid ${active ? BRAND : "#E3E8EF"}`, bgcolor: active ? "#effaf5" : "#fff",
                                                transition: "border-color .15s, background-color .15s",
                                                "&:focus-visible": { outline: `2px solid ${BRAND}`, outlineOffset: 2 },
                                            }}
                                        >
                                            <Box sx={{ width: 42, height: 42, borderRadius: "50%", bgcolor: o.bg, color: o.color, display: "grid", placeItems: "center", flexShrink: 0 }}>
                                                <Icon fontSize="small" />
                                            </Box>
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography fontWeight={700} fontSize={14.5} noWrap>{o.title}</Typography>
                                                <Typography fontSize={12.5} color="text.secondary" noWrap>{sub}</Typography>
                                            </Box>
                                            {active ? (
                                                <CheckCircleRoundedIcon sx={{ color: BRAND, flexShrink: 0 }} />
                                            ) : (
                                                <Box sx={{ width: 20, height: 20, borderRadius: "50%", border: "2px solid #CBD5E1", flexShrink: 0 }} />
                                            )}
                                        </Box>
                                    );
                                })}
                            </Box>

                            {audienceType === "tags" && (
                                <Autocomplete
                                    multiple size="small" options={tagList} value={pickedTags} onChange={(_, v) => setPickedTags(v)}
                                    renderInput={(params) => <TextField {...params} placeholder="Select tags" />}
                                    sx={{ mt: 2 }}
                                />
                            )}

                            {audienceType === "select" && (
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
                                            helperText={`Sirf opted-in contacts · ${MIN_RECIPIENTS} se ${MAX_RECIPIENTS} tak chun sakte hain`} />
                                    )}
                                    sx={{ mt: 2 }}
                                />
                            )}

                            {audienceType === "csv" && (
                                <Box sx={{ mt: 2 }}>
                                    <Box
                                        onClick={() => csvInputRef.current?.click()}
                                        onDragOver={(e) => { e.preventDefault(); setCsvDrag(true); }}
                                        onDragLeave={() => setCsvDrag(false)}
                                        onDrop={(e) => { e.preventDefault(); setCsvDrag(false); pickCsv(e.dataTransfer.files?.[0]); }}
                                        sx={{
                                            border: `2px dashed ${csvDrag ? BRAND : "#C7D0DD"}`, bgcolor: csvDrag ? "#F0FAF4" : "#FAFBFD",
                                            borderRadius: "14px", py: 3, px: 2, textAlign: "center", cursor: "pointer",
                                        }}
                                    >
                                        <CloudUploadOutlinedIcon sx={{ fontSize: 42, color: BRAND }} />
                                        <Typography fontWeight={700} mt={0.5} sx={{ wordBreak: "break-all" }}>
                                            {csvFile ? csvFile.name : "CSV file yahan drop karein ya click karein"}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            Format: phone,name(optional),tags(optional) · {MIN_RECIPIENTS} se {MAX_RECIPIENTS} contacts
                                        </Typography>
                                        <input ref={csvInputRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => pickCsv(e.target.files?.[0])} />
                                    </Box>

                                    {csvError && <Alert severity="error" sx={{ mt: 1.5 }}>{csvError}</Alert>}
                                    {csvDone && (
                                        <Alert severity={csvDone.missing ? "warning" : "success"} sx={{ mt: 1.5 }}>
                                            {csvDone.found} contacts audience mein add ho gaye{csvDone.missing ? `, ${csvDone.missing} opted-in nahi mile` : ""}.
                                        </Alert>
                                    )}

                                    <FormControlLabel
                                        control={<Checkbox checked={csvConsent} onChange={(e) => setCsvConsent(e.target.checked)} sx={{ "&.Mui-checked": { color: BRAND } }} />}
                                        label="In contacts ne marketing messages ke liye consent diya hai"
                                        sx={{ mt: 0.5 }}
                                    />

                                    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mt: 0.5 }}>
                                        <Button startIcon={<DownloadRoundedIcon />} onClick={downloadSample} sx={{ textTransform: "none", fontWeight: 700, color: BRAND_DARK }}>
                                            Download Sample
                                        </Button>
                                        <Button
                                            variant="contained" onClick={uploadCsv} disabled={csvBusy || !csvFile}
                                            startIcon={csvBusy ? <CircularProgress size={16} color="inherit" /> : <CloudUploadOutlinedIcon />}
                                            sx={{ textTransform: "none", fontWeight: 800, color: "#fff", bgcolor: BRAND, boxShadow: "none", "&:hover": { bgcolor: BRAND_DARK, boxShadow: "none" } }}
                                        >
                                            Import &amp; use
                                        </Button>
                                    </Box>
                                </Box>
                            )}

                            {auto.error && <Alert severity="error" sx={{ mt: 2 }}>{auto.error}</Alert>}

                            <Box sx={{ mt: 2, p: 1.5, borderRadius: "12px", bgcolor: showRecipientsWarn ? "#fff4e5" : "#e3f8ee", border: showRecipientsWarn ? "1px solid #ffd8a8" : "1px solid #c9eedc", display: "flex", alignItems: "center", gap: 1.5 }}>
                                <Box sx={{ width: 36, height: 36, borderRadius: "50%", bgcolor: showRecipientsWarn ? "#f59e0b" : BRAND, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
                                    {auto.loading ? <CircularProgress size={18} color="inherit" /> : <CheckCircleRoundedIcon fontSize="small" />}
                                </Box>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography fontWeight={800} fontSize={15}>Total Recipients: {recipients.toLocaleString()}</Typography>
                                    <Typography fontSize={12.5} color="text.secondary">
                                        {recipientsError || `This campaign will be sent to ${recipients.toLocaleString()} eligible contacts`}
                                    </Typography>
                                </Box>
                            </Box>
                        </Paper>

                        {/* template */}
                        <Paper elevation={0} sx={cardSx}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2, flexWrap: "wrap" }}>
                                <Box sx={{ width: 46, height: 46, borderRadius: "50%", bgcolor: "#dcf5eb", color: BRAND, display: "grid", placeItems: "center", flexShrink: 0 }}>
                                    <ChatRoundedIcon />
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 160 }}>
                                    <Typography fontWeight={800} fontSize={17}>Select Template</Typography>
                                    <Typography variant="body2" color="text.secondary">Choose an approved WhatsApp template</Typography>
                                </Box>
                                <Button
                                    endIcon={<ArrowForwardRoundedIcon />} onClick={() => navigate("/campaigns/templates")}
                                    sx={{ textTransform: "none", fontWeight: 700, color: BRAND_DARK }}
                                >
                                    View All Templates
                                </Button>
                            </Box>

                            {tplError && <Alert severity="error" sx={{ mb: 2 }}>{tplError}</Alert>}

                            {/* auto-fill grid: mobile pe 2 columns, bade screen par apne aap zyada */}
                            <Box
                                sx={{
                                    display: "grid", gap: { xs: 1, sm: 1.5 },
                                    gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(150px, 1fr))" },
                                }}
                            >
                                {tplLoading
                                    ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={140} sx={{ borderRadius: "14px" }} />)
                                    : templates.map((t) => {
                                        const active = String(t.id) === String(templateId);
                                        const img = getComp(t, "HEADER")?.example?.header_handle?.[0];
                                        return (
                                            <Box
                                                key={t.id} onClick={() => setTemplateId(t.id)} role="button" tabIndex={0}
                                                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setTemplateId(t.id)}
                                                sx={{
                                                    position: "relative", p: 1, borderRadius: "14px", cursor: "pointer", textAlign: "center", minWidth: 0,
                                                    border: `1.5px solid ${active ? BRAND : "#E3E8EF"}`, bgcolor: active ? "#effaf5" : "#fff",
                                                    "&:focus-visible": { outline: `2px solid ${BRAND}`, outlineOffset: 2 },
                                                }}
                                            >
                                                <Box sx={{ width: "100%", aspectRatio: "16 / 10", borderRadius: "10px", bgcolor: "#f1f5f9", overflow: "hidden", display: "grid", placeItems: "center", mb: 1 }}>
                                                    {img ? (
                                                        <Box component="img" src={img} alt="" loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                                    ) : (
                                                        <ChatRoundedIcon sx={{ color: "#94a3b8" }} />
                                                    )}
                                                </Box>
                                                {active && <CheckCircleRoundedIcon sx={{ position: "absolute", top: 4, right: 4, color: BRAND, bgcolor: "#fff", borderRadius: "50%" }} />}
                                                <Typography fontWeight={700} fontSize={13} noWrap>{String(t.name || "").replace(/_/g, " ")}</Typography>
                                                <Chip label="Approved" size="small" sx={{ mt: 0.6, height: 20, fontSize: 11, fontWeight: 700, bgcolor: "#dcf5eb", color: "#15803D" }} />
                                            </Box>
                                        );
                                    })}
                            </Box>

                            {!tplLoading && !templates.length && !tplError && (
                                <Typography color="text.secondary" textAlign="center" py={3}>
                                    Koi approved template nahi mila. Pehle Templates page se template banayein.
                                </Typography>
                            )}
                        </Paper>
                    </Box>

                    {/* RIGHT: preview (desktop par sticky, lamba ho to apne andar scroll) */}
                    <Paper
                        elevation={0}
                        sx={{
                            ...cardSx, minWidth: 0,
                            position: { lg: "sticky" }, top: { lg: 12 },
                            maxHeight: { lg: "calc(100vh - 24px)" }, overflowY: { lg: "auto" },
                        }}
                    >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                            <VisibilityOutlinedIcon sx={{ color: BRAND }} />
                            <Typography fontWeight={800} fontSize={16}>Message Preview</Typography>
                        </Box>
                        <MessagePreview template={template} businessName={business?.name} />
                    </Paper>
                </Box>

                {/* bottom action bar: sticky => sidebar width ki zaroorat nahi, content ko dhakta bhi nahi */}
                <Box
                    sx={{
                        position: "fixed", bottom: 0, zIndex: 1050, boxSizing: "border-box",
                        left: barPos.left,
                        width: barPos.width || "100%",
                        bgcolor: "#ffffff", // solid: peeche ka content nahi dikhega
                        borderTop: "1px solid #E8ECF2",
                        boxShadow: "0 -4px 16px rgba(15,23,42,0.08)",
                        px: { xs: 1.5, md: 3 }, pt: 1.25,
                        pb: "calc(10px + env(safe-area-inset-bottom, 0px))",
                        display: "flex", justifyContent: "space-between", gap: 1,
                    }}
                >
                    <Button
                        variant="outlined" startIcon={<ScheduleRoundedIcon />} onClick={openSchedule} disabled={busy || !!done}
                        sx={{
                            textTransform: "none", fontWeight: 700, borderRadius: "10px", color: BRAND_DARK, borderColor: BRAND,
                            whiteSpace: "nowrap", fontSize: { xs: 13.5, sm: 14.5 }, px: { xs: 1.5, sm: 2.5 },
                            flex: { xs: 1, sm: "0 0 auto" }, minWidth: 0,
                        }}
                    >
                        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Schedule for Later</Box>
                        <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>Schedule</Box>
                    </Button>
                    <Button
                        variant="contained" startIcon={<SendRoundedIcon />} onClick={() => openReview("now")} disabled={busy || !!done}
                        sx={{
                            textTransform: "none", fontWeight: 800, borderRadius: "10px", color: "#fff", bgcolor: BRAND, boxShadow: "none",
                            whiteSpace: "nowrap", fontSize: { xs: 13.5, sm: 14.5 }, px: { xs: 1.5, sm: 3 },
                            flex: { xs: 1, sm: "0 0 auto" }, minWidth: 0,
                            "&:hover": { bgcolor: BRAND_DARK, boxShadow: "none" },
                        }}
                    >
                        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Send Campaign Now</Box>
                        <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>Send Now</Box>
                    </Button>
                </Box>
            </Box>

            {/* schedule dialog */}
            <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle sx={{ fontWeight: 800 }}>Schedule for Later</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                        Koi bhi aane wala date aur time chunein. Campaign usi time par chalega.
                    </Typography>
                    <ScheduleDateTimeField
                        value={scheduledAt}
                        onChange={(v) => { setScheduledAt(v); setScheduleError(""); }}
                        min={bounds.min}
                        error={scheduleError}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setScheduleOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
                    <Button variant="contained" onClick={confirmSchedule}
                        sx={{ textTransform: "none", fontWeight: 800, color: "#fff", bgcolor: BRAND, boxShadow: "none", "&:hover": { bgcolor: BRAND_DARK } }}>
                        Continue
                    </Button>
                </DialogActions>
            </Dialog>

            {/* review dialog */}
            <Dialog open={reviewOpen} onClose={() => !busy && setReviewOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle sx={{ fontWeight: 800 }}>Review campaign</DialogTitle>
                <DialogContent>
                    {[
                        ["Name", name],
                        ["Audience", `${audienceLabel} · ${recipients.toLocaleString()} contacts`],
                        ["Template", String(template?.name || "").replace(/_/g, " ")],
                        ["When", reviewMode === "now" ? "Abhi send hoga" : fmtDateTime(scheduledAt)],
                    ].map(([k, v]) => (
                        <Box key={k} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 1, borderBottom: "1px solid #F1F4F9" }}>
                            <Typography color="text.secondary" fontSize={14}>{k}</Typography>
                            <Typography fontWeight={700} fontSize={14} textAlign="right" sx={{ wordBreak: "break-word" }}>{v}</Typography>
                        </Box>
                    ))}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button disabled={busy} onClick={() => setReviewOpen(false)} sx={{ textTransform: "none" }}>Back</Button>
                    <Button
                        variant="contained" disabled={busy} onClick={submit}
                        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : reviewMode === "now" ? <SendRoundedIcon /> : <ScheduleRoundedIcon />}
                        sx={{ textTransform: "none", fontWeight: 800, color: "#fff", bgcolor: BRAND, boxShadow: "none", "&:hover": { bgcolor: BRAND_DARK } }}
                    >
                        {reviewMode === "now" ? "Send now" : "Schedule"}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast(null)} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
                {toast ? <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)}>{toast.message}</Alert> : undefined}
            </Snackbar>
        </Box>
    );
}