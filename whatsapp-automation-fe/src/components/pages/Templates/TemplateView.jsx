import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  Typography,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import CallRoundedIcon from "@mui/icons-material/CallRounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";

import { useNavigate, useParams } from "react-router-dom";
import api from "../../../api/axios";

// ---------------- helpers ----------------
function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function shortText(s, n = 90) {
  if (!s) return "";
  const str = String(s);
  return str.length > n ? str.slice(0, n) + "…" : str;
}

function statusChipProps(status) {
  const s = String(status || "").toUpperCase();

  if (s === "APPROVED")
    return {
      label: "APPROVED",
      icon: <VerifiedRoundedIcon sx={{ fontSize: 18 }} />,
      sx: {
        bgcolor: "rgba(34,197,94,0.14)",
        color: "#166534",
        fontWeight: 950,
        borderRadius: "999px",
      },
    };

  if (s === "PENDING")
    return {
      label: "PENDING",
      icon: <HourglassTopRoundedIcon sx={{ fontSize: 18 }} />,
      sx: {
        bgcolor: "rgba(245,158,11,0.16)",
        color: "#92400e",
        fontWeight: 950,
        borderRadius: "999px",
      },
    };

  if (s === "REJECTED")
    return {
      label: "REJECTED",
      icon: <CancelRoundedIcon sx={{ fontSize: 18 }} />,
      sx: {
        bgcolor: "rgba(239,68,68,0.14)",
        color: "#991b1b",
        fontWeight: 950,
        borderRadius: "999px",
      },
    };

  return {
    label: s || "—",
    sx: {
      bgcolor: "rgba(148,163,184,0.20)",
      color: "#334155",
      fontWeight: 950,
      borderRadius: "999px",
    },
  };
}

function pickHeaderType(t) {
  const c = Array.isArray(t?.components) ? t.components : [];
  const header = c.find((x) => x?.type === "HEADER");
  if (!header) return "—";
  return header.format || "—";
}

function extractHeaderUrl(t) {
  const c = Array.isArray(t?.components) ? t.components : [];
  const header = c.find((x) => x?.type === "HEADER");
  const url = header?.example?.header_handle?.[0];
  return url || "";
}

function extractBodyText(t) {
  if (!t) return "";
  // prefer tpl.bodyText
  if (t.bodyText) return t.bodyText;

  const c = Array.isArray(t?.components) ? t.components : [];
  const body = c.find((x) => x?.type === "BODY");
  return body?.text || "";
}

function extractBodyExampleValue(t) {
  const c = Array.isArray(t?.components) ? t.components : [];
  const body = c.find((x) => x?.type === "BODY");
  const first = body?.example?.body_text?.[0]?.[0];
  return first || "";
}

function extractButtons(t) {
  const c = Array.isArray(t?.components) ? t.components : [];
  const btn = c.find((x) => x?.type === "BUTTONS");
  return Array.isArray(btn?.buttons) ? btn.buttons : [];
}

function replaceVars(text, vars = []) {
  if (!text) return "";
  let out = String(text);
  // WhatsApp format: {{1}}, {{2}} ...
  vars.forEach((v, idx) => {
    const key = `{{${idx + 1}}}`;
    out = out.split(key).join(v ?? "");
  });
  return out;
}

// ---------------- API helpers ----------------
export async function getTemplateByIdApi(id) {
  const res = await api.get(`/templates/${id}`);
  return res.data;
}

export async function deleteTemplateApi(id) {
  const res = await api.delete(`/templates/${id}`);
  return res.data;
}

// ---------------- Preview UI ----------------
function PreviewPanel({ loading, tpl }) {
  const headerUrl = useMemo(() => extractHeaderUrl(tpl), [tpl]);
  const bodyRaw = useMemo(() => extractBodyText(tpl), [tpl]);
  const exampleName = useMemo(() => {
    // variables array preferred, else BODY example
    const v = Array.isArray(tpl?.variables) ? tpl.variables : [];
    return v[0] || extractBodyExampleValue(tpl) || "John";
  }, [tpl]);

  const bodyText = useMemo(() => replaceVars(bodyRaw, [exampleName]), [bodyRaw, exampleName]);

  const buttons = useMemo(() => extractButtons(tpl), [tpl]);

  return (
    <Card
      sx={{
        borderRadius: "18px",
        border: "1px solid #E5E7EB",
        boxShadow: "none",
        position: { xs: "relative", md: "sticky" },
        top: { md: 14 },
      }}
    >
      <CardContent sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography sx={{ fontWeight: 950, color: "#0f172a" }}>Preview</Typography>
            <Typography sx={{ color: "#64748b", fontWeight: 650, fontSize: 12 }}>
              Live preview (approx)
            </Typography>
          </Box>

          <Chip
            label={loading ? "Loading" : "Ready"}
            sx={{
              fontWeight: 950,
              borderRadius: "999px",
              bgcolor: loading ? "rgba(148,163,184,0.20)" : "rgba(34,197,94,0.14)",
              color: loading ? "#334155" : "#166534",
            }}
          />
        </Stack>

        <Divider sx={{ my: 1.4 }} />

        {/* Phone mock */}
        <Box
          sx={{
            mx: "auto",
            width: 340,
            maxWidth: "100%",
            borderRadius: "30px",
            bgcolor: "#0b1220",
            p: 1.2,
          }}
        >
          <Box
            sx={{
              borderRadius: "24px",
              bgcolor: "#0f766e",
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.15)",
            }}
          >
            {/* top bar */}
            <Box sx={{ px: 1.5, py: 1.1, display: "flex", alignItems: "center", gap: 1 }}>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: "10px",
                  bgcolor: "rgba(255,255,255,0.18)",
                  display: "grid",
                  placeItems: "center",
                  color: "white",
                  fontWeight: 950,
                }}
              >
                W
              </Box>

              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ color: "white", fontWeight: 950, fontSize: 14, lineHeight: 1.2 }}>
                  Manu Technologies
                </Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.75)", fontWeight: 650, fontSize: 11 }}>
                  Template message
                </Typography>
              </Box>

              <Chip
                label="WhatsApp"
                size="small"
                sx={{
                  bgcolor: "rgba(255,255,255,0.18)",
                  color: "white",
                  fontWeight: 850,
                  borderRadius: "999px",
                }}
              />
            </Box>

            {/* content area */}
            <Box sx={{ bgcolor: "#f5f5f5", px: 1.2, py: 1.2 }}>
              <Box
                sx={{
                  bgcolor: "white",
                  borderRadius: "18px",
                  p: 1.2,
                  border: "1px solid rgba(2,6,23,0.08)",
                }}
              >
                {/* image */}
                {loading ? (
                  <Skeleton variant="rounded" height={150} />
                ) : headerUrl ? (
                  <Box
                    sx={{
                      borderRadius: "14px",
                      overflow: "hidden",
                      border: "1px solid rgba(2,6,23,0.10)",
                    }}
                  >
                    <Box
                      component="img"
                      src={headerUrl}
                      alt="header"
                      sx={{ width: "100%", height: 150, objectFit: "cover", display: "block" }}
                    />
                    <Box
                      sx={{
                        px: 1,
                        py: 0.8,
                        borderTop: "1px solid rgba(2,6,23,0.08)",
                        bgcolor: "#fff",
                      }}
                    >
                      <Typography sx={{ color: "#2563eb", fontWeight: 750, fontSize: 12 }}>
                        {shortText(headerUrl, 38)}
                      </Typography>
                    </Box>
                  </Box>
                ) : null}

                {/* body */}
                <Box sx={{ mt: headerUrl ? 1.1 : 0 }}>
                  {loading ? (
                    <>
                      <Skeleton height={18} width="85%" />
                      <Skeleton height={18} width="60%" />
                    </>
                  ) : (
                    <Typography sx={{ color: "#0f172a", fontWeight: 750, fontSize: 13.5 }}>
                      {bodyText || "—"}
                    </Typography>
                  )}
                </Box>

                <Typography sx={{ mt: 0.7, color: "#94a3b8", fontWeight: 750, fontSize: 12 }}>
                  Template
                </Typography>

                <Divider sx={{ my: 1 }} />

                {/* buttons */}
                <Stack spacing={0.6}>
                  {loading ? (
                    <>
                      <Skeleton height={34} />
                      <Skeleton height={34} />
                      <Skeleton height={34} />
                    </>
                  ) : (
                    buttons.map((b, idx) => {
                      const type = String(b?.type || "").toUpperCase();
                      const icon =
                        type === "URL" ? (
                          <LinkRoundedIcon sx={{ fontSize: 18 }} />
                        ) : type === "PHONE_NUMBER" ? (
                          <CallRoundedIcon sx={{ fontSize: 18 }} />
                        ) : (
                          <LocalOfferRoundedIcon sx={{ fontSize: 18 }} />
                        );

                      return (
                        <Box
                          key={idx}
                          sx={{
                            borderRadius: "10px",
                            border: "1px solid rgba(2,6,23,0.08)",
                            py: 0.9,
                            px: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 0.8,
                            color: "#0284c7",
                            fontWeight: 900,
                            cursor: "default",
                            userSelect: "none",
                          }}
                        >
                          {icon}
                          <span>{b?.text || "Button"}</span>
                        </Box>
                      );
                    })
                  )}
                </Stack>

                {/* bottom chips */}
                {!loading && tpl ? (
                  <Stack direction="row" spacing={1} sx={{ mt: 1.2, flexWrap: "wrap" }}>
                    <Chip
                      size="small"
                      label={`Language: ${tpl?.language || "—"}`}
                      sx={{ fontWeight: 850, borderRadius: "999px" }}
                    />
                    <Chip
                      size="small"
                      label={`Category: ${tpl?.category || "—"}`}
                      sx={{ fontWeight: 850, borderRadius: "999px" }}
                    />
                    <Chip
                      size="small"
                      label={`Buttons: ${buttons.length}/${buttons.length}`}
                      sx={{ fontWeight: 850, borderRadius: "999px" }}
                    />
                  </Stack>
                ) : null}
              </Box>
            </Box>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}

// ---------------- page ----------------
export default function TemplateView() {
  const nav = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [tpl, setTpl] = useState(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const headerType = useMemo(() => pickHeaderType(tpl), [tpl]);
  const headerUrl = useMemo(() => extractHeaderUrl(tpl), [tpl]);

  // ✅ NEW: buttons memo for Details panel
  const buttons = useMemo(() => extractButtons(tpl), [tpl]);

  const payloadPreview = useMemo(() => {
    if (!tpl) return {};
    // ✅ metaTemplateId / businessId hide
    // ✅ variables hide in UI (but JSON copy should still work if you want)
    return {
      id: tpl.id,
      name: tpl.name,
      category: tpl.category,
      language: tpl.language,
      status: tpl.status,
      bodyText: tpl.bodyText,
      footerText: tpl.footerText,
      components: tpl.components || null,
      createdAt: tpl.createdAt,
      updatedAt: tpl.updatedAt,
    };
  }, [tpl]);

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payloadPreview, null, 2));
    } catch (e) {
      console.error(e);
    }
  };

  const load = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await getTemplateByIdApi(String(id));
      const t = data?.template || data?.data || data;
      setTpl(t || null);
    } catch (e) {
      console.error(e);
      setTpl(null);
    } finally {
      setLoading(false);
    }
  };

  const onEdit = () => {
    if (!id) return;
    nav(`/templates/edit/${id}`);
  };

  const onDeleteConfirm = async () => {
    if (!id) return;
    try {
      setDeleting(true);
      await deleteTemplateApi(String(id));
      setDeleteOpen(false);
      nav("/templates");
    } catch (e) {
      console.error(e);
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <Box
      sx={{
        width: "100%",
        minHeight: "calc(100vh - 64px)",
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          borderRadius: "18px",
          border: "1px solid #E5E7EB",
          bgcolor: "#f8fafc",
          px: { xs: 1.5, md: 2 },
          py: 1.4,
          display: "flex",
          alignItems: { xs: "stretch", md: "center" },
          justifyContent: "space-between",
          gap: 1.2,
          flexWrap: "wrap",
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton
            onClick={() => nav(-1)}
            sx={{ borderRadius: "12px", border: "1px solid #E5E7EB", bgcolor: "white" }}
          >
            <ArrowBackRoundedIcon />
          </IconButton>

          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 22, fontWeight: 950, color: "#0f172a" }}>
              {loading ? "Template" : tpl?.name || "Template"}
            </Typography>
            <Typography sx={{ mt: 0.3, color: "#64748b", fontSize: 13, fontWeight: 650 }}>
              View template details
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          <Tooltip title="Refresh">
            <IconButton
              onClick={load}
              sx={{ borderRadius: "12px", border: "1px solid #E5E7EB", bgcolor: "white" }}
            >
              <RefreshRoundedIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Edit">
            <span>
              <IconButton
                onClick={onEdit}
                disabled={loading || !tpl}
                sx={{ borderRadius: "12px", border: "1px solid #E5E7EB", bgcolor: "white" }}
              >
                <EditRoundedIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Delete">
            <span>
              <IconButton
                onClick={() => setDeleteOpen(true)}
                disabled={loading || !tpl || deleting}
                sx={{
                  borderRadius: "12px",
                  border: "1px solid rgba(239,68,68,0.28)",
                  bgcolor: "rgba(239,68,68,0.06)",
                  color: "#ef4444",
                }}
              >
                <DeleteRoundedIcon />
              </IconButton>
            </span>
          </Tooltip>

          <Button
            variant="contained"
            startIcon={<ContentCopyRoundedIcon />}
            onClick={copyJson}
            disabled={loading || !tpl}
            sx={{ borderRadius: "999px", textTransform: "none", fontWeight: 950, px: 2.2 }}
          >
            Copy JSON
          </Button>
        </Stack>
      </Box>

      {/* ✅ LEFT Preview + RIGHT Details */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "420px 1fr" },
          gap: 1.5,
          alignItems: "start",
        }}
      >
        {/* Left */}
        <PreviewPanel loading={loading} tpl={tpl} />

        {/* Right */}
        <Card
          sx={{
            width: "100%",
            borderRadius: "18px",
            border: "1px solid #E5E7EB",
            boxShadow: "none",
          }}
        >
          <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
            {loading ? (
              <Stack spacing={1.2}>
                <Skeleton height={30} width="40%" />
                <Stack direction="row" spacing={1}>
                  <Skeleton variant="rounded" width={120} height={30} />
                  <Skeleton variant="rounded" width={90} height={30} />
                  <Skeleton variant="rounded" width={110} height={30} />
                </Stack>

                <Divider sx={{ my: 1.2 }} />

                <Skeleton height={18} width="20%" />
                <Skeleton variant="rounded" height={120} />

                <Divider sx={{ my: 1.2 }} />
                <Skeleton height={18} width="30%" />
                <Skeleton height={18} width="70%" />
              </Stack>
            ) : !tpl ? (
              <Box>
                <Typography sx={{ fontWeight: 950, color: "#0f172a" }}>Not found</Typography>
                <Typography sx={{ color: "#64748b", mt: 0.5, fontWeight: 650 }}>
                  Template not available.
                </Typography>
              </Box>
            ) : (
              <>
                {/* chips row */}
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                  <Chip
                    icon={<CategoryRoundedIcon sx={{ fontSize: 18 }} />}
                    label={tpl.category || "—"}
                    sx={{ fontWeight: 950, borderRadius: "999px" }}
                  />
                  <Chip
                    icon={<TranslateRoundedIcon sx={{ fontSize: 18 }} />}
                    label={tpl.language || "—"}
                    sx={{ fontWeight: 950, borderRadius: "999px" }}
                  />
                  <Chip {...statusChipProps(tpl.status)} />
                  <Chip
                    size="small"
                    label={`Buttons: ${buttons.length}`}
                    sx={{ fontWeight: 950, borderRadius: "999px" }}
                  />
                </Stack>

                <Divider sx={{ my: 1.8 }} />

                {/* Body */}
                <Typography sx={{ fontWeight: 950, color: "#0f172a", mb: 0.8, fontSize: 16 }}>
                  Body
                </Typography>
                <Box
                  sx={{
                    border: "1px solid rgba(2,6,23,0.08)",
                    bgcolor: "rgba(2,6,23,0.03)",
                    borderRadius: "16px",
                    p: 2,
                  }}
                >
                  <Typography
                    sx={{
                      color: "#334155",
                      whiteSpace: "pre-wrap",
                      fontSize: 14.5,
                      fontWeight: 650,
                    }}
                  >
                    {tpl.bodyText || "—"}
                  </Typography>
                </Box>

                {tpl.footerText ? (
                  <>
                    <Divider sx={{ my: 1.8 }} />
                    <Typography sx={{ fontWeight: 950, color: "#0f172a", mb: 0.8, fontSize: 16 }}>
                      Footer
                    </Typography>
                    <Box
                      sx={{
                        border: "1px solid rgba(2,6,23,0.08)",
                        bgcolor: "rgba(2,6,23,0.03)",
                        borderRadius: "16px",
                        p: 2,
                      }}
                    >
                      <Typography
                        sx={{
                          color: "#334155",
                          whiteSpace: "pre-wrap",
                          fontSize: 14.5,
                          fontWeight: 650,
                        }}
                      >
                        {tpl.footerText}
                      </Typography>
                    </Box>
                  </>
                ) : null}

                <Divider sx={{ my: 1.8 }} />

                {/* meta info row */}
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={2}
                  sx={{
                    width: "100%",
                    alignItems: { xs: "stretch", md: "center" },
                    justifyContent: "space-between",
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonthRoundedIcon fontSize="small" />
                      <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>Created</Typography>
                    </Stack>
                    <Typography sx={{ color: "#475569", fontWeight: 700, mt: 0.4 }}>
                      {formatDate(tpl.createdAt)}
                    </Typography>
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <ImageRoundedIcon fontSize="small" />
                      <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>Header</Typography>
                    </Stack>
                    <Typography sx={{ color: "#475569", fontWeight: 700, mt: 0.4 }}>
                      {headerType}
                    </Typography>
                  </Box>
                </Stack>

                {headerUrl ? (
                  <>
                    <Divider sx={{ my: 1.8 }} />
                    <Typography sx={{ fontWeight: 950, color: "#0f172a", mb: 0.8, fontSize: 16 }}>
                      Header URL
                    </Typography>

                    <Box
                      sx={{
                        border: "1px solid rgba(2,6,23,0.08)",
                        bgcolor: "rgba(2,6,23,0.03)",
                        borderRadius: "16px",
                        p: 1.4,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Typography sx={{ color: "#334155", fontWeight: 750, wordBreak: "break-all" }}>
                        {headerUrl}
                      </Typography>

                      <Button
                        size="small"
                        variant="contained"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(headerUrl);
                          } catch (e) {
                            console.error(e);
                          }
                        }}
                        sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 900, px: 1.4 }}
                      >
                        Copy
                      </Button>
                    </Box>
                  </>
                ) : null}

                {/* ✅ NEW: Buttons Details Section */}
                {Array.isArray(buttons) && buttons.length > 0 ? (
                  <>
                    <Divider sx={{ my: 1.8 }} />
                    <Typography sx={{ fontWeight: 950, color: "#0f172a", mb: 0.8, fontSize: 16 }}>
                      Buttons
                    </Typography>

                    <Stack spacing={1}>
                      {buttons.map((b,idx) => {
                        const type = String(b?.type || "").toUpperCase();

                        const icon =
                          type === "URL" ? (
                            <LinkRoundedIcon sx={{ fontSize: 18 }} />
                          ) : type === "PHONE_NUMBER" ? (
                            <CallRoundedIcon sx={{ fontSize: 18 }} />
                          ) : (
                            <LocalOfferRoundedIcon sx={{ fontSize: 18 }} />
                          );

                        const title =
                          type === "URL"
                            ? "Visit website"
                            : type === "PHONE_NUMBER"
                            ? "Call phone number"
                            : "Copy offer code";

                        return (
                          <Box
                            key={idx}
                            sx={{
                              border: "1px solid rgba(2,6,23,0.08)",
                              bgcolor: "rgba(2,6,23,0.03)",
                              borderRadius: "16px",
                              p: 1.5,
                            }}
                          >
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.8 }}>
                              <Box
                                sx={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: "12px",
                                  bgcolor: "white",
                                  border: "1px solid rgba(2,6,23,0.10)",
                                  display: "grid",
                                  placeItems: "center",
                                  color: "#0f172a",
                                }}
                              >
                                {icon}
                              </Box>

                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography sx={{ fontWeight: 950, color: "#0f172a" }}>
                                  {b?.text || title}
                                </Typography>
                                <Typography sx={{ color: "#64748b", fontWeight: 750, fontSize: 12 }}>
                                  Type: {type || "—"}
                                </Typography>
                              </Box>

                              <Chip
                                size="small"
                                label={`#${idx + 1}`}
                                sx={{ fontWeight: 900, borderRadius: "999px" }}
                              />
                            </Stack>

                            {/* URL */}
                            {type === "URL" ? (
                              <Box>
                                <Typography sx={{ color: "#334155", fontWeight: 800, fontSize: 13 }}>
                                  URL
                                </Typography>
                                <Typography
                                  sx={{
                                    color: "#475569",
                                    fontWeight: 700,
                                    wordBreak: "break-all",
                                  }}
                                >
                                  {b?.url || "—"}
                                </Typography>
                                {b?.urlType ? (
                                  <Typography sx={{ mt: 0.4, color: "#64748b", fontWeight: 700, fontSize: 12 }}>
                                    urlType: {b.urlType}
                                  </Typography>
                                ) : null}
                              </Box>
                            ) : null}

                            {/* PHONE_NUMBER */}
                            {type === "PHONE_NUMBER" ? (
                              <Box>
                                <Typography sx={{ color: "#334155", fontWeight: 800, fontSize: 13 }}>
                                  Phone
                                </Typography>
                                <Typography sx={{ color: "#475569", fontWeight: 700 }}>
                                  {b?.countryCode ? `+${b.countryCode} ` : ""}
                                  {b?.phoneNumber || "—"}
                                </Typography>
                              </Box>
                            ) : null}

                            {/* COPY_CODE */}
                            {type === "COPY_CODE" ? (
                              <Box>
                                <Typography sx={{ color: "#334155", fontWeight: 800, fontSize: 13 }}>
                                  Offer Code
                                </Typography>
                                <Typography sx={{ color: "#475569", fontWeight: 700 }}>
                                  {b?.code || "—"}
                                </Typography>
                              </Box>
                            ) : null}
                          </Box>
                        );
                      })}
                    </Stack>
                  </>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Delete confirm modal */}
      <Dialog
        open={deleteOpen}
        onClose={() => (!deleting ? setDeleteOpen(false) : null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 950 }}>Delete template?</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: "#475569", fontWeight: 650, mt: 0.5 }}>
            This action cannot be undone. Do you want to delete <b>{tpl?.name || "this template"}</b>?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
            sx={{ borderRadius: "12px", textTransform: "none", fontWeight: 900 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={onDeleteConfirm}
            disabled={deleting}
            sx={{
              borderRadius: "12px",
              textTransform: "none",
              fontWeight: 950,
              bgcolor: "#ef4444",
              "&:hover": { bgcolor: "#dc2626" },
            }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
