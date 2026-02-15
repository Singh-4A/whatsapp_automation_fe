// ChatbotFlowBuilder.jsx ✅ FULL UPDATED (React)
// Paste this whole file

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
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
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";

import "./ChatbotFlowBuilder.css";

import {
  getFlowNodes,
  createChatbotNode,
  updateChatbotNode,
  getTemplateById,
  deleteChatbotNode,
} from "../../api/chatbotFlow.api";

const NODE_TYPES = ["TEXT", "OPTIONS", "TEMPLATE", "END"];

/* ---------------- helpers ---------------- */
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
      ? rawOptions.slice(0, 3).map((o) => ({
          ...o,
          title: o?.title || "",
          nextNodeId: pick(o, "nextNodeId", "next_node_id"),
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

function parseTemplatePreview(tpl) {
  if (!tpl) return null;
  const comps = Array.isArray(tpl?.components) ? tpl.components : [];
  const body =
    tpl?.bodyText ||
    comps.find((c) => c?.type === "BODY")?.text ||
    "";
  const btnComp = comps.find((c) => c?.type === "BUTTONS");
  const buttons = Array.isArray(btnComp?.buttons) ? btnComp.buttons : [];
  return {
    name: tpl?.name || "Template",
    body: body || "",
    buttons: buttons.map((b) => ({ text: b?.text || "", type: b?.type || "" })),
  };
}

/* ---------------- geometry / layout ---------------- */
const NODE_W = 260;
const X_GAP = 140;
const Y_GAP = 150;

const STAGE_W = 5200;
const STAGE_H = 3600;

/**
 * Fallback estimate (only if not measured yet)
 */
const nodeVisualHeight = (node) => {
  if (!node) return 120;

  const optCount = Array.isArray(node.options)
    ? Math.min(3, node.options.length)
    : 0;

  if (node.type === "END") return 115;

  if (optCount > 0) {
    const base =
      node.type === "TEMPLATE" ? 160 : node.type === "OPTIONS" ? 165 : 150;
    return base + optCount * 44;
  }

  if (node.type === "OPTIONS") return 165;
  if (node.type === "TEMPLATE") return 160;
  return 140;
};

/**
 * ✅ Better bezier (same as your file)
 */
const bezierPath = (from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  const sx = dx >= 0 ? 1 : -1;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);

  const r = Math.max(8, Math.min(16, adx * 0.08 + ady * 0.04));

  let midY = from.y + Math.max(40, Math.min(160, dy * 0.45));
  if (dy < 80) midY = (from.y + to.y) / 2;

  const y1 = midY;
  const x2 = to.x;

  const r1 = Math.min(r, Math.abs(y1 - from.y), adx);
  const r2 = Math.min(r, Math.abs(to.y - y1), adx);

  if (adx < 6) {
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
  }

  return [
    `M ${from.x} ${from.y}`,
    `L ${from.x} ${y1 - r1}`,
    `Q ${from.x} ${y1} ${from.x + sx * r1} ${y1}`,
    `L ${x2 - sx * r2} ${y1}`,
    `Q ${x2} ${y1} ${x2} ${y1 + r2}`,
    `L ${x2} ${to.y}`,
  ].join(" ");
};

const edgeLabelPos = (from, to) => ({
  x: (from.x + to.x) / 2,
  y: (from.y + to.y) / 2 - 10,
});

export default function ChatbotFlowBuilder() {
  const { flowId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const qs = new URLSearchParams(location.search);
  const campaignId = qs.get("campaignId") || "";

  const [loading, setLoading] = useState(true);
  const [nodes, setNodes] = useState([]);
  const [pageError, setPageError] = useState("");

  const [snack, setSnack] = useState({ open: false, type: "success", msg: "" });
  const showSnack = (type, msg) => setSnack({ open: true, type, msg });

  // template cache
  const [tplCache, setTplCache] = useState({});
  const tplLoadingRef = useRef({});

  // ✅ measured DOM heights (fix overlap)
  const [measuredHeights, setMeasuredHeights] = useState({});
  const roMapRef = useRef(new Map()); // nodeId -> ResizeObserver

  // modal
  const [openModal, setOpenModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // edit mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [editNodeId, setEditNodeId] = useState("");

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

  /* ============================
     configured/locked logic
  ============================ */
  const isConfiguredNode = useCallback((n) => {
    if (!n) return false;
    if (n.type === "END") return true;
    if (n.nextNodeId) return true;
    const opts = Array.isArray(n.options) ? n.options : [];
    if (opts.some((o) => !!o?.nextNodeId)) return true;
    return false;
  }, []);

  /* ============================
     Template preview
  ============================ */
  const loadTemplatePreview = async (tplId) => {
    if (!tplId) return;
    if (tplCache[tplId]) return;
    if (tplLoadingRef.current[tplId]) return;

    tplLoadingRef.current[tplId] = true;
    try {
      const tpl = await getTemplateById(tplId);
      const preview = parseTemplatePreview(tpl);
      setTplCache((prev) => ({ ...prev, [tplId]: preview || null }));
    } catch {
      setTplCache((prev) => ({ ...prev, [tplId]: null }));
    } finally {
      tplLoadingRef.current[tplId] = false;
    }
  };

  /* ============================
     Fetch
  ============================ */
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

      setNodes(arr.map(normalizeNode));
    } catch (e) {
      setPageError(
        e?.response?.data?.message || e?.message || "Failed to load nodes"
      );
      setNodes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!flowId) return;
    fetchNodes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowId]);

  /* ============================
     Modal handlers
  ============================ */
  const resetModal = () => {
    setAttempted(false);
    setIsEditMode(false);
    setEditNodeId("");
    setNodeType("TEXT");
    setMessage("");
    setKeywordsStr("");
    setTemplateId("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setAttachMode("NEXT");
    setAttachOptionIndex(0);
  };

  const closeModal = () => {
    setOpenModal(false);
    setAttachParent(null);
    resetModal();
  };

  const openAddModal = (parentNode, optIndex = null) => {
    if (parentNode?.type === "END") return;

    resetModal();
    setAttachParent(parentNode || null);

    const hasOptions =
      Array.isArray(parentNode?.options) && parentNode.options.length > 0;
    if (parentNode?.isStart || hasOptions) {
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

    const opts = Array.isArray(node.options) ? node.options : [];
    setOpt1(opts?.[0]?.title || "");
    setOpt2(opts?.[1]?.title || "");
    setOpt3(opts?.[2]?.title || "");

    setOpenModal(true);
  };

  const buildOptionsPayload = () => {
    const arr = [opt1, opt2, opt3]
      .map((t) => String(t || "").trim())
      .filter(Boolean)
      .slice(0, 3);
    return arr.map((title) => ({ title, nextNodeId: null }));
  };

  const isFormValid = useMemo(() => {
    const msgOk =
      nodeType === "TEMPLATE" ? true : String(message || "").trim().length > 0;
    const tplOk =
      nodeType === "TEMPLATE"
        ? String(templateId || "").trim().length > 0
        : true;
    const optOk =
      nodeType === "OPTIONS" ? buildOptionsPayload().length > 0 : true;
    return msgOk && tplOk && optOk;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeType, message, templateId, opt1, opt2, opt3]);

  /* ============================
     Create / Update
  ============================ */
  const submitCreateOrUpdate = async () => {
    try {
      setAttempted(true);
      if (!isFormValid) return;

      setCreating(true);

      const kw = String(keywordsStr || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (isEditMode && editNodeId) {
        const payload = {
          type: nodeType,
          message: nodeType === "TEMPLATE" ? "" : String(message || "").trim(),
          keywords: kw,
          templateId:
            nodeType === "TEMPLATE" ? String(templateId).trim() : null,
          options: nodeType === "OPTIONS" ? buildOptionsPayload() : null,
        };

        await updateChatbotNode(editNodeId, payload);
        showSnack("success", "Node updated");
        closeModal();
        await fetchNodes();
        return;
      }

      const parent = attachParent || null;
      const parentHasOptions =
        Array.isArray(parent?.options) && parent.options.length > 0;
      const effectiveAttachMode =
        parent && (parent.isStart || parentHasOptions) ? "OPTION" : attachMode;

      const createPayload = {
        flowId,
        type: nodeType,
        message: nodeType === "TEMPLATE" ? "" : String(message || "").trim(),
        keywords: kw,
        templateId:
          nodeType === "TEMPLATE" ? String(templateId).trim() : null,
        options: nodeType === "OPTIONS" ? buildOptionsPayload() : null,
        linkFromNodeId:
          parent && effectiveAttachMode === "NEXT" ? parent.id : null,
        previousNodeId: parent ? parent.id : null,
        isStart: false,
      };

      const created = await createChatbotNode(createPayload);
      if (!created?.id) throw new Error("Create node failed");

      // ✅ OPTION linking
      if (parent && effectiveAttachMode === "OPTION") {
        const opts = Array.isArray(parent?.options)
          ? parent.options.slice(0, 3)
          : [];
        const idx = Math.max(
          0,
          Math.min(attachOptionIndex, Math.max(0, opts.length - 1))
        );
        const nextOpts = opts.map((o, i) =>
          i === idx ? { ...o, nextNodeId: created.id } : o
        );

        await updateChatbotNode(parent.id, { options: nextOpts });
        await updateChatbotNode(created.id, { previousNodeId: parent.id });
      }

      // ✅ NEXT linking
      if (parent && effectiveAttachMode === "NEXT") {
        await updateChatbotNode(parent.id, { nextNodeId: created.id });
        await updateChatbotNode(created.id, { previousNodeId: parent.id });
      }

      showSnack("success", "Node created + linked");
      closeModal();
      await fetchNodes();
    } catch (e) {
      showSnack("error", e?.response?.data?.message || e?.message || "Failed");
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
      showSnack(
        "error",
        e?.response?.data?.message || e?.message || "Delete failed"
      );
    }
  };

  /* ============================
     Build children
  ============================ */
  const getChildren = useCallback((n) => {
    if (!n) return [];
    if (n.type === "END") return [];

    const opts = Array.isArray(n.options) ? n.options.slice(0, 3) : [];
    const optKids = opts
      .map((o, i) => ({
        id: o?.nextNodeId || null,
        label: o?.title || "",
        kind: "option",
        optIndex: i,
      }))
      .filter((x) => !!x.id);

    if (optKids.length) return optKids;

    if (n.nextNodeId)
      return [{ id: n.nextNodeId, label: "", kind: "next", optIndex: null }];

    return [];
  }, []);

  /* ============================
     TREE layout ✅ FIX OVERLAP
     - Use measured DOM heights
     - Use cumulative max-height per depth
  ============================ */
  const layout = useMemo(() => {
    if (!startNode)
      return {
        pos: new Map(),
        edges: [],
        bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
      };

    const pos = new Map(); // id -> { lane, depth }
    const edges = [];
    const visited = new Set();

    const dfs = (id, depth, laneStart) => {
      const n = byId.get(id);
      if (!n) return { lanes: 1, laneCenter: laneStart };

      if (visited.has(id)) {
        return { lanes: 1, laneCenter: laneStart };
      }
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
          optIndex: k.optIndex,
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

    // helper: height for node (measured first, fallback otherwise)
    const getH = (id) => {
      const n = byId.get(id);
      const measured = measuredHeights?.[id];
      const h = typeof measured === "number" && measured > 0 ? measured : nodeVisualHeight(n);
      return Math.max(110, Math.round(h));
    };

    // build depth -> max height
    const depthMax = new Map(); // depth -> maxH
    let maxDepth = 0;
    for (const [id, p] of pos.entries()) {
      maxDepth = Math.max(maxDepth, p.depth);
      const h = getH(id);
      const prev = depthMax.get(p.depth) || 0;
      depthMax.set(p.depth, Math.max(prev, h));
    }

    // cumulative Y offsets
    const yOfDepth = [];
    let acc = 0;
    for (let d = 0; d <= maxDepth; d++) {
      yOfDepth[d] = acc;
      acc += (depthMax.get(d) || 140) + Y_GAP;
    }

    // convert to pixel positions
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;

    const pxPos = new Map();
    for (const [id, p] of pos.entries()) {
      const w = NODE_W;
      const h = getH(id);

      const x = p.lane * (NODE_W + X_GAP);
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

  /* ============================
     Auto center
  ============================ */
  const didCenterRef = useRef(false);

  const centerToStart = useCallback(() => {
    if (!startNode) return;
    const p = layout.pos.get(startNode.id);
    const canvas = document.querySelector(".flow-canvas");
    if (!p || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const targetCx = rect.width / 2;
    const targetCy = rect.height / 2 - 80;

    const nodeCx = (p.x + p.w / 2) * zoom;
    const nodeCy = (p.y + p.h / 2) * zoom;

    setPan({
      x: Math.round(targetCx - nodeCx),
      y: Math.round(targetCy - nodeCy),
    });
  }, [layout.pos, startNode, zoom]);

  useEffect(() => {
    if (!startNode) return;
    if (didCenterRef.current) return;
    didCenterRef.current = true;
    setTimeout(() => centerToStart(), 50);
  }, [startNode, centerToStart]);

  /* ============================
     Zoom/Pan handlers
  ============================ */
  const zoomIn = () =>
    setZoom((z) => clamp(Number((z + 0.1).toFixed(2)), 0.55, 2.2));
  const zoomOut = () =>
    setZoom((z) => clamp(Number((z - 0.1).toFixed(2)), 0.55, 2.2));
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTimeout(() => centerToStart(), 40);
  };

  const dragState = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    panX: 0,
    panY: 0,
  });

  const onCanvasWheel = useCallback(
    (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY;
      const step = delta > 0 ? -0.08 : 0.08;
      setZoom((z) => clamp(Number((z + step).toFixed(2)), 0.55, 2.2));
    },
    [clamp]
  );

  const onCanvasMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    const target = e.target;
    if (
      target.closest("button") ||
      target.closest(".node-card") ||
      target.closest(".MuiDialog-root")
    )
      return;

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

  /* ============================
     Node card renderer ✅ measures height
  ============================ */
  const NodeCard = ({ node }) => {
    const c = typeBadge(node?.type);
    const isTpl = node?.type === "TEMPLATE" && node?.templateId;
    const preview = isTpl ? tplCache[node.templateId] : null;

    const isStart = !!node?.isStart;
    const isLocked = !isStart && isConfiguredNode(node);

    const title =
      node?.type === "TEMPLATE"
        ? preview?.name || "Template"
        : node?.type === "END"
        ? node?.message || "End"
        : node?.message || "—";

    const body = node?.type === "TEMPLATE" ? preview?.body || "—" : "";

    const isOptionParent =
      Array.isArray(node?.options) && node.options.length > 0;
    const showPerOptionPlus = isOptionParent;
    const showBottomPlus = node?.type !== "END" && !showPerOptionPlus;
    const bottomPlusDisabled =
      node?.type === "END" ? true : !!node?.nextNodeId;

    // ✅ Height observer (fix overlap)
    const attachMeasureRef = useCallback(
      (el) => {
        const nodeId = node?.id;
        if (!nodeId) return;

        // cleanup old observer
        const old = roMapRef.current.get(nodeId);
        if (old) {
          try {
            old.disconnect();
          } catch {}
          roMapRef.current.delete(nodeId);
        }

        if (!el) return;

        const ro = new ResizeObserver(() => {
          const h = Math.round(el.getBoundingClientRect().height || 0);
          if (!h) return;

          setMeasuredHeights((prev) => {
            const prevH = prev?.[nodeId];
            if (prevH === h) return prev;
            // avoid tiny jitter loops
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
          isLocked ? "node-card--locked" : "",
        ].join(" ")}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedNodeId(node.id);
        }}
        onMouseEnter={() => {
          setHoveredNodeId(node.id);
          if (isTpl) loadTemplatePreview(node.templateId);
        }}
        onMouseLeave={() => setHoveredNodeId("")}
      >
        <div className="node-top">
          <div className="node-chips">
            <span className="chip" style={{ background: c.bg, color: c.fg }}>
              {isStart ? "START" : node?.type}
            </span>
            {isLocked ? <span className="chip chip--locked">LOCKED</span> : null}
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
          <div className="node-title line-clamp-2">{title}</div>
        </Tooltip>

        {node?.type === "TEMPLATE" ? (
          <div className="node-body line-clamp-3">{body || "—"}</div>
        ) : null}

        {/* ✅ OPTIONS list with per-option “+” */}
        {showPerOptionPlus ? (
          <div className="node-optlist">
            {node.options.slice(0, 3).map((o, i) => {
              const linked = !!o?.nextNodeId;
              return (
                <div key={i} className="node-optrow" data-optindex={i}>
                  <div className="node-opt-pill" title={o?.title || ""}>
                    {o?.title || `Option ${i + 1}`}
                  </div>

                  <button
                    className={`opt-plus ${linked ? "opt-plus--disabled" : ""}`}
                    disabled={linked}
                    title={linked ? "Already linked" : "Add child for this option"}
                    onClick={(e) => {
                      e.stopPropagation();
                      openAddModal(node, i);
                    }}
                  >
                    <AddIcon fontSize="inherit" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* ✅ Bottom plus only for NEXT link (non-options nodes) */}
        {showBottomPlus ? (
          <div className="node-plus">
            <button
              className={`plus-btn ${bottomPlusDisabled ? "plus-btn--disabled" : ""}`}
              disabled={bottomPlusDisabled}
              onClick={(e) => {
                e.stopPropagation();
                openAddModal(node);
              }}
              title={bottomPlusDisabled ? "Already linked" : "Add next child"}
            >
              <AddIcon fontSize="small" />
            </button>
          </div>
        ) : null}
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
              <Box sx={{ p: 1.2, maxWidth: 380 }}>
                <Typography sx={{ fontWeight: 900, mb: 0.6 }}>
                  {preview.name}
                </Typography>
                <Divider sx={{ mb: 0.8 }} />
                <Typography sx={{ fontSize: 12, whiteSpace: "pre-wrap" }}>
                  {preview.body || "—"}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ p: 1.2, maxWidth: 360 }}>
                <Typography sx={{ fontWeight: 900, mb: 0.5 }}>
                  Template
                </Typography>
                <Typography sx={{ fontSize: 12, opacity: 0.8 }}>
                  Preview not available
                </Typography>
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

  /* ============================
     Modal validations
  ============================ */
  const showMsgError =
    attempted && nodeType !== "TEMPLATE" && !String(message || "").trim();
  const showTplError =
    attempted && nodeType === "TEMPLATE" && !String(templateId || "").trim();
  const showOptError =
    attempted && nodeType === "OPTIONS" && buildOptionsPayload().length === 0;

  /* ============================
     Edges
  ============================ */
  const renderEdges = () => {
    return layout.edges.map((e) => {
      const a = layout.pos.get(e.fromId);
      const b = layout.pos.get(e.toId);
      if (!a || !b) return null;

      const OUTSET = 6 / zoom;

      let from = { x: a.x + a.w / 2, y: a.y + a.h + OUTSET };
      let to = { x: b.x + b.w / 2, y: b.y - OUTSET };

      if (e.kind === "option" && typeof e.optIndex === "number") {
        const cardEl = document.querySelector(
          `.node-card[data-nodeid="${e.fromId}"]`
        );
        const rowEl = cardEl?.querySelector(
          `.node-optrow[data-optindex="${e.optIndex}"]`
        );
        const plusEl = rowEl?.querySelector(`.opt-plus`);

        if (cardEl && plusEl) {
          const cardRect = cardEl.getBoundingClientRect();
          const plusRect = plusEl.getBoundingClientRect();

          const plusCenterX =
            plusRect.left - cardRect.left + plusRect.width / 2;
          const plusCenterY =
            plusRect.top - cardRect.top + plusRect.height / 2;

          from = {
            x: a.x + plusCenterX,
            y: a.y + plusCenterY,
          };
        }
      }

      const d = bezierPath(from, to);

      const active =
        (selectedNodeId &&
          (e.fromId === selectedNodeId || e.toId === selectedNodeId)) ||
        (hoveredNodeId && (e.fromId === hoveredNodeId || e.toId === hoveredNodeId));

      const lp = edgeLabelPos(from, to);
      const showLabel = !!e.label && active;

      return (
        <g key={`${e.fromId}->${e.toId}:${e.label}`}>
          <path
            d={d}
            vectorEffect="non-scaling-stroke"
            className={`wire-path ${active ? "wire-path--active" : ""}`}
          />
          {showLabel ? (
            <g className="wire-label">
              <rect x={lp.x - 70} y={lp.y - 12} width="140" height="22" rx="11" />
              <text x={lp.x} y={lp.y + 4} textAnchor="middle">
                {e.label}
              </text>
            </g>
          ) : null}
        </g>
      );
    });
  };

  return (
    <Box sx={{ p: { xs: 1.5, md: 2.5 }, minHeight: "100vh" }}>
      {/* header */}
      <div className="builder-header">
        <div className="builder-header__left">
          <button className="builder-btn" onClick={() => navigate(-1)}>
            ← Back
          </button>

          <div>
            <div className="builder-title">Flow Builder</div>
            <div className="builder-sub">
              Flow: <b>{flowId}</b>
              {campaignId ? (
                <>
                  {" "}
                  • Campaign: <b>{campaignId}</b>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <button className="builder-btn" onClick={fetchNodes} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {pageError ? <div className="builder-error">{pageError}</div> : null}

      {/* canvas */}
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

        {/* zoom */}
        <div className="flow-zoom">
          <button className="zoom-btn" onClick={zoomIn} title="Zoom In">
            <ZoomInIcon fontSize="small" />
          </button>
          <button className="zoom-btn" onClick={zoomOut} title="Zoom Out">
            <ZoomOutIcon fontSize="small" />
          </button>
          <button className="zoom-btn" onClick={resetView} title="Center">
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
          <div className="flow-viewport">
            <div
              className="flow-transform"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              {/* wires */}
              <svg className="wires" shapeRendering="geometricPrecision">
                {renderEdges()}
              </svg>

              {/* nodes */}
              <div className="nodes-layer">
                {Array.from(layout.pos.entries()).map(([id, p]) => {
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
                  <Typography sx={{ fontWeight: 900, fontSize: 13 }}>
                    Parent: {attachParent?.type}
                  </Typography>

                  {Array.isArray(attachParent?.options) && attachParent.options.length ? (
                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 1 }}>
                      <FormControl fullWidth>
                        <InputLabel id="attach-mode">Attach</InputLabel>
                        <Select
                          labelId="attach-mode"
                          value={attachMode}
                          label="Attach"
                          onChange={(e) => setAttachMode(e.target.value)}
                        >
                          <MenuItem value="OPTION">To an Option</MenuItem>
                          <MenuItem value="NEXT">As nextNodeId</MenuItem>
                        </Select>
                      </FormControl>

                      {attachMode === "OPTION" ? (
                        <FormControl fullWidth>
                          <InputLabel id="attach-opt">Option</InputLabel>
                          <Select
                            labelId="attach-opt"
                            value={attachOptionIndex}
                            label="Option"
                            onChange={(e) => setAttachOptionIndex(Number(e.target.value))}
                          >
                            {(Array.isArray(attachParent?.options) ? attachParent.options : [])
                              .slice(0, 3)
                              .map((o, i) => (
                                <MenuItem key={i} value={i}>
                                  {o?.title || `Option ${i + 1}`}
                                </MenuItem>
                              ))}
                          </Select>
                        </FormControl>
                      ) : null}
                    </Stack>
                  ) : null}
                </Box>
              ) : (
                <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: "rgba(0,0,0,0.04)" }}>
                  <Typography sx={{ fontWeight: 900, fontSize: 13 }}>
                    Creating START node
                  </Typography>
                </Box>
              )
            ) : null}

            <FormControl fullWidth>
              <InputLabel id="node-type">Node Type</InputLabel>
              <Select
                labelId="node-type"
                value={nodeType}
                label="Node Type"
                onChange={(e) => setNodeType(e.target.value)}
              >
                {NODE_TYPES.map((t) => (
                  <MenuItem value={t} key={t}>
                    {t}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {nodeType === "TEMPLATE" ? (
              <TextField
                required
                label="Template ID"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                placeholder="paste templateId here"
                fullWidth
                error={showTplError}
                helperText={" "}
              />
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

            <TextField
              label="Keywords (comma separated)"
              value={keywordsStr}
              onChange={(e) => setKeywordsStr(e.target.value)}
              placeholder="hi, hello, menu"
              fullWidth
            />

            {nodeType === "OPTIONS" ? (
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: 2,
                  border: "1px solid rgba(0,0,0,0.08)",
                  outline: showOptError ? "2px solid rgba(211,47,47,0.45)" : "none",
                }}
              >
                <Typography sx={{ fontWeight: 900, mb: 1 }}>Options (max 3)</Typography>
                <Stack spacing={1}>
                  <TextField label="Option 1 title" value={opt1} onChange={(e) => setOpt1(e.target.value)} />
                  <TextField label="Option 2 title" value={opt2} onChange={(e) => setOpt2(e.target.value)} />
                  <TextField label="Option 3 title" value={opt3} onChange={(e) => setOpt3(e.target.value)} />
                </Stack>
              </Box>
            ) : null}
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

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={2500}
        onClose={() => setSnack((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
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
