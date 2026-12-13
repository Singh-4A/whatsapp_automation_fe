// InboxPage.jsx
// Fix: AGENT ko login response wale businesses + WhatsApp accounts milte hain (verified check nahi)

import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  fetchContacts, fetchMessages, sendMessageApi, fetchBusinessAgents, fetchSessions,
  assignSessionAgent, closeSession, reopenSession, getBusinesses, getWhatsAppByBusiness,
} from "../Inbox/services/inboxApi";
import InboxShell from "./components/InboxShell";
import ChatPanel from "./components/ChatPanel";
import ContactsPanel from "./components/ContactsPanel";
import { getSocket } from "./services/socket";

const TAKE_CONTACTS = 20;
const TAKE_MSGS = 20;

// localStorage ki "user" aur "businessId" keys se; "auth" ho to business name/numbers bhi
function getAuth() {
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };

  const user = read("user");
  const businessId = localStorage.getItem("businessId");
  const saved = read("auth");

  let businesses = saved?.user?.id === user?.id ? saved?.businesses || [] : [];
  if (!businesses.length && businessId) {
    businesses = [{ id: businessId, name: "My Business" }];
  }

  return { user, businesses };
}

function useIsMobile(breakpoint = 900) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window === "undefined" ? false : window.innerWidth <= breakpoint
  );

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
  const auth = useMemo(() => getAuth(), []);
  const role = String(auth.user?.role || "").toUpperCase();
  const isAgent = role === "AGENT";
  // Role pata na ho to bhi Create Business mat dikhao
  const canCreateBusiness = Boolean(role) && !isAgent;

  const [businessQ, setBusinessQ] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const businessId = selectedBusiness?.id || "";

  const [waAccounts, setWaAccounts] = useState([]);
  const [waLoading, setWaLoading] = useState(false);
  const [selectedWaAccountId, setSelectedWaAccountId] = useState("");
  const whatsappAccountId = selectedWaAccountId;

  const activeAccounts = useMemo(
    () => waAccounts.filter((w) => w.isActive === true),
    [waAccounts]
  );

  const [q, setQ] = useState("");
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactsLoadingMore, setContactsLoadingMore] = useState(false);
  const [contactsHasMore, setContactsHasMore] = useState(true);
  const [contactsPage, setContactsPage] = useState(1);
  const [activeContact, setActiveContact] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgsLoadingMore, setMsgsLoadingMore] = useState(false);
  const [msgsHasMore, setMsgsHasMore] = useState(true);
  const oldestCursorRef = useRef(null);

  const [sending, setSending] = useState(false);
  const [agents, setAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [presenceMap, setPresenceMap] = useState({});
  const [typingMap, setTypingMap] = useState({});

  // LOAD BUSINESSES + AUTO-SELECT
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoadingBusinesses(true);
        let arr;

        if (isAgent) {
          const search = businessQ.trim().toLowerCase();
          arr = (auth.businesses || []).filter((b) =>
            String(b.name || "").toLowerCase().includes(search)
          );
        } else {
          const resp = await getBusinesses({ page: 1, limit: 50, q: businessQ });
          const list = resp?.data?.data ?? resp?.data ?? [];
          arr = Array.isArray(list) ? list.filter((b) => b.verified === true) : [];
        }

        if (!alive) return;
        setBusinesses(arr);

        const savedId = localStorage.getItem("inbox:selectedBusinessId") || "";
        setSelectedBusiness(
          (prev) => prev || arr.find((b) => b.id === savedId) || arr[0] || null
        );
      } catch (e) {
        console.error("getBusinesses error:", e);
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setLoadingBusinesses(false);
      }
    })();

    return () => { alive = false; };
  }, [businessQ, isAgent, auth]);

  useEffect(() => {
    if (businessId) localStorage.setItem("inbox:selectedBusinessId", businessId);
  }, [businessId]);

  // LOAD WHATSAPP ACCOUNTS + AUTO-SELECT only active
  useEffect(() => {
    setWaAccounts([]);
    setSelectedWaAccountId("");
    if (!businessId) return;

    let alive = true;

    (async () => {
      try {
        setWaLoading(true);
        let list;

        // Agent: login wale numbers, na ho to API se
        const saved = isAgent
          ? auth.businesses.find((b) => b.id === businessId)?.whatsappAccounts
          : null;

        if (saved?.length) {
          list = saved;
        } else {
          const resp = await getWhatsAppByBusiness(businessId);
          list = resp?.data?.data ?? resp?.data;
        }

        if (!alive) return;
        const arr = Array.isArray(list) ? list : [];
        setWaAccounts(arr);

        const active = arr.filter((x) => x.isActive);
        const savedId = localStorage.getItem("inbox:selectedWaAccountId") || "";
        const pick =
          active.find((x) => x.id === savedId) || (active.length === 1 ? active[0] : null);
        setSelectedWaAccountId(pick?.id || "");
      } catch (e) {
        console.error("getWhatsAppByBusiness error:", e);
      } finally {
        if (alive) setWaLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [businessId, isAgent, auth]);

  useEffect(() => {
    if (selectedWaAccountId) {
      localStorage.setItem("inbox:selectedWaAccountId", selectedWaAccountId);
    }
  }, [selectedWaAccountId]);

  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;
    socket.emit("inbox:join", { businessId, whatsappAccountId });
  }, [socket, businessId, whatsappAccountId]);

  useEffect(() => {
    if (!businessId) return;
    let alive = true;

    (async () => {
      try {
        setLoadingAgents(true);
        const list = await fetchBusinessAgents(businessId);
        if (alive) setAgents(Array.isArray(list) ? list : list?.data || []);
      } catch (e) {
        console.error("fetchBusinessAgents error:", e);
        if (alive) setAgents([]);
      } finally {
        if (alive) setLoadingAgents(false);
      }
    })();

    return () => { alive = false; };
  }, [businessId]);

  useEffect(() => {
    setContacts([]);
    setContactsPage(1);
    setContactsHasMore(true);
    setActiveContact(null);
    setMessages([]);
    setActiveSession(null);
    oldestCursorRef.current = null;
  }, [q, businessId, whatsappAccountId]);

  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;
    let alive = true;

    (async () => {
      try {
        setLoadingContacts(true);
        const resp = await fetchContacts({
          businessId, whatsappAccountId, q, page: 1, take: TAKE_CONTACTS,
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
  }, [businessId, whatsappAccountId, q, reloadKey]);

  const loadMoreContacts = useCallback(async () => {
    if (!businessId || !whatsappAccountId) return;
    if (loadingContacts || contactsLoadingMore || !contactsHasMore) return;
    const nextPage = contactsPage + 1;

    try {
      setContactsLoadingMore(true);
      const resp = await fetchContacts({
        businessId, whatsappAccountId, q, page: nextPage, take: TAKE_CONTACTS,
      });
      const list = Array.isArray(resp) ? resp : resp?.data || [];

      setContacts((prev) => {
        const seen = new Set(prev.map((r) => r?.contact?.id));
        return [...prev, ...list.filter((r) => r?.contact?.id && !seen.has(r.contact.id))];
      });
      setContactsPage(nextPage);
      setContactsHasMore(list.length === TAKE_CONTACTS);
    } catch (e) {
      console.error("loadMoreContacts error:", e);
    } finally {
      setContactsLoadingMore(false);
    }
  }, [businessId, whatsappAccountId, q, contactsPage, contactsHasMore, loadingContacts, contactsLoadingMore]);

  const loadSessionForContact = useCallback(
    async (contactId) => {
      if (!businessId || !contactId) return null;

      for (const status of ["OPEN", "CLOSED"]) {
        const resp = await fetchSessions({ businessId, status, contactId });
        const session = (Array.isArray(resp) ? resp : resp?.data || [])[0];
        if (session) return session;
      }
      return null;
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
        setActiveSession(await loadSessionForContact(c.id));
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

  useEffect(() => {
    const contactId = activeContact?.id;
    if (!contactId || !whatsappAccountId || !businessId) return;

    socket.emit("inbox:joinChat", { businessId, whatsappAccountId, contactId });
    let alive = true;

    (async () => {
      try {
        setLoadingMsgs(true);
        const resp = await fetchMessages({
          contactId, whatsappAccountId, take: TAKE_MSGS, before: null,
        });
        if (!alive) return;

        const list = Array.isArray(resp) ? resp : resp?.data || [];
        const sorted = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        setMessages(sorted);
        oldestCursorRef.current = sorted[0]?.createdAt || null;
        setMsgsHasMore(list.length === TAKE_MSGS);
      } catch (e) {
        console.error("fetchMessages error:", e);
        if (alive) {
          setMessages([]);
          setMsgsHasMore(false);
        }
      } finally {
        if (alive) setLoadingMsgs(false);
      }
    })();

    return () => { alive = false; };
  }, [activeContact?.id, whatsappAccountId, businessId, socket]);

  const loadOlderMessages = useCallback(async () => {
    const contactId = activeContact?.id;
    const before = oldestCursorRef.current;
    if (!contactId || !whatsappAccountId || !before) return;
    if (loadingMsgs || msgsLoadingMore || !msgsHasMore) return;

    try {
      setMsgsLoadingMore(true);
      const resp = await fetchMessages({
        contactId, whatsappAccountId, take: TAKE_MSGS, before,
      });
      const list = Array.isArray(resp) ? resp : resp?.data || [];
      const sorted = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      oldestCursorRef.current = sorted[0]?.createdAt || before;

      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const next = [...sorted.filter((m) => !seen.has(m.id)), ...prev];
        return next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      });
      setMsgsHasMore(list.length === TAKE_MSGS);
    } catch (e) {
      console.error("loadOlderMessages error:", e);
    } finally {
      setMsgsLoadingMore(false);
    }
  }, [activeContact?.id, whatsappAccountId, loadingMsgs, msgsLoadingMore, msgsHasMore]);

  // SOCKET LISTENERS
  useEffect(() => {
    const onNew = async ({ message } = {}) => {
      if (!message?.id) return;

      // Dusre contact ka message (ya koi chat open nahi): sirf list update
      if (message.contactId !== activeContact?.id) {
        if (String(message.direction || "").toUpperCase() === "INBOUND") {
          setContacts((prev) =>
            prev.map((row) =>
              row?.contact?.id === message.contactId
                ? { ...row, unreadCount: Number(row.unreadCount || 0) + 1, lastMessage: message }
                : row
            )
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
        return next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      });

      try {
        setActiveSession(await loadSessionForContact(activeContact.id));
      } catch (e) {
        console.error("session refresh error:", e);
      }
    };

    const onStatus = ({ messageId, status } = {}) => {
      if (!messageId) return;
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status } : m)));
    };

    const onPresence = ({ contactId, isOnline, lastSeen } = {}) => {
      if (!contactId) return;
      setPresenceMap((prev) => ({
        ...prev,
        [contactId]: { isOnline: !!isOnline, lastSeen: lastSeen || prev[contactId]?.lastSeen },
      }));
    };

    const onTyping = ({ contactId, isTyping } = {}) => {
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
      const text = String(content || "").trim();
      if (!contactId || !text) return;
      if (String(activeSession?.status || "OPEN").toUpperCase() === "CLOSED") return;

      setSending(true);
      const tempId = "tmp_" + Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: tempId, direction: "OUTBOUND", content: text, status: "SENT",
          contactId, whatsappAccountId, createdAt: new Date().toISOString(),
        },
      ]);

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
        businessId, whatsappAccountId, contactId, isTyping: !!isTyping,
      });
    },
    [socket, businessId, whatsappAccountId, activeContact?.id]
  );

  const runSessionAction = useCallback(
    async (action) => {
      if (!activeSession?.id) return;
      try {
        setSessionBusy(true);
        setActiveSession(await action(activeSession.id));
      } catch (e) {
        console.error("session action error:", e);
      } finally {
        setSessionBusy(false);
      }
    },
    [activeSession?.id]
  );

  // Chat dusre agent ko gayi: list se hatao aur khuli ho to band karo
  const removeChat = useCallback(
    (contactId) => {
      setContacts((prev) => prev.filter((r) => r?.contact?.id !== contactId));
      if (activeContact?.id === contactId) onBackToContacts();
    },
    [activeContact?.id, onBackToContacts]
  );

  const handleAssignAgent = (agentId) =>
    runSessionAction(async (sessionId) => {
      const updated = await assignSessionAgent({ sessionId, agentId });
      if (isAgent && agentId && agentId !== auth.user?.id) {
        removeChat(activeContact.id);
        return null;
      }
      return updated;
    });

  // Backend ye event bheje to dono agents ki list bina refresh update hogi
  useEffect(() => {
    const onAssigned = ({ contactId, agentId } = {}) => {
      if (isAgent && agentId !== auth.user?.id) removeChat(contactId);
      else setReloadKey((k) => k + 1);
    };

    socket.on("inbox:session:assigned", onAssigned);
    return () => socket.off("inbox:session:assigned", onAssigned);
  }, [socket, isAgent, auth, removeChat]);
  const handleCloseSession = () =>
    runSessionAction((sessionId) => closeSession({ sessionId }));
  const handleReopenSession = () => runSessionAction((id) => reopenSession(id));

  // ───────── Setup screen ─────────
  if (!businessId || !whatsappAccountId) {
    const noBusinesses = !loadingBusinesses && businesses.length === 0;
    const label = { fontSize: 12, color: "#334155", marginBottom: 6, fontWeight: 800 };
    const hint = { marginTop: 6, fontSize: 12, color: "#94a3b8" };
    const field = {
      width: "100%", height: 46, borderRadius: 12, border: "1px solid #e2e8f0",
      padding: "0 12px", background: "#fff", outline: "none", boxSizing: "border-box",
    };
    const button = {
      height: 38, padding: "0 14px", borderRadius: 12, border: "1px solid #e2e8f0",
      background: "#fff", cursor: "pointer", fontWeight: 800,
    };

    return (
      <div style={{ minHeight: "100vh", padding: 18, display: "flex", justifyContent: "center", alignItems: "center", background: "#f8fafc" }}>
        <div style={{ width: "100%", maxWidth: 980 }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>Inbox</div>
          <div style={{ fontSize: 13, color: "#64748b", margin: "3px 0 16px" }}>
            Choose a business and WhatsApp account to load conversations.
          </div>

          <div style={{ borderRadius: 20, background: "#fff", border: "1px solid #e2e8f0", boxShadow: "0 18px 50px rgba(15,23,42,0.10)", padding: 18 }}>
            {noBusinesses && (
              <div style={{ borderRadius: 16, border: "1px solid #fde68a", background: "#fffbeb", padding: 16, marginBottom: 16 }}>
                <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 14 }}>
                  No businesses found
                </div>
                <div style={{ color: "#475569", fontSize: 13, marginTop: 6 }}>
                  {canCreateBusiness
                    ? "You don't have any verified business yet."
                    : "Business data nahi mila. Logout karke dobara login karo, ya admin se contact karo."}
                </div>
                <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button onClick={() => setBusinessQ("")} style={button}>
                    Clear search
                  </button>
                  {canCreateBusiness && (
                    <button
                      onClick={() => (window.location.href = "/business")}
                      style={{ ...button, border: 0, background: "#16a34a", color: "#fff" }}
                    >
                      Create Business
                    </button>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, alignItems: "start" }}>
              <div>
                <div style={label}>Business *</div>
                <input
                  value={businessQ}
                  onChange={(e) => setBusinessQ(e.target.value)}
                  placeholder="Search business..."
                  style={{ ...field, marginBottom: 10 }}
                />
                <select
                  value={businessId}
                  onChange={(e) =>
                    setSelectedBusiness(businesses.find((b) => b.id === e.target.value) || null)
                  }
                  disabled={noBusinesses}
                  style={field}
                >
                  <option value="">
                    {loadingBusinesses ? "Loading businesses..." : "Select Business"}
                  </option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <div style={label}>WhatsApp Account *</div>
                <select
                  value={selectedWaAccountId}
                  onChange={(e) => setSelectedWaAccountId(e.target.value)}
                  disabled={!businessId || waLoading}
                  style={field}
                >
                  <option value="">
                    {!businessId
                      ? "Select a business first"
                      : waLoading
                      ? "Loading WhatsApp accounts..."
                      : activeAccounts.length
                      ? "Select an active WhatsApp Account"
                      : "No active WhatsApp accounts"}
                  </option>
                  {waAccounts.map((w) => (
                    <option key={w.id} value={w.id} disabled={!w.isActive}>
                      {w.phoneNumber || w.phone_number || w.number || w.wabaId || w.id}
                      {!w.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
                {businessId && !waLoading && activeAccounts.length === 0 && (
                  <div style={{ ...hint, color: "#ef4444", fontWeight: 800 }}>
                    No active WhatsApp accounts found for this business.
                  </div>
                )}
              </div>
            </div>

            <div style={{ ...hint, marginTop: 16 }}>
              Business → active WhatsApp (auto if only one) → chats appear.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ───────── Chat UI ─────────
  const contactsProps = {
    q,
    setQ,
    contacts,
    activeContactId: activeContact?.id || null,
    onPickContact,
    loading: loadingContacts,
    loadingMore: contactsLoadingMore,
    hasMore: contactsHasMore,
    onLoadMore: loadMoreContacts,
  };

  const chatProps = {
    activeContact,
    messages,
    loading: loadingMsgs,
    onSend,
    sending,
    onLoadOlder: loadOlderMessages,
    loadingOlder: msgsLoadingMore,
    hasMoreOlder: msgsHasMore,
    activeSession,
    agents,
    onAssignAgent: handleAssignAgent,
    onCloseSession: handleCloseSession,
    onReopenSession: handleReopenSession,
    sessionBusy: sessionBusy || loadingAgents,
    presence: activeContact?.id ? presenceMap[activeContact.id] : null,
    isTyping: activeContact?.id ? !!typingMap[activeContact.id] : false,
    onTyping: handleTypingEmit,
  };

  if (isMobile) {
    return (
      <div style={{ height: "93vh", background: "#f1f5f9" }}>
        {activeContact?.id ? (
          <ChatPanel {...chatProps} isMobile onBack={onBackToContacts} />
        ) : (
          <ContactsPanel {...contactsProps} title="Inbox" />
        )}
      </div>
    );
  }

  return (
    <InboxShell
      left={<ContactsPanel {...contactsProps} />}
      right={<ChatPanel {...chatProps} isMobile={false} />}
    />
  );
}