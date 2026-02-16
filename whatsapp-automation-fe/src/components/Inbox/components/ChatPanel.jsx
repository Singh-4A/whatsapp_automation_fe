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
}) {
  const [text, setText] = useState("");
  const bodyRef = useRef(null);

  const canChat = !!activeContact?.id;

  // ✅ keep scroll position when prepending older messages
  const prevScrollHeightRef = useRef(0);
  const pendingRestoreRef = useRef(false);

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
      // save before prepend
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
      // keep user position
      el.scrollTop = delta + el.scrollTop;
      pendingRestoreRef.current = false;
      return;
    }

    // normal: if new message comes and user near bottom => stick bottom
    const nearBottom = el.scrollHeight - (el.scrollTop + el.clientHeight) < 120;
    if (nearBottom) scrollToBottom(false);
  }, [messages?.length, scrollToBottom]);

  const headerSub = useMemo(() => {
    const phone = activeContact?.phone || "";
    return phone ? phone : "";
  }, [activeContact?.phone]);

  const handleSend = async () => {
    const content = text.trim();
    if (!content || !canChat || sending) return;
    setText("");
    await onSend?.(content);
    setTimeout(() => scrollToBottom(true), 50);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!activeContact?.id) {
    return (
      <div className="wa-empty">
        <div className="wa-empty-card">
          <div className="wa-empty-title">Select a chat</div>
          <div className="wa-empty-sub">
            Left side se contact select karo to messages dikh jayenge.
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
            <div className="wa-sub">{headerSub}</div>
          </div>
        </div>

        <div className="wa-h-right">
          <div className="wa-search-wrap">
            <input className="wa-search" placeholder="Search in chat" disabled />
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="wa-body" ref={bodyRef} onScroll={onBodyScroll}>
        <div className="wa-bg" aria-hidden="true" />

        <div className="wa-body-inner">
          {/* ✅ top loader for older */}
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
        <div className="wa-input-wrap">
          <textarea
            className="wa-input"
            placeholder="Type a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            disabled={sending}
          />
        </div>
        <button className="wa-send" onClick={handleSend} disabled={sending}>
          {sending ? "Sending…" : "Send"}
        </button>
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
