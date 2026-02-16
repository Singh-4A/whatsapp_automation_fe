import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  fetchContacts,
  fetchMessages,
  sendMessageApi,

  // ✅ NEW APIs
  fetchBusinessAgents,
  fetchSessions,
  assignSessionAgent,
  closeSession,
  reopenSession,
} from "../Inbox/services/inboxApi";

import InboxShell from "./components/InboxShell";
import ChatPanel from "./components/ChatPanel";
import ContactsPanel from "./components/ContactsPanel";
import { getSocket } from "./services/socket";

export default function InboxPage() {
  const businessId =
    localStorage.getItem("businessId") ||
    "1c29d1d7-bd96-4cb5-ae6a-68ed66a7aa4f";

  const whatsappAccountId =
    localStorage.getItem("whatsappAccountId") ||
    "f26d7231-29b6-4e9f-92d7-5adbeb2a05a1";

  const socket = useMemo(() => getSocket(), []);

  const [q, setQ] = useState("");

  // ---------------- CONTACTS PAGINATION ----------------
  const TAKE_CONTACTS = 20;
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactsLoadingMore, setContactsLoadingMore] = useState(false);
  const [contactsHasMore, setContactsHasMore] = useState(true);
  const [contactsPage, setContactsPage] = useState(1);

  const [activeContact, setActiveContact] = useState(null);

  // ---------------- MESSAGES PAGINATION ----------------
  const TAKE_MSGS = 20;
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgsLoadingMore, setMsgsLoadingMore] = useState(false);
  const [msgsHasMore, setMsgsHasMore] = useState(true);

  // cursor for older messages (we use oldest message createdAt)
  const oldestCursorRef = useRef(null);

  const [sending, setSending] = useState(false);

  // ✅ NEW: Agents + Session state
  const [agents, setAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(false);

  const [activeSession, setActiveSession] = useState(null);
  const [sessionBusy, setSessionBusy] = useState(false);

  // ✅ NEW: Presence + Typing maps (per contact)
  // presenceMap[contactId] = { isOnline: boolean, lastSeen?: string|Date }
  const [presenceMap, setPresenceMap] = useState({});
  // typingMap[contactId] = true/false
  const [typingMap, setTypingMap] = useState({});

  // join global inbox room
  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;
    socket.emit("inbox:join", { businessId, whatsappAccountId });
  }, [socket, businessId, whatsappAccountId]);

  // ✅ load agents once (or when businessId changes)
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

    return () => {
      alive = false;
    };
  }, [businessId]);

  // reset contacts pagination on search change
  useEffect(() => {
    setContacts([]);
    setContactsPage(1);
    setContactsHasMore(true);
  }, [q, businessId, whatsappAccountId]);

  // load contacts page 1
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

    return () => {
      alive = false;
    };
  }, [businessId, whatsappAccountId, q]);

  // load more contacts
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

  // ✅ helper: load active session for a contact
  const loadSessionForContact = useCallback(
    async (contactId) => {
      if (!businessId || !contactId) return null;

      // Try OPEN session first
      const open = await fetchSessions({
        businessId,
        status: "OPEN",
        contactId,
      });
      const openSession = (Array.isArray(open) ? open : open?.data || [])[0];
      if (openSession) return openSession;

      // else CLOSED latest
      const closed = await fetchSessions({
        businessId,
        status: "CLOSED",
        contactId,
      });
      const closedSession = (Array.isArray(closed) ? closed : closed?.data || [])[0];
      return closedSession || null;
    },
    [businessId]
  );

  // pick contact => reset messages paging + load latest 20
  const onPickContact = useCallback(
    async (c) => {
      setActiveContact(c);

      // ✅ reset unread in UI instantly
      setContacts((prev) =>
        prev.map((x) =>
          x?.contact?.id === c.id ? { ...x, unreadCount: 0 } : x
        )
      );

      // ✅ clear typing status for this contact (optional)
      setTypingMap((prev) => ({ ...prev, [c.id]: false }));

      // reset messages
      setMessages([]);
      setMsgsHasMore(true);
      oldestCursorRef.current = null;

      // ✅ load session for this contact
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

      // ✅ OPTIONAL: ask server for presence snapshot of this contact
      // if your backend supports it, keep it:
      socket.emit("inbox:presence:get", { businessId, contactId: c.id });
    },
    [loadSessionForContact, socket, businessId]
  );

  // load latest messages (page 1 for chat)
  useEffect(() => {
    const contactId = activeContact?.id;
    if (!contactId || !whatsappAccountId || !businessId) {
      setMessages([]);
      setMsgsHasMore(true);
      oldestCursorRef.current = null;
      return;
    }

    socket.emit("inbox:joinChat", {
      businessId,
      whatsappAccountId,
      contactId,
    });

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

        const oldest = sorted[0]?.createdAt || null;
        oldestCursorRef.current = oldest;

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

    return () => {
      alive = false;
    };
  }, [activeContact?.id, whatsappAccountId, businessId, socket]);

  // load older messages when user scrolls top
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
  }, [
    activeContact?.id,
    whatsappAccountId,
    TAKE_MSGS,
    loadingMsgs,
    msgsLoadingMore,
    msgsHasMore,
  ]);

  // ✅ NEW: realtime handlers (new message + status + presence + typing)
  useEffect(() => {
    const onNew = async ({ message } = {}) => {
      if (!message?.id) return;

      // if not current chat -> update unread/lastMessage
      if (activeContact?.id && message.contactId !== activeContact.id) {
        if (String(message.direction || "").toUpperCase() === "INBOUND") {
          setContacts((prev) =>
            prev.map((row) => {
              const cid = row?.contact?.id;
              if (!cid || cid !== message.contactId) return row;
              const cur = Number(row.unreadCount || 0);
              return { ...row, unreadCount: cur + 1, lastMessage: message };
            })
          );
        } else {
          setContacts((prev) =>
            prev.map((row) => {
              const cid = row?.contact?.id;
              if (!cid || cid !== message.contactId) return row;
              return { ...row, lastMessage: message };
            })
          );
        }
        return;
      }

      // active chat => add
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;

        const idx = prev.findIndex(
          (m) =>
            String(m.id || "").startsWith("tmp_") &&
            String(m.direction || "").toUpperCase() === "OUTBOUND" &&
            String(m.content || "").trim() === String(message.content || "").trim()
        );

        const next = [...prev];
        if (idx >= 0) next[idx] = message;
        else next.push(message);

        next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        return next;
      });

      setContacts((prev) =>
        prev.map((row) => {
          const cid = row?.contact?.id;
          if (!cid || cid !== message.contactId) return row;
          return { ...row, unreadCount: 0, lastMessage: message };
        })
      );

      // ✅ refresh session (if backend created/updated session)
      if (activeContact?.id) {
        try {
          const sess = await loadSessionForContact(activeContact.id);
          setActiveSession(sess);
        } catch (e) {
          console.error("refresh session error:", e);
        }
      }
    };

    const onStatus = ({ messageId, status, contactId } = {}) => {
      if (!messageId) return;

      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m))
      );

      if (contactId) {
        setContacts((prev) =>
          prev.map((row) => {
            const cid = row?.contact?.id;
            if (!cid || cid !== contactId) return row;
            if (!row.lastMessage || row.lastMessage.id !== messageId) return row;
            return { ...row, lastMessage: { ...row.lastMessage, status } };
          })
        );
      }
    };

    // ✅ Presence update
    // payload example: { contactId, isOnline, lastSeen }
    const onPresence = (payload = {}) => {
      const { contactId, isOnline, lastSeen } = payload || {};
      if (!contactId) return;

      setPresenceMap((prev) => ({
        ...prev,
        [contactId]: {
          isOnline: !!isOnline,
          lastSeen: lastSeen || prev?.[contactId]?.lastSeen || null,
        },
      }));
    };

    // ✅ Typing update (from other user)
    // payload example: { contactId, isTyping }
    const onTyping = (payload = {}) => {
      const { contactId, isTyping } = payload || {};
      if (!contactId) return;

      setTypingMap((prev) => ({ ...prev, [contactId]: !!isTyping }));
    };

    socket.on("inbox:message:new", onNew);
    socket.on("inbox:message:status", onStatus);

    // ✅ NEW
    socket.on("inbox:presence", onPresence);
    socket.on("inbox:typing", onTyping);

    return () => {
      socket.off("inbox:message:new", onNew);
      socket.off("inbox:message:status", onStatus);

      socket.off("inbox:presence", onPresence);
      socket.off("inbox:typing", onTyping);
    };
  }, [socket, activeContact?.id, loadSessionForContact]);

  // send message (REST API)
  const onSend = useCallback(
    async (content) => {
      const contactId = activeContact?.id;
      if (!contactId) return;

      const text = String(content || "").trim();
      if (!text) return;

      // ✅ block send when session closed
      const isClosed = String(activeSession?.status || "OPEN").toUpperCase() === "CLOSED";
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
        await sendMessageApi({
          whatsappAccountId,
          contactId,
          content: text,
        });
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

  // ✅ NEW: emit typing from agent (self typing)
  const handleTypingEmit = useCallback(
    (isTyping) => {
      const contactId = activeContact?.id;
      if (!contactId) return;

      // update local instantly (optional)
      // (we generally don't show "Typing..." for self, but safe)
      // setTypingMap(prev => ({...prev, [contactId]: !!isTyping}))

      socket.emit("inbox:typing", {
        businessId,
        whatsappAccountId,
        contactId,
        isTyping: !!isTyping,
      });
    },
    [socket, businessId, whatsappAccountId, activeContact?.id]
  );

  // ✅ NEW: assign agent handler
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

  // ✅ NEW: close session handler
  const handleCloseSession = useCallback(async () => {
    if (!activeSession?.id) return;
    try {
      setSessionBusy(true);
      const updated = await closeSession({
        sessionId: activeSession.id,
        closedByAgentId: activeSession.assignedAgentId || null,
      });
      setActiveSession(updated);
    } catch (e) {
      console.error("closeSession error:", e);
    } finally {
      setSessionBusy(false);
    }
  }, [activeSession?.id, activeSession?.assignedAgentId]);

  // ✅ NEW: reopen session handler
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

  if (!businessId || !whatsappAccountId) {
    return (
      <div style={{ padding: 24, color: "#0f172a", fontWeight: 700 }}>
        Please set <code>businessId</code> and <code>whatsappAccountId</code> in
        localStorage.
      </div>
    );
  }

  const activePresence = activeContact?.id ? presenceMap[activeContact.id] : null;
  const activeIsTyping = activeContact?.id ? !!typingMap[activeContact.id] : false;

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

          // ✅ Agent + Close/Reopen
          activeSession={activeSession}
          agents={agents}
          onAssignAgent={handleAssignAgent}
          onCloseSession={handleCloseSession}
          onReopenSession={handleReopenSession}
          sessionBusy={sessionBusy || loadingAgents}

          // ✅ NEW: Presence + Typing props
          presence={activePresence}
          isTyping={activeIsTyping}
          onTyping={handleTypingEmit}
        />
      }
    />
  );
}
