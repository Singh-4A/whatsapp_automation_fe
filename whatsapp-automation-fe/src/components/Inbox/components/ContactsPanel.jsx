import React, { useMemo, useCallback } from "react";
import "./ContactsPanel.css";

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function labelForDate(dt) {
  if (!dt) return "Earlier";
  const now = new Date();
  const d = new Date(dt);
  if (isNaN(d.getTime())) return "Earlier";

  const today = startOfDay(now);
  const that = startOfDay(d);

  const diffDays = Math.round((today - that) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return "Earlier";
}

function formatTime(dt) {
  // ✅ IMPORTANT: prevent epoch time showing as 05:30 AM
  if (!dt) return "";

  const d = new Date(dt);
  if (isNaN(d.getTime())) return "";

  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}


export default function ContactsPanel({
  q,
  setQ,
  contacts,
  activeContactId,
  onPickContact,
  loading,
  loadingMore,
  hasMore,
  onLoadMore,
}) {
  // ✅ normalize rows (your API returns row.contact + row.lastMessage + unreadCount)
  const rows = useMemo(() => {
    const map = new Map();
    for (const r of contacts || []) {
      const id = r?.contact?.id;
      if (!id) continue;
      map.set(id, r);
    }
    return Array.from(map.values());
  }, [contacts]);


  const grouped = useMemo(() => {
    const buckets = { Today: [], Yesterday: [], Earlier: [] };

    for (const row of rows) {
      const msgDate =
        row?.lastMessage?.createdAt ||
        row?.lastMessageAt ||
        row?.updatedAt ||
        row?.createdAt ||
        null;

      const label = labelForDate(msgDate);
      if (!buckets[label]) buckets[label] = [];
      buckets[label].push({ ...row, __msgDate: msgDate });
    }

    // sort each bucket by latest first
    Object.keys(buckets).forEach((k) => {
      buckets[k].sort((a, b) => {
        const ta = a.__msgDate ? new Date(a.__msgDate).getTime() : -Infinity;
        const tb = b.__msgDate ? new Date(b.__msgDate).getTime() : -Infinity;
        return tb - ta; // latest first, no-date last
      });
    });

    return buckets;
  }, [rows]);

  const handleScroll = useCallback(
    (e) => {
      const el = e.currentTarget;
      if (!hasMore || loadingMore || loading) return;

      // near bottom => load more
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
        onLoadMore?.();
      }
    },
    [hasMore, loadingMore, loading, onLoadMore]
  );

  const renderRow = (row) => {
    const c = row?.contact || {};
    const isActive = c?.id && c.id === activeContactId;
    const name = c?.name || c?.phone || "Unknown";
    const phone = c?.phone || "";
    const unread = Number(row?.unreadCount || 0); // ✅ FIXED
    const last = row?.lastMessage?.content || "";
    const time = formatTime(row?.lastMessage?.createdAt);
    return (
      <button
        key={`${c?.id || phone}`}
        className={`cp-row ${isActive ? "active" : ""}`}
        onClick={() => onPickContact?.(c)}
        type="button"
      >
        <div className="cp-avatar">
          {(name || "U").slice(0, 1).toUpperCase()}
        </div>

        <div className="cp-mid">
          <div className="cp-top">
            <div className="cp-name">{name}</div>
            <div className="cp-time">{time}</div>
          </div>

          <div className="cp-sub">
            <div className="cp-last">{last ? last : phone}</div>
            {unread > 0 ? <div className="cp-unread">{unread}</div> : null}
          </div>
        </div>
      </button>
    );
  };

  const renderSection = (title) => {
    const list = grouped[title] || [];
    if (!list.length) return null;

    return (
      <div className="cp-section" key={title}>
        <div className="cp-section-title">{title}</div>
        <div className="cp-list">{list.map(renderRow)}</div>
      </div>
    );
  };

  return (
    <div className="cp">
      <div className="cp-header">
        <div className="cp-title">Inbox</div>
        <div className="cp-subtitle">Contacts & recent chats</div>

        <div className="cp-search-wrap">
          <input
            className="cp-search"
            value={q || ""}
            onChange={(e) => setQ?.(e.target.value)}
            placeholder="Search name / phone"
          />
        </div>
      </div>

      <div className="cp-body" onScroll={handleScroll}>
        {loading ? (
          <div className="cp-empty">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="cp-empty">No contacts found</div>
        ) : (
          <>
            {renderSection("Today")}
            {renderSection("Yesterday")}
            {renderSection("Earlier")}

            {hasMore ? (
              <div className="cp-more">
                {loadingMore ? "Loading more…" : "Scroll to load more"}
              </div>
            ) : (
              <div className="cp-more muted">No more contacts</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
