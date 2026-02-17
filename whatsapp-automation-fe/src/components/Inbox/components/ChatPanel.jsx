import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./InboxChat.css";

export default function ChatPanel({
  activeContact,
  messages,
  loading,
  onSend,
  sending,

  onLoadOlder,
  loadingOlder,
  hasMoreOlder,

  activeSession,
  agents = [],
  onAssignAgent,
  onCloseSession,
  onReopenSession,
  sessionBusy,

  presence,
  isTyping,
  onTyping,

  // ✅ ADDED
  isMobile = false,
  onBack,
}) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const bodyRef = useRef(null);

  const canChat = !!activeContact?.id;

  const prevScrollHeightRef = useRef(0);
  const pendingRestoreRef = useRef(false);

  const typingTimerRef = useRef(null);
  const typingSentRef = useRef(false);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = bodyRef.current;
    if (!el) return;
    const top = el.scrollHeight;
    if (smooth) el.scrollTo({ top, behavior: "smooth" });
    else el.scrollTop = top;
  }, []);

  useEffect(() => {
    if (!activeContact?.id) return;
    setTimeout(() => scrollToBottom(false), 50);
  }, [activeContact?.id, scrollToBottom]);

  const onBodyScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;

    if (el.scrollTop <= 60 && hasMoreOlder && !loadingOlder && !loading) {
      prevScrollHeightRef.current = el.scrollHeight;
      pendingRestoreRef.current = true;
      onLoadOlder?.();
    }
  }, [hasMoreOlder, loadingOlder, loading, onLoadOlder]);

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
    const name =
      activeSession?.assignedAgent?.user?.name ||
      activeSession?.assignedAgent?.displayName ||
      "";
    return name ? `Handled by ${name}` : "";
  }, [activeSession]);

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

  const headerSub = useMemo(() => {
    if (isTyping) return "Typing…";
    if (presence?.isOnline) return "Online";
    if (lastSeenLabel) return `Last seen ${lastSeenLabel}`;
    return activeContact?.phone || "";
  }, [isTyping, presence?.isOnline, lastSeenLabel, activeContact?.phone]);

  const stopTypingNow = useCallback(() => {
    if (!onTyping) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;

    if (typingSentRef.current) {
      typingSentRef.current = false;
      onTyping(false);
    }
  }, [onTyping]);

  useEffect(() => {
    typingSentRef.current = false;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;
  }, [activeContact?.id, activeSession?.id]);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages || [];
    return (messages || []).filter((m) =>
      String(m.content || "").toLowerCase().includes(q)
    );
  }, [messages, search]);

  const handleSend = async () => {
    const content = text.trim();
    if (!content || !canChat || sending || isClosed) return;

    setText("");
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
    if (!activeSession?.id || isClosed) return;

    if (onAssignAgent?.length >= 2) {
      await onAssignAgent(activeSession.id, agentId);
    } else {
      await onAssignAgent?.(agentId);
    }
  };

  const handleClose = () => {
    if (!activeSession?.id || isClosed) return;
    if (onCloseSession?.length >= 1) onCloseSession(activeSession.id);
    else onCloseSession?.();
  };

  const handleReopen = () => {
    if (!activeSession?.id || !isClosed) return;
    if (onReopenSession?.length >= 1) onReopenSession(activeSession.id);
    else onReopenSession?.();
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
      {/* ✅ HEADER */}
      <div className="wa-header">
        <div className="wa-h-left" style={{ gap: 10 }}>
          {/* ✅ Mobile back */}
          {isMobile ? (
            <button
              type="button"
              onClick={onBack}
              style={{
                height: 34,
                padding: "0 10px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#fff",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ← Back
            </button>
          ) : null}

          <div className="wa-avatar">
            {(activeContact?.name || "U").slice(0, 1).toUpperCase()}
          </div>

          <div className="wa-h-meta">
            <div className="wa-name">{activeContact?.name || "Unknown"}</div>
            <div className="wa-sub">{headerSub}</div>
          </div>
        </div>

        {/* ✅ RIGHT CONTROLS (desktop full, mobile minimal) */}
        <div className="wa-h-right" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {!isMobile && handledByLabel ? (
            <span
              style={{
                fontSize: 12,
                padding: "6px 10px",
                borderRadius: 999,
                background: "#f1f5f9",
                color: "#0f172a",
                whiteSpace: "nowrap",
              }}
            >
              {handledByLabel}
            </span>
          ) : null}

          {!isMobile ? (
            <>
              <select
                value={activeSession?.assignedAgentId || ""}
                onChange={onChangeAgent}
                disabled={!activeSession?.id || isClosed || sessionBusy}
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

              <button
                onClick={handleClose}
                disabled={!activeSession?.id || isClosed || sessionBusy}
                style={{
                  height: 34,
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  padding: "0 12px",
                  background: isClosed ? "#f8fafc" : "#fff",
                  cursor:
                    !activeSession?.id || isClosed || sessionBusy ? "not-allowed" : "pointer",
                }}
              >
                Close
              </button>

              <button
                onClick={handleReopen}
                disabled={!activeSession?.id || !isClosed || sessionBusy}
                style={{
                  height: 34,
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  padding: "0 12px",
                  background: !isClosed ? "#f8fafc" : "#fff",
                  cursor:
                    !activeSession?.id || !isClosed || sessionBusy ? "not-allowed" : "pointer",
                }}
              >
                Reopen
              </button>
            </>
          ) : (
            // ✅ Mobile: just show small session status chip
            <span
              style={{
                fontSize: 12,
                padding: "6px 10px",
                borderRadius: 999,
                background: isClosed ? "#fff7ed" : "#ecfdf5",
                border: `1px solid ${isClosed ? "#fed7aa" : "#bbf7d0"}`,
                color: isClosed ? "#9a3412" : "#065f46",
                fontWeight: 800,
                whiteSpace: "nowrap",
              }}
            >
              {isClosed ? "Closed" : "Open"}
            </span>
          )}

          {/* Search */}
          <div className="wa-search-wrap">
            <input
              className="wa-search"
              placeholder="Search in chat"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ✅ BODY */}
      <div className="wa-body" ref={bodyRef} onScroll={onBodyScroll}>
        <div className="wa-bg" aria-hidden="true" />
        <div className="wa-body-inner">
          {hasMoreOlder ? (
            <div style={{ textAlign: "center", padding: "6px 0", color: "#64748b", fontSize: 12 }}>
              {loadingOlder ? "Loading older..." : "Scroll up to load older"}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "6px 0", color: "#94a3b8", fontSize: 12 }}>
              No more messages
            </div>
          )}

          {loading ? (
            <div className="wa-loading">Loading messages…</div>
          ) : (filteredMessages || []).length === 0 ? (
            <div className="wa-nomsg">{search.trim() ? "No match found" : "No messages yet"}</div>
          ) : (
            (filteredMessages || []).map((m, i) => <Bubble key={m.id || `${m.createdAt}_${i}`} m={m} />)
          )}
        </div>
      </div>

      {/* ✅ FOOTER */}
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
                disabled={sending || sessionBusy}
              />
            </div>
            <button className="wa-send" onClick={handleSend} disabled={sending || sessionBusy}>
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
      return new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
  const cls = type === "read" ? "wa-ticks wa-ticks-blue" : "wa-ticks wa-ticks-gray";
  return <span className={cls}>{isDouble ? "✓✓" : "✓"}</span>;
}
