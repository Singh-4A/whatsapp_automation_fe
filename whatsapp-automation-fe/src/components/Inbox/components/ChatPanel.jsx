import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./InboxChat.css";

export default function ChatPanel({
  activeContact,
  messages,
  loading,
  onSend,
  sending,

  // ✅ pagination
  onLoadOlder,
  loadingOlder,
  hasMoreOlder,

  // ✅ session + agent controls
  activeSession, // { id, status, assignedAgentId, handledByText, assignedAgent?:{user:{name}} }
  agents = [],
  onAssignAgent,
  onCloseSession,
  onReopenSession,

  // ✅ NEW: presence + typing
  presence, // { isOnline: boolean, lastSeen?: string|Date }
  isTyping, // boolean (other user typing)
  onTyping, // (isTyping:boolean) => void (emit to socket)
}) {
  const [text, setText] = useState("");
  const bodyRef = useRef(null);

  const canChat = !!activeContact?.id;

  // ✅ keep scroll position when prepending older messages
  const prevScrollHeightRef = useRef(0);
  const pendingRestoreRef = useRef(false);

  // ✅ typing control refs
  const typingTimerRef = useRef(null);
  const typingSentRef = useRef(false);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = bodyRef.current;
    if (!el) return;
    const top = el.scrollHeight;
    if (smooth) el.scrollTo({ top, behavior: "smooth" });
    else el.scrollTop = top;
  }, []);

  // auto scroll bottom when active chat changes (first load)
  useEffect(() => {
    if (!activeContact?.id) return;
    setTimeout(() => scrollToBottom(false), 50);
  }, [activeContact?.id, scrollToBottom]);

  // detect top scroll => load older
  const onBodyScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;

    if (el.scrollTop <= 60 && hasMoreOlder && !loadingOlder && !loading) {
      prevScrollHeightRef.current = el.scrollHeight;
      pendingRestoreRef.current = true;
      onLoadOlder?.();
    }
  }, [hasMoreOlder, loadingOlder, loading, onLoadOlder]);

  // restore scroll after older messages appended (to avoid jump)
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;

    if (pendingRestoreRef.current) {
      const oldH = prevScrollHeightRef.current;
      const newH = el.scrollHeight;
      const delta = newH - oldH;
      el.scrollTop = delta + el.scrollTop;
      pendingRestoreRef.current = false;
      return;
    }

    const nearBottom = el.scrollHeight - (el.scrollTop + el.clientHeight) < 120;
    if (nearBottom) scrollToBottom(false);
  }, [messages?.length, scrollToBottom]);

  const sessionStatus = String(activeSession?.status || "OPEN").toUpperCase();
  const isClosed = sessionStatus === "CLOSED";

  const handledByLabel = useMemo(() => {
    if (activeSession?.handledByText) return activeSession.handledByText;

    const name =
      activeSession?.assignedAgent?.user?.name ||
      activeSession?.assignedAgent?.displayName ||
      "";

    return name ? `Handled by ${name}` : "";
  }, [activeSession]);

  // ✅ Format last seen
  const lastSeenLabel = useMemo(() => {
    const ls = presence?.lastSeen;
    if (!ls) return "";
    try {
      const d = typeof ls === "string" ? new Date(ls) : ls;
      if (!d || isNaN(d.getTime())) return "";
      return d.toLocaleString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  }, [presence?.lastSeen]);

  // ✅ Header subline: Typing > Online > Last seen > Phone
  const headerSub = useMemo(() => {
    if (isTyping) return "Typing…";
    if (presence?.isOnline) return "Online";
    if (lastSeenLabel) return `Last seen ${lastSeenLabel}`;
    const phone = activeContact?.phone || "";
    return phone ? phone : "";
  }, [
    isTyping,
    presence?.isOnline,
    lastSeenLabel,
    activeContact?.phone,
  ]);

  const stopTypingNow = useCallback(() => {
    if (!onTyping) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;

    if (typingSentRef.current) {
      typingSentRef.current = false;
      onTyping(false);
    }
  }, [onTyping]);

  // ✅ reset typing when switching contact/session
  useEffect(() => {
    typingSentRef.current = false;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;
  }, [activeContact?.id, activeSession?.id]);

  const handleSend = async () => {
    const content = text.trim();
    if (!content || !canChat || sending || isClosed) return;

    setText("");

    // ✅ stop typing immediately on send
    stopTypingNow();

    await onSend?.(content);
    setTimeout(() => scrollToBottom(true), 50);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const onChangeAgent = async (e) => {
    const agentId = e.target.value || "";
    if (!agentId || !activeSession?.id || isClosed) return;
    await onAssignAgent?.(agentId);
  };

  const onClickClose = async () => {
    if (!activeSession?.id || isClosed) return;
    await onCloseSession?.();
  };

  const onClickReopen = async () => {
    if (!activeSession?.id || !isClosed) return;
    await onReopenSession?.();
  };

  if (!activeContact?.id) {
    return (
      <div className="wa-empty">
        <div className="wa-empty-card">
          <div className="wa-empty-title">Select a chat</div>
          <div className="wa-empty-sub">
            Select a contact from the left side to view the messages.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wa-chat">
      {/* HEADER */}
      <div className="wa-header">
        <div className="wa-h-left">
          <div className="wa-avatar">
            {(activeContact?.name || "U").slice(0, 1).toUpperCase()}
          </div>
          <div className="wa-h-meta">
            <div className="wa-name">{activeContact?.name || "Unknown"}</div>

            {/* ✅ NOW shows: Typing… / Online / Last seen / Phone */}
            <div className="wa-sub">{headerSub}</div>
          </div>
        </div>

        {/* RIGHT HEADER */}
        <div
          className="wa-h-right"
          style={{ display: "flex", alignItems: "center", gap: 10 }}
        >
          {handledByLabel ? (
            <span
              className="wa-handled"
              style={{
                fontSize: 12,
                padding: "6px 10px",
                borderRadius: 999,
                background: "#f1f5f9",
                color: "#0f172a",
                whiteSpace: "nowrap",
              }}
              title={handledByLabel}
            >
              {handledByLabel}
            </span>
          ) : null}

          {/* Agent dropdown */}
          <select
            value={activeSession?.assignedAgentId || ""}
            onChange={onChangeAgent}
            disabled={!activeSession?.id || isClosed}
            style={{
              height: 34,
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: "0 10px",
              background: isClosed ? "#f8fafc" : "#fff",
              minWidth: 170,
            }}
          >
            <option value="">Unassigned</option>
            {(agents || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.user?.name || a.displayName || "Agent"}
              </option>
            ))}
          </select>

          {/* Close / Reopen */}
          <button
            onClick={onClickClose}
            disabled={!activeSession?.id || isClosed}
            style={{
              height: 34,
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: "0 12px",
              background: isClosed ? "#f8fafc" : "#fff",
              cursor: isClosed ? "not-allowed" : "pointer",
            }}
          >
            Close
          </button>

          <button
            onClick={onClickReopen}
            disabled={!activeSession?.id || !isClosed}
            style={{
              height: 34,
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: "0 12px",
              background: !isClosed ? "#f8fafc" : "#fff",
              cursor: !isClosed ? "not-allowed" : "pointer",
            }}
          >
            Reopen
          </button>

          <div className="wa-search-wrap">
            <input className="wa-search" placeholder="Search in chat" disabled />
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="wa-body" ref={bodyRef} onScroll={onBodyScroll}>
        <div className="wa-bg" aria-hidden="true" />

        <div className="wa-body-inner">
          {hasMoreOlder ? (
            <div
              style={{
                textAlign: "center",
                padding: "6px 0",
                color: "#64748b",
                fontSize: 12,
              }}
            >
              {loadingOlder ? "Loading older..." : "Scroll up to load older"}
            </div>
          ) : (
            <div
              style={{
                textAlign: "center",
                padding: "6px 0",
                color: "#94a3b8",
                fontSize: 12,
              }}
            >
              No more messages
            </div>
          )}

          {loading ? (
            <div className="wa-loading">Loading messages…</div>
          ) : (messages || []).length === 0 ? (
            <div className="wa-nomsg">No messages yet</div>
          ) : (
            (messages || []).map((m, i) => (
              <Bubble key={m.id || `${m.createdAt}_${i}`} m={m} />
            ))
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="wa-footer">
        {isClosed ? (
          <div
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 12,
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              color: "#9a3412",
              fontSize: 13,
            }}
          >
            This conversation is closed. Reopen to send messages.
          </div>
        ) : (
          <>
            <div className="wa-input-wrap">
              <textarea
                className="wa-input"
                placeholder="Type a message"
                value={text}
                onChange={(e) => {
                  const v = e.target.value;
                  setText(v);

                  // ✅ emit typing from agent (self typing)
                  if (!onTyping) return;

                  if (!typingSentRef.current) {
                    typingSentRef.current = true;
                    onTyping(true);
                  }

                  if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
                  typingTimerRef.current = setTimeout(() => {
                    typingSentRef.current = false;
                    onTyping(false);
                  }, 900);
                }}
                onKeyDown={onKeyDown}
                rows={1}
                disabled={sending}
              />
            </div>
            <button
              className="wa-send"
              onClick={handleSend}
              disabled={sending}
            >
              {sending ? "Sending…" : "Send"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Bubble({ m }) {
  const isOut = String(m.direction || "").toUpperCase() === "OUTBOUND";

  const time = (() => {
    try {
      return new Date(m.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  })();

  const statusRaw = String(m.status || "").toUpperCase();

  const tickType = (() => {
    if (!isOut) return "none";
    if (statusRaw === "FAILED") return "failed";
    if (statusRaw === "READ" || statusRaw === "SEEN") return "read";
    if (statusRaw === "DELIVERED") return "delivered";
    if (statusRaw === "SENT") return "sent";
    return "sent";
  })();

  return (
    <div className={`wa-row ${isOut ? "out" : "in"}`}>
      <div className={`wa-bubble ${isOut ? "out" : "in"}`}>
        <div className="wa-text">{m.content}</div>
        <div className="wa-meta">
          <span className="wa-time">{time}</span>
          {isOut ? <Ticks type={tickType} /> : null}
        </div>
      </div>
    </div>
  );
}

function Ticks({ type }) {
  if (type === "none") return null;
  if (type === "failed") return <span className="wa-failed">Failed</span>;

  const isDouble = type === "delivered" || type === "read";
  const cls =
    type === "read" ? "wa-ticks wa-ticks-blue" : "wa-ticks wa-ticks-gray";

  return <span className={cls}>{isDouble ? "✓✓" : "✓"}</span>;
}
