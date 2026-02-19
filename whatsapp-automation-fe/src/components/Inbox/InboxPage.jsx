// InboxPage.jsx
// FULL CODE — kept existing logic, added better WA auto-select when only 1 account

import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  fetchContacts,
  fetchMessages,
  sendMessageApi,
  fetchBusinessAgents,
  fetchSessions,
  assignSessionAgent,
  closeSession,
  reopenSession,
  getBusinesses,
  getWhatsAppByBusiness,
} from "../Inbox/services/inboxApi";

import InboxShell from "./components/InboxShell";
import ChatPanel from "./components/ChatPanel";
import ContactsPanel from "./components/ContactsPanel";
import { getSocket } from "./services/socket";

/* ------------------ small helper: mobile detect ------------------ */
function useIsMobile(breakpoint = 900) {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= breakpoint;
  });

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= breakpoint);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [breakpoint]);

  return isMobile;
}

export default function InboxPage() {
  const socket = useMemo(() => getSocket(), []);
  const isMobile = useIsMobile(900);

  // Top selectors
  const [businessQ, setBusinessQ] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const businessId = selectedBusiness?.id || "";

  const [waAccounts, setWaAccounts] = useState([]);
  const [waLoading, setWaLoading] = useState(false);
  const [selectedWaAccountId, setSelectedWaAccountId] = useState("");

  const whatsappAccountId = selectedWaAccountId;

  const [q, setQ] = useState("");

  // Contacts pagination
  const TAKE_CONTACTS = 20;
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactsLoadingMore, setContactsLoadingMore] = useState(false);
  const [contactsHasMore, setContactsHasMore] = useState(true);
  const [contactsPage, setContactsPage] = useState(1);

  const [activeContact, setActiveContact] = useState(null);

  // Messages pagination
  const TAKE_MSGS = 20;
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgsLoadingMore, setMsgsLoadingMore] = useState(false);
  const [msgsHasMore, setMsgsHasMore] = useState(true);
  const oldestCursorRef = useRef(null);

  const [sending, setSending] = useState(false);

  // Agents + Session
  const [agents, setAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(false);

  const [activeSession, setActiveSession] = useState(null);
  const [sessionBusy, setSessionBusy] = useState(false);

  // Presence + Typing
  const [presenceMap, setPresenceMap] = useState({});
  const [typingMap, setTypingMap] = useState({});

  // ────────────────────────────────────────────────
  // AUTO-SELECT LOGIC using localStorage
  // ────────────────────────────────────────────────
  useEffect(() => {
    try {
      const savedBizId = localStorage.getItem("inbox:selectedBusinessId") || "";
      const savedWaId  = localStorage.getItem("inbox:selectedWaAccountId")  || "";
      // We apply them after data is fetched — not here
    } catch {}
  }, []);

  // ────────────────────────────────────────────────
  // LOAD BUSINESSES + AUTO-SELECT (if 1 or saved exists)
  // ────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoadingBusinesses(true);
        const resp = await getBusinesses({ page: 1, limit: 50, q: businessQ });

        const list = resp?.data?.data ?? resp?.data ?? [];
        if (!alive) return;

        const arr = Array.isArray(list) ? list : [];
        setBusinesses(arr);

        // AUTO SELECT BUSINESS logic
        const savedBizId = localStorage.getItem("inbox:selectedBusinessId") || "";

        if (!selectedBusiness?.id) {
          if (savedBizId && arr.some((b) => b.id === savedBizId)) {
            const found = arr.find((b) => b.id === savedBizId);
            setSelectedBusiness(found);
          } else if (arr.length === 1) {
            setSelectedBusiness(arr[0]);
          }
        }
      } catch (e) {
        console.error("getBusinesses error:", e);
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setLoadingBusinesses(false);
      }
    })();

    return () => { alive = false; };
  }, [businessQ]);

  // Persist selected business
  useEffect(() => {
    try {
      if (selectedBusiness?.id) {
        localStorage.setItem("inbox:selectedBusinessId", selectedBusiness.id);
      }
    } catch {}
  }, [selectedBusiness?.id]);

  // ────────────────────────────────────────────────
  // LOAD WHATSAPP ACCOUNTS + SMART AUTO-SELECT
  // ────────────────────────────────────────────────
  useEffect(() => {
    const bid = selectedBusiness?.id;
    if (!bid) {
      setWaAccounts([]);
      setSelectedWaAccountId("");
      return;
    }

    let alive = true;

    (async () => {
      try {
        setWaLoading(true);
        const resp = await getWhatsAppByBusiness(bid);
        if (!alive) return;

        const list = resp?.data?.data ?? resp?.data ?? [];
        const arr = Array.isArray(list) ? list : [];
        setWaAccounts(arr);

        const savedWaId = localStorage.getItem("inbox:selectedWaAccountId") || "";

        // ── AUTO-SELECT WHATSAPP LOGIC ────────────────────────
        if (!selectedWaAccountId) {
          // 1. Saved ID exists and is valid → use it
          if (savedWaId && arr.some((x) => x.id === savedWaId)) {
            setSelectedWaAccountId(savedWaId);
          }
          // 2. Only ONE WhatsApp account → auto select (THIS IS THE MAIN REQUEST)
          else if (arr.length === 1) {
            setSelectedWaAccountId(arr[0].id);
          }
          // 3. Multiple accounts → do nothing → user must choose manually
          //    → chats will NOT load until selection is made
        }
      } catch (e) {
        console.error("getWhatsAppByBusiness error:", e);
        if (alive) {
          setWaAccounts([]);
          setSelectedWaAccountId("");
        }
      } finally {
        if (alive) setWaLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [selectedBusiness?.id, selectedWaAccountId]); // ← important: selectedWaAccountId dependency helps re-evaluate when needed

  // Persist selected WA account
  useEffect(() => {
    try {
      if (selectedWaAccountId) {
        localStorage.setItem("inbox:selectedWaAccountId", selectedWaAccountId);
      }
    } catch {}
  }, [selectedWaAccountId]);

  // ────────────────────────────────────────────────
  // Join socket room only when both IDs are ready
  // ────────────────────────────────────────────────
  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;
    socket.emit("inbox:join", { businessId, whatsappAccountId });
  }, [socket, businessId, whatsappAccountId]);

  // ────────────────────────────────────────────────
  // LOAD AGENTS
  // ────────────────────────────────────────────────
  useEffect(() => {
    if (!businessId) return;

    let alive = true;
    (async () => {
      try {
        setLoadingAgents(true);
        const list = await fetchBusinessAgents(businessId);
        if (!alive) return;
        setAgents(Array.isArray(list) ? list : list?.data || []);
      } catch (e) {
        console.error("fetchBusinessAgents error:", e);
        if (alive) setAgents([]);
      } finally {
        if (alive) setLoadingAgents(false);
      }
    })();

    return () => { alive = false; };
  }, [businessId]);

  // Reset when business/wa/search changes
  useEffect(() => {
    setContacts([]);
    setContactsPage(1);
    setContactsHasMore(true);
    setActiveContact(null);           // important for mobile
    setMessages([]);
    setActiveSession(null);
    oldestCursorRef.current = null;
  }, [q, businessId, whatsappAccountId]);

  // ────────────────────────────────────────────────
  // Rest of your code remains THE SAME
  // (load contacts, load more, pick contact, messages, socket, send, etc.)
  // ────────────────────────────────────────────────

  // LOAD CONTACTS PAGE 1
  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;

    let alive = true;
    (async () => {
      try {
        setLoadingContacts(true);

        const resp = await fetchContacts({
          businessId,
          whatsappAccountId,
          q,
          page: 1,
          take: TAKE_CONTACTS,
        });

        if (!alive) return;

        const list = Array.isArray(resp) ? resp : resp?.data || [];
        setContacts(list);
        setContactsPage(1);
        setContactsHasMore(list.length === TAKE_CONTACTS);
      } catch (e) {
        console.error("fetchContacts error:", e);
        if (alive) {
          setContacts([]);
          setContactsHasMore(false);
        }
      } finally {
        if (alive) setLoadingContacts(false);
      }
    })();

    return () => { alive = false; };
  }, [businessId, whatsappAccountId, q]);

  const loadMoreContacts = useCallback(async () => {
    if (!businessId || !whatsappAccountId) return;
    if (loadingContacts || contactsLoadingMore || !contactsHasMore) return;

    const nextPage = contactsPage + 1;

    try {
      setContactsLoadingMore(true);

      const resp = await fetchContacts({
        businessId,
        whatsappAccountId,
        q,
        page: nextPage,
        take: TAKE_CONTACTS,
      });

      const list = Array.isArray(resp) ? resp : resp?.data || [];
      if (!list.length) {
        setContactsHasMore(false);
        return;
      }

      setContacts((prev) => {
        const seen = new Set(prev.map((r) => r?.contact?.id).filter(Boolean));
        const merged = [...prev];
        for (const row of list) {
          const id = row?.contact?.id;
          if (!id) continue;
          if (seen.has(id)) continue;
          merged.push(row);
          seen.add(id);
        }
        return merged;
      });

      setContactsPage(nextPage);
      setContactsHasMore(list.length === TAKE_CONTACTS);
    } catch (e) {
      console.error("loadMoreContacts error:", e);
    } finally {
      setContactsLoadingMore(false);
    }
  }, [
    businessId,
    whatsappAccountId,
    q,
    TAKE_CONTACTS,
    contactsPage,
    contactsHasMore,
    loadingContacts,
    contactsLoadingMore,
  ]);

  const loadSessionForContact = useCallback(
    async (contactId) => {
      if (!businessId || !contactId) return null;

      const open = await fetchSessions({ businessId, status: "OPEN", contactId });
      const openSession = (Array.isArray(open) ? open : open?.data || [])[0];
      if (openSession) return openSession;

      const closed = await fetchSessions({ businessId, status: "CLOSED", contactId });
      const closedSession = (Array.isArray(closed) ? closed : closed?.data || [])[0];
      return closedSession || null;
    },
    [businessId]
  );

  const onPickContact = useCallback(
    async (c) => {
      setActiveContact(c);

      setContacts((prev) =>
        prev.map((x) => (x?.contact?.id === c.id ? { ...x, unreadCount: 0 } : x))
      );

      setTypingMap((prev) => ({ ...prev, [c.id]: false }));

      setMessages([]);
      setMsgsHasMore(true);
      oldestCursorRef.current = null;

      try {
        setSessionBusy(true);
        const sess = await loadSessionForContact(c.id);
        setActiveSession(sess);
      } catch (e) {
        console.error("loadSessionForContact error:", e);
        setActiveSession(null);
      } finally {
        setSessionBusy(false);
      }

      socket.emit("inbox:presence:get", { businessId, contactId: c.id });
    },
    [loadSessionForContact, socket, businessId]
  );

  const onBackToContacts = useCallback(() => {
    setActiveContact(null);
    setMessages([]);
    setActiveSession(null);
    oldestCursorRef.current = null;
  }, []);

  // LOAD LATEST MESSAGES
  useEffect(() => {
    const contactId = activeContact?.id;
    if (!contactId || !whatsappAccountId || !businessId) return;

    socket.emit("inbox:joinChat", { businessId, whatsappAccountId, contactId });

    let alive = true;

    (async () => {
      try {
        setLoadingMsgs(true);

        const resp = await fetchMessages({
          contactId,
          whatsappAccountId,
          take: TAKE_MSGS,
          before: null,
        });

        if (!alive) return;

        const list = Array.isArray(resp) ? resp : resp?.data || [];
        const sorted = [...list].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        setMessages(sorted);
        oldestCursorRef.current = sorted[0]?.createdAt || null;
        setMsgsHasMore(list.length === TAKE_MSGS);
      } catch (e) {
        console.error("fetchMessages error:", e);
        if (alive) {
          setMessages([]);
          setMsgsHasMore(false);
          oldestCursorRef.current = null;
        }
      } finally {
        if (alive) setLoadingMsgs(false);
      }
    })();

    return () => { alive = false; };
  }, [activeContact?.id, whatsappAccountId, businessId, socket]);

  const loadOlderMessages = useCallback(async () => {
    const contactId = activeContact?.id;
    if (!contactId || !whatsappAccountId) return;
    if (loadingMsgs || msgsLoadingMore || !msgsHasMore) return;

    const before = oldestCursorRef.current;
    if (!before) return;

    try {
      setMsgsLoadingMore(true);

      const resp = await fetchMessages({
        contactId,
        whatsappAccountId,
        take: TAKE_MSGS,
        before,
      });
      const list = Array.isArray(resp) ? resp : resp?.data || [];

      if (!list.length) {
        setMsgsHasMore(false);
        return;
      }

      const sorted = [...list].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
      oldestCursorRef.current = sorted[0]?.createdAt || before;

      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id).filter(Boolean));
        const merged = [];
        for (const m of sorted) {
          if (m?.id && seen.has(m.id)) continue;
          merged.push(m);
        }
        const next = [...merged, ...prev];
        next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        return next;
      });

      setMsgsHasMore(list.length === TAKE_MSGS);
    } catch (e) {
      console.error("loadOlderMessages error:", e);
    } finally {
      setMsgsLoadingMore(false);
    }
  }, [activeContact?.id, whatsappAccountId, loadingMsgs, msgsLoadingMore, msgsHasMore]);

  // SOCKET EVENTS
  useEffect(() => {
    const onNew = async ({ message } = {}) => {
      if (!message?.id) return;

      if (activeContact?.id && message.contactId !== activeContact.id) {
        if (String(message.direction || "").toUpperCase() === "INBOUND") {
          setContacts((prev) =>
            prev.map((row) => {
              const cid = row?.contact?.id;
              if (!cid || cid !== message.contactId) return row;
              return {
                ...row,
                unreadCount: Number(row.unreadCount || 0) + 1,
                lastMessage: message,
              };
            })
          );
        }
        return;
      }

      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;

        const idx = prev.findIndex(
          (m) =>
            String(m.id || "").startsWith("tmp_") &&
            String(m.content || "").trim() === String(message.content || "").trim()
        );

        const next = [...prev];
        if (idx >= 0) next[idx] = message;
        else next.push(message);

        next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        return next;
      });

      if (activeContact?.id) {
        try {
          const sess = await loadSessionForContact(activeContact.id);
          setActiveSession(sess);
        } catch {}
      }
    };

    const onStatus = ({ messageId, status } = {}) => {
      if (!messageId) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m))
      );
    };

    const onPresence = (payload = {}) => {
      const { contactId, isOnline, lastSeen } = payload || {};
      if (!contactId) return;
      setPresenceMap((prev) => ({
        ...prev,
        [contactId]: {
          isOnline: !!isOnline,
          lastSeen: lastSeen || prev?.[contactId]?.lastSeen,
        },
      }));
    };

    const onTyping = (payload = {}) => {
      const { contactId, isTyping } = payload || {};
      if (!contactId) return;
      setTypingMap((prev) => ({ ...prev, [contactId]: !!isTyping }));
    };

    socket.on("inbox:message:new", onNew);
    socket.on("inbox:message:status", onStatus);
    socket.on("inbox:presence", onPresence);
    socket.on("inbox:typing", onTyping);

    return () => {
      socket.off("inbox:message:new", onNew);
      socket.off("inbox:message:status", onStatus);
      socket.off("inbox:presence", onPresence);
      socket.off("inbox:typing", onTyping);
    };
  }, [socket, activeContact?.id, loadSessionForContact]);

  const onSend = useCallback(
    async (content) => {
      const contactId = activeContact?.id;
      if (!contactId) return;

      const text = String(content || "").trim();
      if (!text) return;

      const isClosed =
        String(activeSession?.status || "OPEN").toUpperCase() === "CLOSED";
      if (isClosed) return;

      setSending(true);

      const tempId = "tmp_" + Date.now();
      const optimistic = {
        id: tempId,
        direction: "OUTBOUND",
        content: text,
        status: "SENT",
        contactId,
        whatsappAccountId,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, optimistic]);

      try {
        await sendMessageApi({ whatsappAccountId, contactId, content: text });
      } catch (e) {
        console.error("sendMessageApi error:", e);
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, status: "FAILED" } : m))
        );
      } finally {
        setSending(false);
      }
    },
    [activeContact?.id, whatsappAccountId, activeSession?.status]
  );

  const handleTypingEmit = useCallback(
    (isTyping) => {
      const contactId = activeContact?.id;
      if (!contactId) return;
      socket.emit("inbox:typing", {
        businessId,
        whatsappAccountId,
        contactId,
        isTyping: !!isTyping,
      });
    },
    [socket, businessId, whatsappAccountId, activeContact?.id]
  );

  const handleAssignAgent = useCallback(
    async (agentId) => {
      if (!activeSession?.id) return;
      try {
        setSessionBusy(true);
        const updated = await assignSessionAgent({
          sessionId: activeSession.id,
          agentId,
        });
        setActiveSession(updated);
      } catch (e) {
        console.error("assignSessionAgent error:", e);
      } finally {
        setSessionBusy(false);
      }
    },
    [activeSession?.id]
  );

  const handleCloseSession = useCallback(async () => {
    if (!activeSession?.id) return;
    try {
      setSessionBusy(true);
      const updated = await closeSession({ sessionId: activeSession.id });
      setActiveSession(updated);
    } catch (e) {
      console.error("closeSession error:", e);
    } finally {
      setSessionBusy(false);
    }
  }, [activeSession?.id]);

  const handleReopenSession = useCallback(async () => {
    if (!activeSession?.id) return;
    try {
      setSessionBusy(true);
      const updated = await reopenSession(activeSession.id);
      setActiveSession(updated);
    } catch (e) {
      console.error("reopenSession error:", e);
    } finally {
      setSessionBusy(false);
    }
  }, [activeSession?.id]);

  // ────────────────────────────────────────────────
  // UI — Gating when no business or no WA selected
  // ────────────────────────────────────────────────
  if (!businessId || !whatsappAccountId) {
    const noBusinesses = !loadingBusinesses && businesses.length === 0;

    return (
      <div
        style={{
          minHeight: "100vh",
          padding: 18,
          background:
            "radial-gradient(1100px 520px at 15% 10%, rgba(34,197,94,0.10), transparent 55%), radial-gradient(900px 480px at 85% 18%, rgba(59,130,246,0.10), transparent 55%), #f8fafc",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div style={{ width: "100%", maxWidth: 980 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 16,
                display: "grid",
                placeItems: "center",
                background: "linear-gradient(135deg, #16a34a, #22c55e)",
                color: "#fff",
                fontWeight: 900,
                boxShadow: "0 18px 40px rgba(34,197,94,0.25)",
                flexShrink: 0,
              }}
            >
              W
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", lineHeight: 1.1 }}>
                Inbox
              </div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 3 }}>
                {whatsappAccountId
                  ? "Choose a business to load conversations."
                  : "Choose a business and WhatsApp account to load conversations."}
              </div>
            </div>
          </div>

          <div
            style={{
              width: "100%",
              borderRadius: 20,
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              boxShadow: "0 18px 50px rgba(15,23,42,0.10)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 18px",
                background:
                  "linear-gradient(135deg, rgba(34,197,94,0.14), rgba(59,130,246,0.10))",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 16 }}>
                Setup required
              </div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
                {waAccounts.length > 1
                  ? "Multiple WhatsApp accounts found — please select one."
                  : "Select values below. Chats will load automatically once ready."}
              </div>
            </div>

            <div style={{ padding: 18 }}>
              {noBusinesses ? (
                <div
                  style={{
                    borderRadius: 16,
                    border: "1px solid #fde68a",
                    background:
                      "linear-gradient(135deg, rgba(245,158,11,0.16), rgba(239,68,68,0.10))",
                    padding: 16,
                  }}
                >
                  <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 14 }}>
                    No businesses found
                  </div>
                  <div style={{ color: "#475569", fontSize: 13, marginTop: 6 }}>
                    You don't have any businesses yet. Please create one first.
                  </div>

                  <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      onClick={() => setBusinessQ("")}
                      style={{
                        height: 38,
                        padding: "0 14px",
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        background: "#fff",
                        cursor: "pointer",
                        fontWeight: 800,
                      }}
                    >
                      Clear search
                    </button>

                    <button
                      onClick={() => (window.location.href = "/business")}
                      style={{
                        height: 38,
                        padding: "0 14px",
                        borderRadius: 12,
                        border: "0",
                        background: "linear-gradient(135deg, #16a34a, #22c55e)",
                        color: "#fff",
                        cursor: "pointer",
                        fontWeight: 900,
                      }}
                    >
                      Create Business
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="__grid2" style={{ marginTop: noBusinesses ? 16 : 0 }}>
                {/* Business selector */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: "#334155", marginBottom: 6, fontWeight: 800 }}>
                    Business <span style={{ color: "#ef4444" }}>*</span>
                  </div>

                  <input
                    value={businessQ}
                    onChange={(e) => setBusinessQ(e.target.value)}
                    placeholder="Search business..."
                    style={{
                      width: "100%",
                      height: 42,
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "0 12px",
                      outline: "none",
                      marginBottom: 10,
                      background: "#fff",
                    }}
                  />

                  <select
                    value={selectedBusiness?.id || ""}
                    onChange={(e) => {
                      const id = e.target.value || "";
                      const b = businesses.find((x) => x.id === id) || null;
                      setSelectedBusiness(b);
                      // Optional: clear WA when business changes
                      setSelectedWaAccountId("");
                    }}
                    disabled={noBusinesses}
                    style={{
                      width: "100%",
                      height: 46,
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "0 12px",
                      background: noBusinesses ? "#f8fafc" : "#fff",
                      outline: "none",
                      cursor: noBusinesses ? "not-allowed" : "pointer",
                    }}
                  >
                    <option value="">
                      {loadingBusinesses ? "Loading businesses..." : "Select Business"}
                    </option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <div style={{ marginTop: 6, fontSize: 12, color: "#94a3b8" }}>
                    Pick the business this inbox belongs to.
                  </div>
                </div>

                {/* WhatsApp selector */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: "#334155", marginBottom: 6, fontWeight: 800 }}>
                    WhatsApp Account <span style={{ color: "#ef4444" }}>*</span>
                  </div>

                  <select
                    value={selectedWaAccountId || ""}
                    onChange={(e) => setSelectedWaAccountId(e.target.value)}
                    disabled={!selectedBusiness?.id || noBusinesses || waLoading}
                    style={{
                      width: "100%",
                      height: 46,
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "0 12px",
                      background:
                        !selectedBusiness?.id || noBusinesses ? "#f8fafc" : "#fff",
                      outline: "none",
                      cursor:
                        !selectedBusiness?.id || noBusinesses ? "not-allowed" : "pointer",
                    }}
                  >
                    <option value="">
                      {noBusinesses
                        ? "No businesses available"
                        : !selectedBusiness?.id
                        ? "Select a business first"
                        : waLoading
                        ? "Loading WhatsApp accounts..."
                        : waAccounts.length === 1
                        ? "Auto-selected (only one account)"
                        : "Select WhatsApp Account"}
                    </option>

                    {waAccounts.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.phoneNumber || w.phone_number || w.number || w.wabaId || w.id}
                      </option>
                    ))}
                  </select>

                  <div style={{ marginTop: 6, fontSize: 12, color: "#94a3b8" }}>
                    {waAccounts.length === 1 && selectedWaAccountId
                      ? "Only one WhatsApp number found — auto selected."
                      : "Choose which WhatsApp number will handle messages."}
                  </div>

                  {!waLoading && selectedBusiness?.id && waAccounts.length === 0 && (
                    <div style={{ marginTop: 10, fontSize: 12, color: "#ef4444", fontWeight: 800 }}>
                      No WhatsApp accounts found for this business.
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  marginTop: 16,
                  padding: 14,
                  borderRadius: 14,
                  background: "#f8fafc",
                  border: "1px dashed #cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    display: "grid",
                    placeItems: "center",
                    background: "#e2e8f0",
                    fontWeight: 900,
                    color: "#0f172a",
                  }}
                >
                  i
                </span>
                <div>
                  <div style={{ fontWeight: 900, color: "#0f172a" }}>Quick guide</div>
                  <div style={{ marginTop: 2, color: "#64748b", fontSize: 13 }}>
                    {waAccounts.length === 1
                      ? "Business + WhatsApp auto-selected → chats loading..."
                      : "Select Business → WhatsApp (auto if only 1) → chats appear."}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <style>{`
            .__grid2 {
              display: grid;
              grid-template-columns: repeat(2, minmax(0,1fr));
              gap: 14px;
              align-items: start;
            }
            @media (max-width: 780px) {
              .__grid2 { grid-template-columns: 1fr; }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // ────────────────────────────────────────────────
  // Main render — mobile single pane or desktop split
  // ────────────────────────────────────────────────
  const activePresence = activeContact?.id ? presenceMap[activeContact.id] : null;
  const activeIsTyping = activeContact?.id ? !!typingMap[activeContact.id] : false;

  if (isMobile) {
    const showChat = !!activeContact?.id;

    return (
      <div style={{ height: "100vh", background: "#f1f5f9" }}>
        {!showChat ? (
          <ContactsPanel
            q={q}
            setQ={setQ}
            contacts={contacts}
            activeContactId={activeContact?.id || null}
            onPickContact={onPickContact}
            loading={loadingContacts}
            loadingMore={contactsLoadingMore}
            hasMore={contactsHasMore}
            onLoadMore={loadMoreContacts}
            title="Inbox"
          />
        ) : (
          <ChatPanel
            activeContact={activeContact}
            messages={messages}
            loading={loadingMsgs}
            onSend={onSend}
            sending={sending}
            onLoadOlder={loadOlderMessages}
            loadingOlder={msgsLoadingMore}
            hasMoreOlder={msgsHasMore}
            activeSession={activeSession}
            agents={agents}
            onAssignAgent={handleAssignAgent}
            onCloseSession={handleCloseSession}
            onReopenSession={handleReopenSession}
            sessionBusy={sessionBusy || loadingAgents}
            presence={activePresence}
            isTyping={activeIsTyping}
            onTyping={handleTypingEmit}
            isMobile={true}
            onBack={onBackToContacts}
          />
        )}
      </div>
    );
  }

  // Desktop — two pane
  return (
    <InboxShell
      left={
        <ContactsPanel
          q={q}
          setQ={setQ}
          contacts={contacts}
          activeContactId={activeContact?.id || null}
          onPickContact={onPickContact}
          loading={loadingContacts}
          loadingMore={contactsLoadingMore}
          hasMore={contactsHasMore}
          onLoadMore={loadMoreContacts}
        />
      }
      right={
        <ChatPanel
          activeContact={activeContact}
          messages={messages}
          loading={loadingMsgs}
          onSend={onSend}
          sending={sending}
          onLoadOlder={loadOlderMessages}
          loadingOlder={msgsLoadingMore}
          hasMoreOlder={msgsHasMore}
          activeSession={activeSession}
          agents={agents}
          onAssignAgent={handleAssignAgent}
          onCloseSession={handleCloseSession}
          onReopenSession={handleReopenSession}
          sessionBusy={sessionBusy || loadingAgents}
          presence={activePresence}
          isTyping={activeIsTyping}
          onTyping={handleTypingEmit}
          isMobile={false}
        />
      }
    />
  );
}