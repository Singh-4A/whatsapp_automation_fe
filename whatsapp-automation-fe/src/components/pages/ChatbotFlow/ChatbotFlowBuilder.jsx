// ChatbotFlowBuilder.jsx ✅ FULL FILE (React)
// Paste this whole file (replace existing)

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { fetchCategories } from "../../api/categoryApi";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Stack,
  Tooltip,
  Divider,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  IconButton,
  Snackbar,
  Alert,
  Card,
  CardContent,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SearchIcon from "@mui/icons-material/Search";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ImageIcon from "@mui/icons-material/Image";
import SmartButtonIcon from "@mui/icons-material/SmartButton";
import DescriptionIcon from "@mui/icons-material/Description";

import "./ChatbotFlowBuilder.css";

import {
  getFlowNodes,
  createChatbotNode,
  updateChatbotNode,
  getTemplateById,
  deleteChatbotNode,
} from "../../api/chatbotFlow.api";

import { getApprovedTemplates } from "../../api/whatsapp.api"; // adjust path if different
import { uploadTemplateMediaApi } from "../../api/templates.api";
import { fetchProducts } from "../../api/productApi";

const NODE_TYPES = ["TEXT", "OPTIONS", "LIST", "TEMPLATE", "CATEGORY", "END"];

/* ---------------- helpers ---------------- */
const safeArr = (v) => (Array.isArray(v) ? v : []);

const pick = (obj, ...keys) => {
  for (const k of keys) {
    if (obj && obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return null;
};

const normalizeNode = (n) => {
  const rawOptions = pick(n, "options") || null;
  return {
    ...n,
    id: pick(n, "id"),
    type: pick(n, "type"),
    message: pick(n, "message") || "",
    templateId: pick(n, "templateId", "template_id"),
    nextNodeId: pick(n, "nextNodeId", "next_node_id"),
    previousNodeId: pick(n, "previousNodeId", "previous_node_id"),
    isStart: !!pick(n, "isStart", "is_start"),
    createdAt: pick(n, "createdAt", "created_at"),
    flowId: pick(n, "flowId", "flow_id"),
    keywords: Array.isArray(pick(n, "keywords")) ? pick(n, "keywords") : [],
    options: Array.isArray(rawOptions)
      ? (pick(n, "type") === "LIST"
        ? rawOptions.slice(0, 10)
        : rawOptions.slice(0, 3)
      ).map((o) => ({
        ...o,
        title: o?.title || "",
        nextNodeId: pick(o, "nextNodeId", "next_node_id"),
        buttonType: o?.buttonType || o?.type || null,
      }))
      : null,
  };
};

const typeBadge = (t) => {
  if (t === "TEMPLATE") return { bg: "rgba(2,136,209,0.12)", fg: "#0288d1" };
  if (t === "OPTIONS") return { bg: "rgba(251,140,0,0.12)", fg: "#fb8c00" };
  if (t === "END") return { bg: "rgba(46,125,50,0.12)", fg: "#2e7d32" };
  return { bg: "rgba(0,0,0,0.06)", fg: "rgba(0,0,0,0.72)" };
};

/* ✅ Template helpers */
const pickTemplateBody = (t) => {
  const comps = Array.isArray(t?.components) ? t.components : [];
  const body = t?.bodyText || t?.body || comps.find((c) => c?.type === "BODY")?.text || "";
  return String(body || "").trim();
};

const pickTemplateHeaderType = (t) => {
  const comps = Array.isArray(t?.components) ? t.components : [];
  const header = comps.find((c) => c?.type === "HEADER");
  return header?.format || header?.formatType || t?.headerType || "";
};

const pickTemplateButtonsDetailed = (t) => {
  const comps = Array.isArray(t?.components) ? t.components : [];
  const btnComp = comps.find((c) => String(c?.type || "").toUpperCase() === "BUTTONS");
  const btns = Array.isArray(btnComp?.buttons) ? btnComp.buttons : [];
  return btns
    .map((b) => ({
      text: String(b?.text || "").trim(),
      type: String(b?.type || "").toUpperCase(),
    }))
    .filter((x) => x.text);
};

function parseTemplatePreview(tplLike) {
  if (!tplLike) return null;

  const tpl =
    tplLike?.data?.data?.data ||
    tplLike?.data?.data ||
    tplLike?.data ||
    tplLike;

  const name = String(tpl?.name || tpl?.templateName || "Template").trim();
  const body = pickTemplateBody(tpl) || "";
  const buttons = pickTemplateButtonsDetailed(tpl);

  return { name, body, buttons };
}

/* ---------------- geometry / layout ---------------- */
const NODE_W = 260;
const X_GAP = 220;
const Y_GAP = 150;



const nodeVisualHeight = (node) => {
  if (!node) return 120;
  const optCount = Array.isArray(node.options)
    ? Math.min(node.type === "LIST" ? 10 : 3, node.options.length)
    : 0;
  if (node.type === "END") return 115;
  if (optCount > 0) {
    const base =
      node.type === "TEMPLATE"
        ? 160
        : node.type === "OPTIONS"
          ? 165
          : 150;

    const rowHeight = node.type === "LIST" ? 36 : 44;

    return base + optCount * rowHeight;
  }
  if (node.type === "OPTIONS") return 165;
  if (node.type === "TEMPLATE") return 160;
  return 140;
};

const MIN_ZOOM = 0.4;  // ✅ allow zoom out to 20%
const MAX_ZOOM = 2.2;


const bezierPath = (from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  const sx = dx >= 0 ? 1 : -1;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);

  const r = Math.max(8, Math.min(16, adx * 0.08 + ady * 0.04));
  let midY = from.y + dy / 2;
  if (dy < 80) midY = (from.y + to.y) / 2;

  const y1 = midY;
  const x2 = to.x;

  const r1 = Math.min(r, Math.abs(y1 - from.y), adx);
  const r2 = Math.min(r, Math.abs(to.y - y1), adx);

  if (adx < 6) return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;

  return [
    `M ${from.x} ${from.y}`,
    `L ${from.x} ${y1 - r1}`,
    `Q ${from.x} ${y1} ${from.x + sx * r1} ${y1}`,
    `L ${x2 - sx * r2} ${y1}`,
    `Q ${x2} ${y1} ${x2} ${y1 + r2}`,
    `L ${x2} ${to.y}`,
  ].join(" ");
};

const edgeLabelPos = (pathEl) => {
  const len = pathEl.getTotalLength();
  const mid = pathEl.getPointAtLength(len / 2);
  return { x: mid.x, y: mid.y };
};
/* ✅ Template Picker Dialog */
function TemplatePickerDialog({ open, onClose, businessId, onSelect, selectedTemplateId }) {
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!businessId) {
      setTemplates([]);
      return;
    }
    try {
      setError("");
      setLoading(true);
      const data = await getApprovedTemplates({
        businessId,
        status: "APPROVED",
        page: 1,
        limit: 200,
        q: "",
      });
      setTemplates(safeArr(data?.data || data?.items || data?.results || data));
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load templates");
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setError("");
    load();
  }, [open, load]);

  const filtered = useMemo(() => {
    const s = String(q || "").trim().toLowerCase();
    if (!s) return templates;
    return templates.filter((t) => {
      const name = String(t?.name || "").toLowerCase();
      const body = pickTemplateBody(t).toLowerCase();
      return name.includes(s) || body.includes(s);
    });
  }, [templates, q]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: 5,
          overflow: "hidden",
          bgcolor: "#ffffff",
          boxShadow: "0 30px 90px rgba(0,0,0,0.25)",
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2, md: 2.5 }, background: "#f3f5f7" }}>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              display: "grid",
              placeItems: "center",
              bgcolor: "rgba(2, 136, 209, 0.14)",
              border: "1px solid rgba(2, 136, 209, 0.25)",
            }}
          >
            <DescriptionIcon sx={{ color: "#0288d1" }} />
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 900, color: "#101828" }}>
              Select Approved Template
            </Typography>
            <Typography sx={{ fontSize: 12, color: "rgba(16,24,40,0.55)" }}>
              Search → Click a template card to select
            </Typography>
          </Box>

          <IconButton onClick={onClose} sx={{ bgcolor: "#fff" }}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>

        {!businessId ? (
          <Box sx={{ mb: 1.5 }}>
            <Alert severity="warning">
              businessId missing. Please open builder with: <b>?businessId=YOUR_ID</b>
            </Alert>
          </Box>
        ) : null}

        {error ? (
          <Box sx={{ mb: 1.5 }}>
            <Alert severity="error">{error}</Alert>
          </Box>
        ) : null}

        <Card
          sx={{
            borderRadius: 5,
            border: "1px solid rgba(16,24,40,0.08)",
            boxShadow: "0 14px 45px rgba(16,24,40,0.08)",
            bgcolor: "#fff",
            mb: 2,
          }}
        >
          <CardContent sx={{ p: { xs: 2, md: 2.2 } }}>
            <TextField
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search template name / body..."
              fullWidth
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: "rgba(16,24,40,0.45)" }} />,
              }}
            />
            <Typography sx={{ mt: 1.2, fontSize: 12, color: "rgba(16,24,40,0.55)" }}>
              Showing <b>{filtered.length}</b> templates
            </Typography>
          </CardContent>
        </Card>

        <Card
          sx={{
            borderRadius: 5,
            border: "1px solid rgba(16,24,40,0.08)",
            boxShadow: "0 14px 45px rgba(16,24,40,0.08)",
            bgcolor: "#fff",
          }}
        >
          <CardContent sx={{ p: { xs: 2, md: 2.2 } }}>
            {loading ? (
              <Stack alignItems="center" justifyContent="center" sx={{ py: 6 }}>
                <CircularProgress />
                <Typography sx={{ mt: 1, fontWeight: 800, color: "rgba(16,24,40,0.60)" }}>
                  Loading templates...
                </Typography>
              </Stack>
            ) : filtered.length === 0 ? (
              <Stack alignItems="center" justifyContent="center" sx={{ py: 6 }}>
                <Typography sx={{ fontWeight: 900, color: "#101828" }}>No templates found</Typography>
                <Typography sx={{ fontSize: 12, color: "rgba(16,24,40,0.55)" }}>Try different keyword</Typography>
              </Stack>
            ) : (
              <div className="tpl-grid">
                {filtered.map((t) => {
                  const id = String(t?.id || "");
                  const name = t?.name || `Template #${id}`;
                  const body = pickTemplateBody(t);
                  const headerType = pickTemplateHeaderType(t);
                  const buttons = pickTemplateButtonsDetailed(t);

                  const isSelected = selectedTemplateId && String(selectedTemplateId) === id;

                  return (
                    <div
                      key={id}
                      className={`tpl-card ${isSelected ? "tpl-card--selected" : ""}`}
                      onClick={() => onSelect(t)}
                      role="button"
                      tabIndex={0}
                    >
                      <div className="tpl-top">
                        <div className="tpl-title" title={name}>
                          {name}
                        </div>

                        <div className="tpl-badges">
                          <span className="tpl-pill tpl-pill--approved">
                            <CheckCircleIcon sx={{ fontSize: 14 }} />
                            APPROVED
                          </span>
                          <span className="tpl-pill tpl-pill--lang">
                            {String(t?.language || t?.lang || "en")}
                          </span>
                        </div>
                      </div>

                      <div className="tpl-meta">
                        <span className="tpl-chip">
                          <ImageIcon sx={{ fontSize: 16 }} />
                          Header: {headerType || "—"}
                        </span>

                        <span className="tpl-chip">
                          <SmartButtonIcon sx={{ fontSize: 16 }} />
                          Buttons: {buttons?.length ? Math.min(buttons.length, 3) : "—"}
                        </span>
                      </div>

                      <div className="tpl-body">{body || "—"}</div>

                      {buttons?.length ? (
                        <div className="tpl-btnrow">
                          {buttons.slice(0, 3).map((b, i) => (
                            <div key={i} className="tpl-btnpill" title={`${b.type} ${b.text}`}>
                              {b.text}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button onClick={onClose} sx={{ textTransform: "none", fontWeight: 900, borderRadius: 999 }}>
            Close
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

export default function ChatbotFlowBuilder() {
  const { flowId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const qs = new URLSearchParams(location.search);
  const campaignId = qs.get("campaignId") || "";
  const businessIdFromQS = qs.get("businessId") || "";

  const [loading, setLoading] = useState(true);
  const [nodes, setNodes] = useState([]);
  const [pageError, setPageError] = useState("");
  const [product, setProduct] = useState([]);

  const [categories, setCategories] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("");

  const [snack, setSnack] = useState({ open: false, type: "success", msg: "" });
  const showSnack = (type, msg) => setSnack({ open: true, type, msg });

  // template cache (hover preview)
  const [tplCache, setTplCache] = useState({});
  const tplLoadingRef = useRef({});
  const [imageUrl, setImageUrl] = useState("");   // ✅ ADD THIS
  const [caption, setCaption] = useState("");     // ✅ ADD THIS

  // measured heights (avoid overlap)
  const [measuredHeights, setMeasuredHeights] = useState({});
  const roMapRef = useRef(new Map());

  // modal
  const [openModal, setOpenModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // edit mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [editNodeId, setEditNodeId] = useState("");
  const [optionsArr, setOptionsArr] = useState(Array(3).fill(""));

  const [executionMode, setExecutionMode] = useState(false);

  // attach info
  const [attachParent, setAttachParent] = useState(null);
  const [attachMode, setAttachMode] = useState("NEXT"); // NEXT | OPTION
  const [attachOptionIndex, setAttachOptionIndex] = useState(0);

  // form
  const [nodeType, setNodeType] = useState("TEXT");
  const [message, setMessage] = useState("");
  const [keywordsStr, setKeywordsStr] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt3, setOpt3] = useState("");
  const [attempted, setAttempted] = useState(false);

  // template picker
  const [openTplPicker, setOpenTplPicker] = useState(false);
  const [selectedTplObj, setSelectedTplObj] = useState(null);

  // selection / hover
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [hoveredNodeId, setHoveredNodeId] = useState("");

  // Zoom/Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panRef = useRef(pan);
  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const [isPanning, setIsPanning] = useState(false);

  const byId = useMemo(() => {
    const m = new Map();
    (nodes || []).forEach((n) => m.set(n.id, n));
    return m;
  }, [nodes]);

  const startNode = useMemo(() => {
    if (!nodes?.length) return null;
    return nodes.find((n) => n.isStart) || nodes[0] || null;
  }, [nodes]);

  /* ============================ Template hover preview ============================ */
  const loadTemplatePreview = useCallback(
    async (tplIdRaw) => {
      const tplId = String(tplIdRaw || "").trim();
      if (!tplId) return;
      if (tplCache?.[tplId]) return;
      if (tplLoadingRef.current?.[tplId]) return;

      tplLoadingRef.current[tplId] = true;
      try {
        const res = await getTemplateById(tplId);
        console.log("Fetched template for preview", tplId, res);
        const preview = parseTemplatePreview(res);
        setTplCache((prev) => ({ ...prev, [tplId]: preview || null }));
      } catch (e) {
        setTplCache((prev) => ({ ...prev, [tplId]: null }));
      } finally {
        tplLoadingRef.current[tplId] = false;
      }
    },
    [tplCache]
  );

  /* ============================ Fetch ============================ */
  const fetchNodes = async () => {
    try {
      setPageError("");
      setLoading(true);

      const res = await getFlowNodes(flowId);
      const arr = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.data)
            ? res.data.data
            : Array.isArray(res?.data?.data?.data)
              ? res.data.data.data
              : [];

      // ✅ NO condition: whatever backend returns, render all
      setNodes(arr.map(normalizeNode));
    } catch (e) {
      setPageError(e?.response?.data?.message || e?.message || "Failed to load nodes");
      setNodes([]);
    } finally {
      setLoading(false);
    }
  };


  const businessId = localStorage.getItem("inbox:selectedBusinessId") || "";

  useEffect(() => {
    if (!flowId) return;
    fetchNodes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowId]);

  useEffect(() => {
    loadProduct();
    loadCategories();
  }, []);

  const loadProduct = async () => {
    try {
      const res = await fetchProducts(businessId);
      console.log(res?.data?.data, "hike")
      setProduct(res?.data?.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    if (!nodes?.length) return;
    nodes.forEach((n) => {
      if (n?.type === "TEMPLATE" && n?.templateId) {
        loadTemplatePreview(String(n.templateId));
      }
    });
  }, [nodes, loadTemplatePreview]);


  const loadCategories = async () => {
    try {
      const res = await fetchCategories(businessId);
      setCategories(res?.data?.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  /* ============================ Node lock logic ✅ FIXED ============================ */
  // ✅ DO NOT lock whole OPTIONS/TEMPLATE node if only one option linked
  const computeNodeLocked = useCallback(
    (node) => {
      if (!node) return false;
      if (node.type === "END") return true;

      const hasNext = !!node.nextNodeId;

      const opts = Array.isArray(node.options)
        ? (node?.type === "LIST"
          ? node.options.slice(0, 10)
          : node.options.slice(0, 3))
        : [];

      if (opts.length) {
        const allLinked = opts.every((o) => !!o?.nextNodeId);
        return hasNext || allLinked;
      }

      return hasNext;
    },
    []
  );

  /* ============================ Modal handlers ============================ */
  const resetModal = () => {
    setAttempted(false);
    setIsEditMode(false);
    setEditNodeId("");

    setNodeType("TEXT");
    setMessage("");
    setKeywordsStr("");
    setTemplateId("");
    setSelectedTplObj(null);

    setOpt1("");
    setOpt2("");
    setOpt3("");

    // // 🔥 IMPORTANT FIX
    // setOptionsArr([""]);   // ✅ Always fresh empty option

    setAttachMode("NEXT");
    setImageUrl("");   // ✅ ADD
    setCaption("");
    setAttachOptionIndex(0);
  };
  const closeModal = () => {
    setOpenModal(false);
    setAttachParent(null);
    resetModal();
  };

  // ✅ helper: parent options titles (backend options OR template preview fallback)
  const getParentOptionsBase = useCallback(
    (parent) => {
      if (!parent) return [];
      const existing = Array.isArray(parent.options)
        ? (parent.type === "LIST"
          ? parent.options.slice(0, 10)
          : parent.options.slice(0, 3))
        : null;
      if (existing && existing.length) {
        const limit = parent.type === "LIST" ? 10 : 3;
        return existing.slice(0, limit).map((o) => ({
          title: o.title,
          nextNodeId: o.nextNodeId || null
        }));
      }
      if (parent.type === "TEMPLATE" && parent.templateId) {
        const preview = tplCache[String(parent.templateId)] || null;
        const btns = Array.isArray(preview?.buttons) ? preview.buttons : [];
        return btns.slice(0, 3).map((b) => ({ title: b?.text || "", nextNodeId: null }));
      }
      return [];
    },
    [tplCache]
  );

  const openAddModal = (parentNode, optIndex = null) => {
    if (parentNode?.type === "END") return;

    resetModal();
    setAttachParent(parentNode || null);

    // ✅ TEMPLATE always attach to OPTION (buttons)
    if (parentNode?.type === "TEMPLATE") {
      setAttachMode("OPTION");
      setAttachOptionIndex(typeof optIndex === "number" ? optIndex : 0);
      setOpenModal(true);
      return;
    }
    if (parentNode && typeof optIndex === "number") {
      const opt = parentNode.options?.[optIndex];
      setSelectedCategory(opt?.title || "");
    }

    // OPTIONS: attach to OPTION if options exist else NEXT
    const parentHasOptions = Array.isArray(parentNode?.options) && parentNode.options.length > 0;
    if (parentHasOptions) {
      setAttachMode("OPTION");
      setAttachOptionIndex(typeof optIndex === "number" ? optIndex : 0);
    } else {
      setAttachMode("NEXT");
      setAttachOptionIndex(0);
    }

    setOpenModal(true);
  };

  const openEditModal = (node) => {
    resetModal();
    setAttachParent(null);
    setIsEditMode(true);
    setEditNodeId(node.id);

    setNodeType(node.type || "TEXT");
    setMessage(node.message || "");
    setTemplateId(node.templateId || "");
    setKeywordsStr((node.keywords || []).join(", "));
    setImageUrl(node.imageUrl || "");   // ✅ ADD
    setCaption(node.caption || "");     // ✅ ADD

    const opts = Array.isArray(node.options) ? node.options : [];
    setOpt1(opts?.[0]?.title || "");
    setOpt2(opts?.[1]?.title || "");
    setOpt3(opts?.[2]?.title || "");

    setOpenModal(true);
  };

  const buildOptionsPayload = () => {

    if (nodeType === "PRODUCT") {

      return optionsArr.map((id) => {
        const p = product?.find(x => x.id === id);

        return {
          title: p?.name || "Product",
          productId: id,
          nextNodeId: null
        };

      });

    }

    if (nodeType === "LIST") {

      return optionsArr
        .map((t) => String(t || "").trim())
        .filter(Boolean)
        .slice(0, 10)
        .map((title) => ({
          title,
          nextNodeId: null
        }));

    }
    return optionsArr
      .map((t) => String(t || "").trim())
      .filter(Boolean)
      .slice(0, 3)
      .map((title) => ({
        title,
        nextNodeId: null
      }));

  };

  const isFormValid = useMemo(() => {
    const msgOk = nodeType === "TEMPLATE" ? true : String(message || "").trim().length > 0;
    const tplOk = nodeType === "TEMPLATE" ? String(templateId || "").trim().length > 0 : true;
    const optOk =
      nodeType === "OPTIONS" || nodeType === "LIST" || nodeType === "PRODUCT"
        ? buildOptionsPayload().length > 0
        : true;
    return msgOk && tplOk && optOk;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeType, message, templateId, optionsArr]);

  /* ============================ Create / Update ============================ */
  const submitCreateOrUpdate = async () => {
    try {
      setAttempted(true);
      if (!isFormValid) return;

      setCreating(true);

      const kw = String(keywordsStr || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const isInteractiveNode =
        nodeType === "OPTIONS" || nodeType === "LIST";

      /* =========================
         EDIT MODE
      ========================== */
      if (isEditMode && editNodeId) {
        const payload = {
          type: nodeType,
          message:
            nodeType === "TEMPLATE"
              ? ""
              : String(message || "").trim(),
          keywords: kw,
          templateId:
            nodeType === "TEMPLATE"
              ? String(templateId).trim()
              : null,
          options: isInteractiveNode
            ? buildOptionsPayload()
            : null,

          // ✅ Optional image
          imageUrl:
            isInteractiveNode && imageUrl?.trim()
              ? imageUrl.trim()
              : null,

          caption:
            isInteractiveNode && caption?.trim()
              ? caption.trim()
              : null,
        };

        await updateChatbotNode(editNodeId, payload);

        showSnack("success", "Node updated");
        closeModal();
        await fetchNodes();
        return;
      }

      /* =========================
         CREATE MODE
      ========================== */
      const parent = attachParent || null;

      const parentBaseOpts = parent
        ? getParentOptionsBase(parent)
        : [];

      const parentHasOptionBase =
        parentBaseOpts.length > 0;

      const effectiveAttachMode =
        parent && parentHasOptionBase
          ? "OPTION"
          : attachMode;

      const createPayload = {
        flowId,
        type: nodeType,
        message:
          nodeType === "TEMPLATE"
            ? ""
            : String(message || "").trim(),
        keywords: kw,
        templateId:
          nodeType === "TEMPLATE"
            ? String(templateId).trim()
            : null,
        options: isInteractiveNode
          ? buildOptionsPayload()
          : null,

        // ✅ Optional image (SAFE)
        imageUrl:
          isInteractiveNode && imageUrl?.trim()
            ? imageUrl.trim()
            : null,

        caption:
          isInteractiveNode && caption?.trim()
            ? caption.trim()
            : null,

        linkFromNodeId:
          parent && effectiveAttachMode === "NEXT"
            ? parent.id
            : null,

        previousNodeId: parent ? parent.id : null,
        isStart: false,
      };

      const created = await createChatbotNode(createPayload);

      if (!created?.id)
        throw new Error("Create node failed");

      /* =========================
         LINK OPTION
      ========================== */
      if (parent && effectiveAttachMode === "OPTION") {
        const opts =
          parent?.type === "LIST"
            ? (parent.options || []).slice(0, 10)
            : (parent.options || []).slice(0, 3);

        const idx = Math.max(
          0,
          Math.min(
            attachOptionIndex,
            Math.max(0, opts.length - 1)
          )
        );

        const nextOpts = opts.map((o, i) =>
          i === idx
            ? { ...o, nextNodeId: created.id }
            : o
        );

        await updateChatbotNode(parent.id, {
          options: nextOpts,
        });

        await updateChatbotNode(created.id, {
          previousNodeId: parent.id,
        });
      }

      /* =========================
         LINK NEXT
      ========================== */
      if (parent && effectiveAttachMode === "NEXT") {
        await updateChatbotNode(parent.id, {
          nextNodeId: created.id,
        });

        await updateChatbotNode(created.id, {
          previousNodeId: parent.id,
        });
      }

      showSnack("success", "Node created + linked");

      closeModal();
      await fetchNodes();
    } catch (e) {
      showSnack(
        "error",
        e?.response?.data?.message ||
        e?.message ||
        "Failed"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteNode = async (node) => {
    try {
      if (!node?.id) return;
      if (node?.isStart) return;
      // eslint-disable-next-line no-restricted-globals
      const ok = confirm("Delete this node? This cannot be undone.");
      if (!ok) return;

      await deleteChatbotNode(node.id);
      showSnack("success", "Node deleted");
      await fetchNodes();
    } catch (e) {
      showSnack("error", e?.response?.data?.message || e?.message || "Delete failed");
    }
  };

  /* ============================ Children (DYNAMIC) ============================ */
  const getChildren = useCallback((n) => {
    if (!n) return [];

    const result = [];

    const opts = Array.isArray(n.options)
      ? (n.type === "LIST"
        ? n.options.slice(0, 10)
        : n.options.slice(0, 3))
      : [];

    if (opts.length) {
      opts.forEach((o, i) => {
        result.push({
          id: `${n.id}-opt-${i}`,   // virtual id
          realNodeId: o?.nextNodeId || null,
          label: o?.title || "",
          kind: "option",
          parentId: n.id
        });
      });

      return result;
    }

    if (n.nextNodeId) {
      return [{
        id: n.nextNodeId,
        label: "",
        kind: "next"
      }];
    }

    return [];
  }, []);
  /* ============================ Layout (tree) ============================ */
  const layout = useMemo(() => {
    if (!startNode)
      return {
        pos: new Map(),
        edges: [],
        bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
      };

    const pos = new Map();
    const edges = [];
    const visited = new Set();

    const dfs = (id, depth, laneStart) => {

      // ✅ OPTION VIRTUAL NODE HANDLE
      if (id.includes("-opt-")) {

        const parts = id.split("-opt-");
        const parentId = parts[0];
        const optIndex = Number(parts[1]);

        const parent = byId.get(parentId);
        if (!parent) return { lanes: 1, laneCenter: laneStart };

        const opt = parent.options?.[optIndex];
        const realId = opt?.nextNodeId;

        pos.set(id, { lane: laneStart, depth });

        // if option linked → continue DFS to real node
        if (realId) {
          edges.push({
            fromId: id,
            toId: realId,
            label: "",
            kind: "next"
          });

          const childRes = dfs(realId, depth + 1, laneStart);
          return { lanes: childRes.lanes, laneCenter: laneStart };
        }

        return { lanes: 1, laneCenter: laneStart };
      }

      // ✅ NORMAL NODE
      const n = byId.get(id);
      if (!n) return { lanes: 1, laneCenter: laneStart };
      if (visited.has(id)) return { lanes: 1, laneCenter: laneStart };
      visited.add(id);

      const kids = getChildren(n);

      if (!kids.length) {
        pos.set(id, { lane: laneStart, depth });
        return { lanes: 1, laneCenter: laneStart };
      }

      let cursor = laneStart;
      let totalLanes = 0;

      for (const k of kids) {

        edges.push({
          fromId: id,
          toId: k.id,
          label: k.label || "",
          kind: k.kind,
        });

        const childRes = dfs(k.id, depth + 1, cursor);
        cursor += childRes.lanes;
        totalLanes += childRes.lanes;
      }

      const centerLane = laneStart + (totalLanes - 1) / 2;
      pos.set(id, { lane: centerLane, depth });

      return { lanes: Math.max(1, totalLanes), laneCenter: laneStart };
    };

    dfs(startNode.id, 0, 0);

    const getH = (id) => {
      const n = byId.get(id);
      const measured = measuredHeights?.[id];
      const h = typeof measured === "number" && measured > 0 ? measured : nodeVisualHeight(n);
      return Math.max(110, Math.round(h));
    };

    const depthMax = new Map();
    let maxDepth = 0;
    for (const [id, p] of pos.entries()) {
      maxDepth = Math.max(maxDepth, p.depth);
      const h = getH(id);
      const prev = depthMax.get(p.depth) || 0;
      depthMax.set(p.depth, Math.max(prev, h));
    }

    const yOfDepth = [];
    let acc = 0;
    const BASE_GAP = 120;   // minimum vertical spacing

    for (let d = 0; d <= maxDepth; d++) {
      const depthHeight = depthMax.get(d) || 140;

      yOfDepth[d] = acc;

      // 🔥 dynamic spacing based on card height
      const dynamicGap = Math.max(BASE_GAP, depthHeight * 0.5);

      acc += depthHeight + dynamicGap;
    }
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    const pxPos = new Map();
    for (const [id, p] of pos.entries()) {

      const isOptionNode = id.includes("-opt-");

      const NODE_WIDTH = 260;
      const OPTION_WIDTH = 160;
      const H_GAP = 200;

      const w = isOptionNode ? OPTION_WIDTH : NODE_WIDTH;
      const h = isOptionNode ? 44 : getH(id);

      // 🔥 lane width always based on full node width
      const LANE_WIDTH = NODE_WIDTH + H_GAP;

      // 🔥 center node inside lane
      const x = p.lane * LANE_WIDTH + (LANE_WIDTH - w) / 2;

      const y = yOfDepth[p.depth];

      pxPos.set(id, { x, y, w, h, depth: p.depth });

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w);
      maxY = Math.max(maxY, y + h);
    }

    const pad = 220;
    const shiftX = pad - minX;
    const shiftY = pad - minY;

    const finalPos = new Map();
    for (const [id, p] of pxPos.entries()) {
      finalPos.set(id, { ...p, x: p.x + shiftX, y: p.y + shiftY });
    }

    return {
      pos: finalPos,
      edges,
      bounds: {
        minX: minX + shiftX,
        minY: minY + shiftY,
        maxX: maxX + shiftX,
        maxY: maxY + shiftY,
      },
    };
  }, [startNode, byId, getChildren, measuredHeights]);


  const STAGE_W = Math.max(6000, layout?.bounds?.maxX + 400 || 6000);
  const STAGE_H = Math.max(4000, layout?.bounds?.maxY + 400 || 4000);

  /* ============================ Auto fit-to-graph ============================ */
  const fitToGraph = useCallback(() => {
    const canvas = document.querySelector(".flow-canvas");
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const b = layout?.bounds;
    if (!b) return;

    const bw = Math.max(1, b.maxX - b.minX);
    const bh = Math.max(1, b.maxY - b.minY);

    const pad = 120;
    const zx = (rect.width - pad) / bw;
    const zy = (rect.height - pad) / bh;

    const nextZoom = clamp(Number(Math.min(zx, zy).toFixed(2)), MIN_ZOOM, MAX_ZOOM);


    const boundsCx = (b.minX + b.maxX) / 2;
    const boundsCy = (b.minY + b.maxY) / 2;

    const targetCx = rect.width / 2;
    const targetCy = rect.height / 2;

    setZoom(nextZoom);
    setPan({
      x: Math.round(targetCx - boundsCx * nextZoom),
      y: Math.round(targetCy - boundsCy * nextZoom),
    });
  }, [layout?.bounds]);

  const didCenterRef = useRef(false);
  useEffect(() => {
    if (!startNode) return;
    if (didCenterRef.current) return;
    didCenterRef.current = true;
    setTimeout(() => fitToGraph(), 60);
  }, [startNode, fitToGraph]);

  /* ============================ Zoom/Pan handlers ============================ */
  const zoomIn = () => setZoom((z) => clamp(Number((z + 0.1).toFixed(2)), MIN_ZOOM, MAX_ZOOM));
  const zoomOut = () => setZoom((z) => clamp(Number((z - 0.1).toFixed(2)), MIN_ZOOM, MAX_ZOOM));

  const resetView = () => setTimeout(() => fitToGraph(), 40);

  const dragState = useRef({ dragging: false, startX: 0, startY: 0, panX: 0, panY: 0 });

  const onCanvasWheel = useCallback(
    (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY;
      const step = delta > 0 ? -0.08 : 0.08;
      setZoom((z) => clamp(Number((z + step).toFixed(2)), MIN_ZOOM, MAX_ZOOM));

    },
    [clamp]
  );

  const onCanvasMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    const target = e.target;
    if (target.closest("button") || target.closest(".node-card") || target.closest(".MuiDialog-root")) return;

    dragState.current.dragging = true;
    dragState.current.startX = e.clientX;
    dragState.current.startY = e.clientY;
    dragState.current.panX = panRef.current.x;
    dragState.current.panY = panRef.current.y;
    setIsPanning(true);
  }, []);

  const onCanvasMouseMove = useCallback((e) => {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan({ x: dragState.current.panX + dx, y: dragState.current.panY + dy });
  }, []);

  const stopPan = useCallback(() => {
    dragState.current.dragging = false;
    setIsPanning(false);
  }, []);

  const EdgePath = ({ d, zoom, showLabel, label, className }) => {
    const pathRef = React.useRef(null);
    const [lp, setLp] = React.useState(null);

    React.useEffect(() => {
      if (pathRef.current) {
        const len = pathRef.current.getTotalLength();
        const mid = pathRef.current.getPointAtLength(len / 2);
        setLp({ x: mid.x, y: mid.y });
      }
    }, [d, zoom]);

    return (
      <>
        <path
          ref={pathRef}
          d={d}
          className={className}
          style={{ strokeWidth: 2.4 / zoom }}
        />

        {showLabel && lp && (
          <g
            className="wire-label"
            transform={`translate(${lp.x}, ${lp.y - 10})`}
          >
            <rect x={-70} y={-12} width="140" height="22" rx="11" />
            <text x="0" y="4" textAnchor="middle">
              {label}
            </text>
          </g>
        )}
      </>
    );
  };

  /* ============================ Edges (from + button) ============================ */
  const renderEdges = () => {
    return layout.edges.map((e) => {
      const a = layout.pos.get(e.fromId);
      const b = layout.pos.get(e.toId);
      if (!a || !b) return null;

      const OUTSET = Math.max(6, a.h * 0.05) / zoom;

      let from;
      let to;
      const isFromOption = e.fromId.includes("-opt-");
      const isToOption = e.toId.includes("-opt-");

      // FROM → always bottom center
      from = {
        x: a.x + a.w / 2,
        y: isFromOption ? a.y + a.h : a.y + a.h
      };

      // TO → always top center
      to = {
        x: b.x + b.w / 2,
        y: isToOption ? b.y : b.y
      };
      if (e.kind === "option" && typeof e.optIndex === "number") {
        const cardEl = document.querySelector(`.node-card[data-nodeid="${e.fromId}"]`);
        const rowEl = cardEl?.querySelector(`.node-optrow[data-optindex="${e.optIndex}"]`);
        const plusEl = rowEl?.querySelector(`.opt-plus`);

        if (cardEl && plusEl) {
          const cardRect = cardEl.getBoundingClientRect();
          const plusRect = plusEl.getBoundingClientRect();

          const localX = (plusRect.left - cardRect.left + plusRect.width / 2) / zoom;
          const localY = (plusRect.top - cardRect.top + plusRect.height / 2) / zoom;

          from = { x: a.x + localX, y: a.y + localY };
        }
      }

      const d = bezierPath(from, to);
      const active =
        selectedNodeId &&
        (e.fromId === selectedNodeId ||
          e.toId === selectedNodeId ||
          layout.edges.some(
            edge =>
              edge.fromId === selectedNodeId &&
              edge.toId === e.fromId
          ));

      const showLabel = !!e.label && active;

      return (
        <g key={`${e.fromId}->${e.toId}:${e.label}:${e.optIndex ?? "n"}`}>
          <EdgePath
            d={d}
            zoom={zoom}
            showLabel={showLabel}
            label={e.label}
            className={[
              "wire-path",
              "wire-dashed",
              executionMode
                ? "wire-active wire-animate"
                : active
                  ? "wire-active wire-animate"
                  : ""
            ].join(" ")}
          />
        </g>
      );
    });
  };

  /* ============================ NodeCard (PLUS FIXED) ============================ */
  const NodeCard = ({ node }) => {
    const c = typeBadge(node?.type);

    const isTpl = node?.type === "TEMPLATE" && node?.templateId;
    const tplKey = String(node?.templateId || "");
    const preview = isTpl ? tplCache[tplKey] : null;

    const isStart = !!node?.isStart;
    const nodeLocked = computeNodeLocked(node) && !isStart;

    const isTextNode = node?.type === "TEXT";
    const isOptionsNode = node?.type === "OPTIONS";
    const isListNode = node?.type === "LIST";
    const isTemplateNode = node?.type === "TEMPLATE";

    const title =
      node?.type === "PRODUCT"
        ? "Product Catalog"
        : isTemplateNode
          ? preview?.name || "Template"
          : node?.type === "END"
            ? node?.message || "End"
            : node?.message || "—";

    const body = isTemplateNode ? preview?.body || "—" : "";

    // ✅ base options for OPTIONS / TEMPLATE (backend OR template preview fallback)
    const baseOpts = getParentOptionsBase(node); // returns [] if none
    const hasOptionRows =
      (isOptionsNode || isListNode || isTemplateNode || node?.type === "CATEGORY") &&
      baseOpts.length > 0;

    // SHOW PLUS:
    // - TEXT: none
    // - OPTIONS/TEMPLATE: per-option plus if options exist
    // - OPTIONS only: bottom plus when no options (next)
    const showPerOptionPlus =
      !isTextNode &&
      (isOptionsNode || isTemplateNode || isListNode || node?.type === "CATEGORY") &&
      hasOptionRows;

    const showBottomPlus = !isTextNode && isOptionsNode && !hasOptionRows;

    // bottom plus disabled only if next already set
    const bottomPlusDisabled = !!node?.nextNodeId || node?.type === "END";

    // per option disabled only if that option already linked
    const perOptionDisabled = (opt) => {
      if (!!opt?.nextNodeId) return true;
      if (!String(opt?.title || "").trim()) return true;
      return false;
    };

    const attachMeasureRef = useCallback(
      (el) => {
        const nodeId = node?.id;
        if (!nodeId) return;

        const old = roMapRef.current.get(nodeId);
        if (old) {
          try {
            old.disconnect();
          } catch { }
          roMapRef.current.delete(nodeId);
        }

        if (!el) return;

        const ro = new ResizeObserver(() => {
          const h = Math.round(el.getBoundingClientRect().height || 0);
          if (!h) return;

          setMeasuredHeights((prev) => {
            const prevH = prev?.[nodeId];
            if (prevH === h) return prev;
            if (typeof prevH === "number" && Math.abs(prevH - h) <= 1) return prev;
            return { ...prev, [nodeId]: h };
          });
        });

        ro.observe(el);
        roMapRef.current.set(nodeId, ro);
      },
      [node?.id]
    );

    const content = (
      <div
        ref={attachMeasureRef}
        data-nodeid={node.id}
        className={[
          "node-card",
          isStart ? "node-card--start" : "",
          selectedNodeId === node.id ? "node-card--selected" : "",
          nodeLocked ? "node-card--locked" : "",
        ].join(" ")}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedNodeId(node.id);
        }}
        onMouseEnter={() => {
          setHoveredNodeId(node.id);
          if (isTpl) loadTemplatePreview(tplKey);
        }}
        onMouseLeave={() => setHoveredNodeId("")}
      >
        <div className="node-top">
          <div className="node-chips">
            <span className="chip" style={{ background: c.bg, color: c.fg }}>
              {isStart ? "START" : node?.type}
            </span>
            {nodeLocked ? <span className="chip chip--locked">LOCKED</span> : null}
          </div>

          <div className="node-actions">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                openEditModal(node);
              }}
              title="Edit"
            >
              <EditIcon fontSize="small" />
            </IconButton>

            {!isStart ? (
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteNode(node);
                }}
                title="Delete"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            ) : null}
          </div>
        </div>

        <Tooltip title={title} arrow>
          <div className="node-title">{title}</div>
        </Tooltip>

        {isTemplateNode ? (
          <>
            <div className="node-body line-clamp-3">{body || "—"}</div>

            {Array.isArray(preview?.buttons) && preview.buttons.length ? (
              <div className="node-tpl-btnrow">
                {preview.buttons.slice(0, 3).map((b, i) => (
                  <div key={i} className="node-tpl-btnpill" title={`${b?.type || ""} ${b?.text || ""}`}>
                    {b?.text || `Button ${i + 1}`}
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : null}

        {/* ✅ OPTIONS + TEMPLATE: per-option list with per-option + (ONLY disable if that option linked) */}
        {/* {showPerOptionPlus ? (
          <div className="node-optlist">
            {baseOpts.map((o, i) => {
              const disabled = perOptionDisabled(o);
              return (
                <div key={i} className="node-optrow" data-optindex={i}>
                  <div className="node-opt-pill" title={o?.title || ""}>
                    {o?.title || `Option ${i + 1}`}
                  </div>

                  <button
                    className={`opt-plus ${disabled ? "opt-plus--disabled" : ""}`}
                    disabled={disabled}
                    title={disabled ? "Already linked" : "Add child for this option"}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (disabled) return;
                      openAddModal(node, i); // ✅ works for TEMPLATE too
                    }}
                  >
                    <AddIcon fontSize="inherit" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null} */}

        {/* ✅ OPTIONS only: bottom + (NEXT) when no options exist */}
        {showBottomPlus ? (
          <div className="node-plus">
            <button
              className={`plus-btn ${bottomPlusDisabled ? "plus-btn--disabled" : ""}`}
              disabled={bottomPlusDisabled}
              onClick={(e) => {
                e.stopPropagation();
                if (bottomPlusDisabled) return;
                openAddModal(node);
              }}
              title={bottomPlusDisabled ? "Already linked" : "Add next child"}
            >
              <AddIcon fontSize="small" />
            </button>
          </div>
        ) : null}

        {/* ✅ TEXT: no plus */}
      </div>
    );

    if (isTpl) {
      return (
        <Tooltip
          arrow
          placement="right"
          componentsProps={{
            tooltip: {
              sx: {
                bgcolor: "#fff",
                color: "#111",
                border: "1px solid rgba(0,0,0,0.12)",
                boxShadow: "0 18px 60px rgba(0,0,0,0.18)",
                borderRadius: 3,
                p: 0,
              },
            },
          }}
          title={
            preview ? (
              <Box sx={{ p: 1.2, maxWidth: 420 }}>
                <Typography sx={{ fontWeight: 1000, mb: 0.6 }}>✅ Approved: {preview.name}</Typography>
                <Divider sx={{ mb: 0.8 }} />
                <Typography sx={{ fontSize: 12, whiteSpace: "pre-wrap", mb: 1 }}>
                  {preview.body || "—"}
                </Typography>

                {Array.isArray(preview.buttons) && preview.buttons.length ? (
                  <Stack direction="row" flexWrap="wrap" gap={1}>
                    {preview.buttons.slice(0, 3).map((b, i) => (
                      <Box
                        key={i}
                        sx={{
                          px: 1.2,
                          py: 0.6,
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 900,
                          bgcolor: "rgba(2,136,209,0.10)",
                          border: "1px solid rgba(2,136,209,0.18)",
                          color: "#0288d1",
                        }}
                      >
                        {b.text}
                      </Box>
                    ))}
                  </Stack>
                ) : null}
              </Box>
            ) : (
              <Box sx={{ p: 1.2, maxWidth: 360 }}>
                <Typography sx={{ fontWeight: 900, mb: 0.5 }}>Template</Typography>
                <Typography sx={{ fontSize: 12, opacity: 0.8 }}>Preview not available</Typography>
              </Box>
            )
          }
        >
          <Box>{content}</Box>
        </Tooltip>
      );
    }

    return <Box>{content}</Box>;
  };

  /* ============================ Modal validations ============================ */
  const showMsgError = attempted && nodeType !== "TEMPLATE" && !String(message || "").trim();
  const showTplError = attempted && nodeType === "TEMPLATE" && !String(templateId || "").trim();
  const showOptError = attempted && nodeType === "OPTIONS" && buildOptionsPayload().length === 0;

  /* ============================ Template select handler ============================ */
  const handlePickTemplate = (tpl) => {
    setSelectedTplObj(tpl || null);
    const id = String(tpl?.id || "");
    setTemplateId(id);
    setOpenTplPicker(false);

    const preview = parseTemplatePreview(tpl);
    setTplCache((prev) => ({ ...prev, [id]: preview || null }));
  };

  return (
    <Box sx={{ p: { xs: 1.5, md: 2.5 }, minHeight: "100vh" }}>
      <div className="builder-header">
        <div className="builder-header__left">
          <button className="builder-btn" onClick={() => navigate(-1)}>
            ← Back
          </button>

          <div>
            <div className="builder-title">
              Workflow Manager
            </div>
          </div>
        </div>
        <div style={{
          display: 'flex',
          gap: "10px",
          alignItems: 'center'
        }}>
          <button
            className={`preview-toggle ${executionMode ? "preview-on" : ""}`}
            onClick={() => setExecutionMode(p => !p)}
          >
            {executionMode ? "⏹ Stop Preview" : "▶ Preview Flow"}
          </button>

          <button className="builder-btn" onClick={fetchNodes} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>


      </div>

      {pageError ? <div className="builder-error">{pageError}</div> : null}

      <div
        className={`flow-canvas ${isPanning ? "is-panning" : ""}`}
        onClick={() => setSelectedNodeId("")}
        onWheel={onCanvasWheel}
        onMouseDown={onCanvasMouseDown}
        onMouseMove={onCanvasMouseMove}
        onMouseUp={stopPan}
        onMouseLeave={stopPan}
      >
        <div className="flow-grid" />

        <div className="flow-zoom">
          <button className="zoom-btn" onClick={zoomIn} title="Zoom In">
            <ZoomInIcon fontSize="small" />
          </button>
          <button className="zoom-btn" onClick={zoomOut} title="Zoom Out">
            <ZoomOutIcon fontSize="small" />
          </button>
          <button className="zoom-btn" onClick={resetView} title="Fit">
            <CenterFocusStrongIcon fontSize="small" />
          </button>
          <div className="zoom-readout">{Math.round(zoom * 100)}%</div>
        </div>

        {loading ? (
          <div className="flow-loading">
            <CircularProgress size={22} />
            <div>Loading nodes...</div>
          </div>
        ) : !startNode ? (
          <div className="flow-empty">
            <div className="flow-empty__title">No nodes found</div>
            <div className="flow-empty__sub">Click below to create START node</div>
            <button className="plus-btn" onClick={() => openAddModal(null)}>
              <AddIcon />
            </button>
          </div>
        ) : (
          <div className="flow-viewport" style={{ width: STAGE_W, height: STAGE_H }}>
            <div className="flow-transform" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
              <svg className="wires" shapeRendering="geometricPrecision" width={STAGE_W} height={STAGE_H}>
                {renderEdges()}
              </svg>

              <div className="nodes-layer" style={{ width: STAGE_W, height: STAGE_H }}>
                {Array.from(layout.pos.entries()).map(([id, p]) => {

                  // ✅ 1️⃣ OPTION BUBBLE RENDER
                  if (id.includes("-opt-")) {

                    const parts = id.split("-opt-");
                    const parentId = parts[0];
                    const optIndex = Number(parts[1]);

                    const parentNode = byId.get(parentId);

                    if (!parentNode || !Array.isArray(parentNode.options)) return null;

                    const opt = parentNode.options[optIndex];

                    return (
                      <div
                        key={id}
                        className="node-wrap"
                        style={{ left: p.x, top: p.y }}
                      >
                        <div className="option-bubble-wrap">
                          <Tooltip title={opt?.title || `Option ${optIndex + 1}`} arrow placement="top">
                            <div className="option-bubble-label">
                              {opt?.title || `Option ${optIndex + 1}`}
                            </div>
                          </Tooltip>

                          {!opt?.nextNodeId && (
                            <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
                              <button
                                style={{
                                  transform: `scale(${1 / zoom})`
                                }}
                                className="option-add-btn"
                                data-plusid={id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openAddModal(parentNode, optIndex);
                                }}
                              >
                                +
                              </button>

                              <div className="option-hover-label">
                                Add node
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // ✅ 2️⃣ NORMAL NODE RENDER
                  const n = byId.get(id);
                  if (!n) return null;

                  return (
                    <div key={id} className="node-wrap" style={{ left: p.x, top: p.y }}>
                      <NodeCard node={n} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* modal */}
      <Dialog open={openModal} onClose={closeModal} fullWidth maxWidth="sm">
        <DialogTitle
          sx={{
            fontWeight: 900,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>{isEditMode ? "Edit Node" : "Create Node"}</span>
          <IconButton onClick={closeModal}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            {!isEditMode ? (
              attachParent ? (
                <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: "rgba(0,0,0,0.04)" }}>
                  <Typography sx={{ fontWeight: 900, fontSize: 13 }}>Parent: {attachParent?.type}</Typography>

                  {getParentOptionsBase(attachParent).length ? (
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                      <FormControl fullWidth>
                        <InputLabel id="attach-mode">Attach</InputLabel>
                        <Select
                          labelId="attach-mode"
                          value={"OPTION"}
                          label="Attach"
                          onChange={() => { }}
                          disabled
                        >
                          <MenuItem value="OPTION">To an Option</MenuItem>
                        </Select>
                      </FormControl>

                      <FormControl fullWidth>
                        <InputLabel id="attach-opt">Option</InputLabel>
                        <Select
                          labelId="attach-opt"
                          value={attachOptionIndex}
                          label="Option"
                          // onChange={(e) => setAttachOptionIndex(Number(e.target.value))}
                          onChange={(e) => {

                            const index = Number(e.target.value);
                            setAttachOptionIndex(index);

                            const opt = getParentOptionsBase(attachParent)[index];
                            setSelectedCategory(opt?.categoryId || "");
                          }}
                        >
                          {getParentOptionsBase(attachParent)
                            .map((o, i) => (
                              <MenuItem key={i} value={i}>
                                {o?.title || `Option ${i + 1}`}
                              </MenuItem>
                            ))}
                        </Select>
                      </FormControl>
                    </Stack>
                  ) : (
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                      <FormControl fullWidth>
                        <InputLabel id="attach-mode">Attach</InputLabel>
                        <Select
                          labelId="attach-mode"
                          value={attachMode}
                          label="Attach"
                          onChange={(e) => setAttachMode(e.target.value)}
                        >
                          <MenuItem value="NEXT">As nextNodeId</MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                  )}
                </Box>
              ) : (
                <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: "rgba(0,0,0,0.04)" }}>
                  <Typography sx={{ fontWeight: 900, fontSize: 13 }}>Creating START node</Typography>
                </Box>
              )
            ) : null}

            <FormControl fullWidth>
              <InputLabel id="node-type">Node Type</InputLabel>
              <Select labelId="node-type" value={nodeType} label="Node Type" onChange={(e) => setNodeType(e.target.value)}>
                {NODE_TYPES.map((t) => (
                  <MenuItem value={t} key={t}>
                    {t}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* TEMPLATE */}
            {nodeType === "TEMPLATE" ? (
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 2,
                  border: showTplError ? "2px solid rgba(211,47,47,0.45)" : "1px solid rgba(0,0,0,0.08)",
                  bgcolor: "#fff",
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1, color: "#101828" }}>Template (Approved)</Typography>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} alignItems="stretch">
                  <TextField
                    value={templateId}
                    label="Selected Template ID"
                    placeholder="Select from list"
                    fullWidth
                    disabled
                    error={showTplError}
                    helperText={showTplError ? "Template is required" : " "}
                  />

                  <Button
                    variant="contained"
                    onClick={() => setOpenTplPicker(true)}
                    disabled={!businessIdFromQS}
                    sx={{
                      minWidth: { xs: "100%", sm: 200 },
                      height: 56,
                      borderRadius: 999,
                      fontWeight: 900,
                      textTransform: "none",
                      bgcolor: "#0288d1",
                      "&:hover": { bgcolor: "#0277bd" },
                      "&.Mui-disabled": { bgcolor: "rgba(16,24,40,0.10)", color: "rgba(16,24,40,0.35)" },
                    }}
                  >
                    Select Template
                  </Button>
                </Stack>

                {selectedTplObj ? (
                  <Box
                    sx={{
                      mt: 1.2,
                      p: 1.2,
                      borderRadius: 2,
                      bgcolor: "rgba(2,136,209,0.06)",
                      border: "1px solid rgba(2,136,209,0.14)",
                    }}
                  >
                    <Typography sx={{ fontWeight: 1000, fontSize: 13, mb: 0.5 }}>
                      {selectedTplObj?.name || "Template"}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "rgba(16,24,40,0.70)", whiteSpace: "pre-wrap" }}>
                      {pickTemplateBody(selectedTplObj).slice(0, 200) || "—"}
                      {pickTemplateBody(selectedTplObj).length > 200 ? "..." : ""}
                    </Typography>
                  </Box>
                ) : null}

                {!businessIdFromQS ? (
                  <Typography sx={{ mt: 1, fontSize: 12, color: "rgba(16,24,40,0.55)" }}>
                    ⚠️ businessId query string missing. Example: <b>?businessId=xxxx</b>
                  </Typography>
                ) : null}
              </Box>
            ) : (
              <TextField
                required
                label="Message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={nodeType === "END" ? "Thank you!" : "Type message..."}
                fullWidth
                multiline
                minRows={2}
                error={showMsgError}
                helperText={" "}
              />
            )}

            {(nodeType === "OPTIONS" || nodeType === "LIST") && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: "1px solid rgba(0,0,0,0.08)",
                  background: "#ffffff",
                  mt: 1
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1 }}>
                  Optional Image
                </Typography>

                {/* File Upload */}
                <Button
                  variant="outlined"
                  component="label"
                  sx={{ mb: 1.5 }}
                >
                  Upload Image
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      try {
                        const url = await uploadTemplateMediaApi({
                          file,
                          mediaType: "image"
                        });

                        setImageUrl(url);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                  />
                </Button>

                {/* Preview */}
                {imageUrl && (
                  <Box sx={{ mb: 1 }}>
                    <img
                      src={imageUrl}
                      alt="preview"
                      style={{
                        width: "100%",
                        borderRadius: 8,
                        maxHeight: 180,
                        objectFit: "cover"
                      }}
                    />
                  </Box>
                )}

                <TextField
                  fullWidth
                  label="Caption"
                  multiline
                  minRows={2}
                  value={caption || ""}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </Box>
            )}
            <TextField
              label="Keywords (comma separated)"
              value={keywordsStr}
              onChange={(e) => setKeywordsStr(e.target.value)}
              placeholder="hi, hello, menu"
              fullWidth
            />

            {nodeType === "OPTIONS" || nodeType === "LIST" ? (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: "1px solid rgba(0,0,0,0.08)",
                  background: "#fafafa",
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1 }}>
                  {nodeType === "LIST" ? "List Items (max 10)" : "Buttons (max 3)"}
                </Typography>

                <Stack spacing={1.2}>
                  {optionsArr.map((opt, i) => (
                    <Stack direction="row" spacing={1} key={i}>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder={
                          nodeType === "LIST"
                            ? `List Item ${i + 1} (max 24 chars)`
                            : `Button ${i + 1} (max 20 chars)`
                        }
                        value={opt}
                        onChange={(e) => {
                          const copy = [...optionsArr];
                          const value = e.target.value;

                          const maxLen = nodeType === "LIST" ? 24 : 20;
                          copy[i] = value.slice(0, maxLen);

                          setOptionsArr(copy);
                        }}
                      />

                      <IconButton
                        onClick={() => {
                          const copy = optionsArr.filter((_, idx) => idx !== i);
                          setOptionsArr(copy.length ? copy : [""]);
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>

                <Button
                  sx={{ mt: 1.5 }}
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    if (nodeType === "LIST" && optionsArr.length >= 10) return;
                    if (nodeType === "OPTIONS" && optionsArr.length >= 3) return;

                    setOptionsArr([...optionsArr, ""]);
                  }}
                >
                  + Add {nodeType === "LIST" ? "Item" : "Button"}
                </Button>
              </Box>
            ) : null}
            {nodeType === "CATEGORY" && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: "1px solid rgba(0,0,0,0.08)",
                  background: "#ffffff"
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1 }}>
                  Select Category
                </Typography>

                <Stack spacing={1}>

                  {categories.map((cat) => {

                    const checked = optionsArr.some(o => o === cat.id);

                    return (
                      <Box
                        key={cat.id}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          border: "1px solid #eee",
                          borderRadius: 2,
                          p: 1.5,
                          cursor: "pointer"
                        }}
                        onClick={() => {

                          let updated;

                          if (checked) {
                            updated = optionsArr.filter(o => o !== cat.id);
                          } else {
                            updated = [...optionsArr, cat.id];
                          }

                          setOptionsArr(updated);

                        }}
                      >

                        <Typography fontWeight={700}>
                          {cat.name}
                        </Typography>

                        <CheckCircleIcon
                          color={checked ? "success" : "disabled"}
                        />

                      </Box>
                    );
                  })}

                </Stack>
              </Box>
            )}


            {nodeType === "PRODUCT" && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  border: "1px solid rgba(0,0,0,0.08)",
                  background: "#ffffff"
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1 }}>
                  Select Product
                </Typography>

                <Stack spacing={1}>

                  {!selectedCategory ? (

                    <Typography
                      color="text.secondary"
                      sx={{ textAlign: "center", py: 3 }}
                    >
                      Please select category first
                    </Typography>

                  ) : (

                    product
                      .filter(p => {
                        if (!selectedCategory) return true;
                        return p?.categoryId === selectedCategory;
                      })
                      .map((p) => {

                        const checked = optionsArr.some(o => o === p.id);

                        return (
                          <Box
                            key={p.id}
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              border: "1px solid #eee",
                              borderRadius: 2,
                              p: 1.5,
                              cursor: "pointer"
                            }}
                            onClick={() => {

                              let updated;

                              if (checked) {
                                updated = optionsArr.filter(o => o !== p.id);
                              } else {
                                updated = [...optionsArr, p.id];
                              }

                              setOptionsArr(updated);
                            }}
                          >

                            <Box>
                              <Typography fontWeight={700}>
                                {p.name}
                              </Typography>

                              <Typography fontSize={13} color="gray">
                                ₹{p.price}
                              </Typography>
                            </Box>

                            <CheckCircleIcon
                              color={checked ? "success" : "disabled"}
                            />

                          </Box>
                        );
                      })

                  )}

                </Stack>
              </Box>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeModal} sx={{ textTransform: "none", fontWeight: 800 }}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={submitCreateOrUpdate}
            disabled={creating}
            sx={{
              textTransform: "none",
              fontWeight: 900,
              borderRadius: 2,
              bgcolor: "#111827",
              "&:hover": { bgcolor: "#0b1220" },
            }}
          >
            {creating ? (isEditMode ? "Updating..." : "Creating...") : isEditMode ? "Update Node" : "Create Node"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Template Picker Dialog */}
      <TemplatePickerDialog
        open={openTplPicker}
        onClose={() => setOpenTplPicker(false)}
        businessId={businessIdFromQS}
        selectedTemplateId={templateId}
        onSelect={handlePickTemplate}
      />

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={2500}
        onClose={() => setSnack((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity={snack.type}
          variant="filled"
          onClose={() => setSnack((p) => ({ ...p, open: false }))}
          sx={{ fontWeight: 800 }}
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
