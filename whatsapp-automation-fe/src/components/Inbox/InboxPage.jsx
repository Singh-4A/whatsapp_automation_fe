import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  fetchContacts,
  fetchMessages,
  sendMessageApi,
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

  // join global inbox room
  useEffect(() => {
    if (!businessId || !whatsappAccountId) return;
    socket.emit("inbox:join", { businessId, whatsappAccountId });
  }, [socket, businessId, whatsappAccountId]);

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
        // avoid duplicates by contactId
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

  // pick contact => reset messages paging + load latest 20
  const onPickContact = useCallback((c) => {
    setActiveContact(c);

    // ✅ reset unread in UI instantly (if your data has unreadCount)
    setContacts((prev) =>
      prev.map((x) =>
        x?.contact?.id === c.id ? { ...x, unreadCount: 0 } : x
      )
    );

    // reset messages
    setMessages([]);
    setMsgsHasMore(true);
    oldestCursorRef.current = null;
  }, []);

  // load latest messages (page 1 for chat)
  useEffect(() => {
    const contactId = activeContact?.id;
    if (!contactId || !whatsappAccountId || !businessId) {
      setMessages([]);
      setMsgsHasMore(true);
      oldestCursorRef.current = null;
      return;
    }

    // join chat room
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
          before: null, // latest
        });

        if (!alive) return;

        const list = Array.isArray(resp) ? resp : resp?.data || [];
        const sorted = [...list].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        setMessages(sorted);

        // set oldest cursor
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

    const before = oldestCursorRef.current; // oldest message createdAt
    if (!before) return;

    try {
      setMsgsLoadingMore(true);

      const resp = await fetchMessages({
        contactId,
        whatsappAccountId,
        take: TAKE_MSGS,
        before, // older than oldest
      });

      const list = Array.isArray(resp) ? resp : resp?.data || [];
      if (!list.length) {
        setMsgsHasMore(false);
        return;
      }

      const sorted = [...list].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );

      // update cursor (new oldest)
      oldestCursorRef.current = sorted[0]?.createdAt || before;

      // prepend with dedupe by id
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

  // realtime handlers (new message + status)
  useEffect(() => {
    const onNew = ({ message } = {}) => {
      if (!message?.id) return;

      // only current chat (keep your behavior)
      if (activeContact?.id && message.contactId !== activeContact.id) {
        // for non-active chats, update unread + lastMessage if needed
        if (String(message.direction || "").toUpperCase() === "INBOUND") {
          setContacts((prev) =>
            prev.map((row) => {
              const cid = row?.contact?.id;
              if (!cid || cid !== message.contactId) return row;

              const cur = Number(row.unreadCount || 0);
              return {
                ...row,
                unreadCount: cur + 1,
                lastMessage: message,
              };
            })
          );
        } else {
          // outbound sent from other places? update last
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

      // active chat => add with dedupe
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;

        // replace optimistic tmp by same content (optional)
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

      // also update contact list lastMessage
      setContacts((prev) =>
        prev.map((row) => {
          const cid = row?.contact?.id;
          if (!cid || cid !== message.contactId) return row;
          return { ...row, unreadCount: 0, lastMessage: message };
        })
      );
    };

    const onStatus = ({ messageId, status, contactId } = {}) => {
      if (!messageId) return;

      // update message in active chat if it exists
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status } : m))
      );

      // optional update list last message status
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

    socket.on("inbox:message:new", onNew);
    socket.on("inbox:message:status", onStatus);

    return () => {
      socket.off("inbox:message:new", onNew);
      socket.off("inbox:message:status", onStatus);
    };
  }, [socket, activeContact?.id]);

  // send message (REST API)
  const onSend = useCallback(
    async (content) => {
      const contactId = activeContact?.id;
      if (!contactId) return;

      const text = String(content || "").trim();
      if (!text) return;

      setSending(true);

      const tempId = "tmp_" + Date.now();
      const optimistic = {
        id: tempId,
        direction: "OUTBOUND",
        content: text,
        status: "SENT", // since your enum doesn't include SENDING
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
        // server will emit inbox:message:new and replace temp (onNew logic)
      } catch (e) {
        console.error("sendMessageApi error:", e);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, status: "FAILED" } : m
          )
        );
      } finally {
        setSending(false);
      }
    },
    [activeContact?.id, whatsappAccountId]
  );

  if (!businessId || !whatsappAccountId) {
    return (
      <div style={{ padding: 24, color: "#0f172a", fontWeight: 700 }}>
        Please set <code>businessId</code> and <code>whatsappAccountId</code> in
        localStorage.
      </div>
    );
  }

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
          // ✅ pagination props
          onLoadOlder={loadOlderMessages}
          loadingOlder={msgsLoadingMore}
          hasMoreOlder={msgsHasMore}
        />
      }
    />
  );
}
