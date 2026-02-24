import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import "./InboxChat.css";
import { markContactAsRead } from "../services/inboxApi";
import Picker from '@emoji-mart/react';
import emojiData from '@emoji-mart/data';
import { getSocket } from "../services/socket";
import AgentNotificationListener from "./AgentNotificationListener";

/**
 * Expected message shape:
 * {
 *   id, direction: "INBOUND"|"OUTBOUND",
 *   content, status, createdAt,
 *   meta: {
 *     messageType: "TEMPLATE"|"MEDIA"|"TEXT",
 *     templateName?: string,
 *     header?: { type: "IMAGE"|"VIDEO"|"DOCUMENT", url: "https://..." },
 *     buttons?: [{ id, title, type?: "reply"|"url", url?: "" }],
 *     interactive?: { buttons?: [...] }
 *   }
 * }
 */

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

  // responsive
  isMobile = false,
  onBack,
  businessId
}) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const bodyRef = useRef(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // ---------- scroll control ----------
  const autoScrollEnabledRef = useRef(true); // user bottom ke paas ho to true
  const [showJumpBtn, setShowJumpBtn] = useState(false);
  const BOTTOM_THRESHOLD = 140;
  const audioRef = useRef(null);

  // ---------- attachment modal ----------
  const [attachOpen, setAttachOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [attachKind, setAttachKind] = useState("image"); // image|video|pdf
  const [selectedFile, setSelectedFile] = useState(null);
  const prevMsgCountRef = useRef(0);
  const prevContactRef = useRef(null);
  const socketRef = useRef(null);

  const textareaRef = useRef(null);
  const emojiWrapperRef = useRef(null);

  const canChat = !!activeContact?.id;

  const prevScrollHeightRef = useRef(0);
  const pendingRestoreRef = useRef(false);

  const typingTimerRef = useRef(null);
  const typingSentRef = useRef(false);

  const isNearBottom = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return true;
    const dist = el.scrollHeight - (el.scrollTop + el.clientHeight);
    return dist <= BOTTOM_THRESHOLD;
  }, []);

  const jumpToBottom = useCallback((smooth = true) => {
    const el = bodyRef.current;
    if (!el) return;
    const top = el.scrollHeight;
    el.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // initial open contact -> bottom
  useEffect(() => {
    if (!activeContact?.id) return;
    autoScrollEnabledRef.current = true;
    setShowJumpBtn(false);
    setTimeout(() => jumpToBottom(false), 50);
  }, [activeContact?.id, jumpToBottom]);

  // keep scroll stable on loading older msgs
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
  }, [messages?.length]);



  const isFirstLoadRef = useRef(true);

  // useEffect(() => {
  //   if (!messages || !activeContact?.id) return;

  //   const currentContact = activeContact.id;
  //   const prevContact = prevContactRef.current;

  //   const currentCount = messages.length;
  //   const prevCount = prevMsgCountRef.current;

  //   // ✅ First load → never play sound
  //   if (isFirstLoadRef.current) {
  //     isFirstLoadRef.current = false;
  //     prevMsgCountRef.current = currentCount;
  //     prevContactRef.current = currentContact;
  //     return;
  //   }

  //   // ✅ If contact changed → reset but no sound
  //   if (currentContact !== prevContact) {
  //     prevMsgCountRef.current = currentCount;
  //     prevContactRef.current = currentContact;
  //     return;
  //   }

  //   // ✅ Only when exactly one new message added
  //   if (currentCount > prevCount) {
  //     const newMessages = messages.slice(prevCount);

  //     const hasInbound = newMessages.some(
  //       (msg) => msg?.direction === "INBOUND"
  //     );

  //     if (hasInbound) {
  //       if (audioRef.current) {
  //         audioRef.current.currentTime = 0;
  //         audioRef.current.play().catch(() => { });
  //       }
  //     }
  //   }

  //   prevMsgCountRef.current = currentCount;
  //   prevContactRef.current = currentContact;

  // }, [messages, activeContact?.id]);


  useEffect(() => {
  const socket = getSocket();
  socketRef.current = socket;

  if (activeSession?.assignedAgentId) {
    const room = `agent:${activeSession.assignedAgentId}`;
    socket.emit("join", room);
    console.log("🟢 Joined room:", room);
  }

  return () => {
    // optional cleanup
  };
}, [activeSession?.assignedAgentId]);

  useEffect(() => {
    const socket = getSocket();

    const handleAgentRequest = (data) => {
      console.log("🚨 Agent Notification Received:", data);

      // 🔔 play sound
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => { });
      }

      // optional UI update
      alert("New customer wants to talk to agent!");
    };

    socket.on("agent:new_request", handleAgentRequest);

    return () => {
      socket.off("agent:new_request", handleAgentRequest);
    };
  }, []);

  useEffect(() => {
    if (!activeContact?.id) return;

    markContactAsRead({
      businessId,
      contactId: activeContact.id,
    });
  }, [activeContact?.id]);

  // auto scroll ONLY if user near bottom
  useEffect(() => {
    if (autoScrollEnabledRef.current) {
      setTimeout(() => jumpToBottom(false), 0);
    } else {
      // user upar hai -> show jump button
      setShowJumpBtn(true);
    }
  }, [messages?.length, jumpToBottom]);

  const onBodyScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;

    // load older when near top
    if (el.scrollTop <= 60 && hasMoreOlder && !loadingOlder && !loading) {
      prevScrollHeightRef.current = el.scrollHeight;
      pendingRestoreRef.current = true;
      onLoadOlder?.();
    }

    const near = isNearBottom();
    autoScrollEnabledRef.current = near;
    setShowJumpBtn(!near);
  }, [hasMoreOlder, loadingOlder, loading, onLoadOlder, isNearBottom]);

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
    return (messages || []).filter((m) => {
      const s1 = String(m.content || "").toLowerCase();
      const s2 = String(m?.meta?.templateName || "").toLowerCase();
      return s1.includes(q) || s2.includes(q);
    });
  }, [messages, search]);



  const handleSend = async () => {
    const content = text.trim();
    if (!content || !canChat || sending || isClosed) return;

    setText("");
    stopTypingNow();

    await onSend?.(content);

    // ✅ after sending always bottom
    autoScrollEnabledRef.current = true;
    setShowJumpBtn(false);
    setTimeout(() => jumpToBottom(true), 80);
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

  // ---------- Attachment modal helpers ----------
  const openAttachModal = () => {
    if (isClosed || !canChat) return;
    setAttachOpen(true);
    setAttachKind("image");
    setSelectedFile(null);
  };

  const pickFile = (kind) => {
    setAttachKind(kind);
    setSelectedFile(null);

    const input = fileInputRef.current;
    if (!input) return;

    if (kind === "image") input.accept = "image/*";
    if (kind === "video") input.accept = "video/*";
    if (kind === "pdf") input.accept = "application/pdf";

    input.click();
  };

  const onFilePicked = (e) => {
    const f = e.target.files?.[0] || null;
    setSelectedFile(f || null);
  };

  // ⚠️ Demo behavior:
  // You already have your backend send API for media.
  // Here we just send a "placeholder" text + you can replace with sendMediaApi later.
  const sendAttachmentNow = async () => {
    if (!selectedFile) return;

    // TODO: replace with your real upload/send-media flow
    const label =
      attachKind === "image"
        ? `[Attachment selected: image] ${selectedFile.name}`
        : attachKind === "video"
          ? `[Attachment selected: video] ${selectedFile.name}`
          : `[Attachment selected: pdf] ${selectedFile.name}`;

    setAttachOpen(false);
    setSelectedFile(null);

    // send as message for now
    await onSend?.(label);

    autoScrollEnabledRef.current = true;
    setShowJumpBtn(false);
    setTimeout(() => jumpToBottom(true), 80);
  };


  useEffect(() => {
    function handleClickOutside(e) {
      if (
        emojiWrapperRef.current &&
        !emojiWrapperRef.current.contains(e.target)
      ) {
        setShowEmojiPicker(false);
      }
    }

    if (showEmojiPicker) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showEmojiPicker]);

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
        <div className="wa-h-left">
          {isMobile ? (
            <button type="button" className="wa-back" onClick={onBack}>
              ←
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

        <div className="wa-h-right">
          {!isMobile && handledByLabel ? (
            <span className="wa-pill">{handledByLabel}</span>
          ) : null}

          {!isMobile ? (
            <>
              <select
                className="wa-select"
                value={activeSession?.assignedAgentId || ""}
                onChange={onChangeAgent}
                disabled={!activeSession?.id || isClosed || sessionBusy}
              >
                <option value="">Unassigned</option>
                {(agents || []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.user?.name || a.displayName || "Agent"}
                  </option>
                ))}
              </select>

              <button
                className="wa-btn"
                onClick={handleClose}
                disabled={!activeSession?.id || isClosed || sessionBusy}
              >
                Close
              </button>

              <button
                className="wa-btn"
                onClick={handleReopen}
                disabled={!activeSession?.id || !isClosed || sessionBusy}
              >
                Reopen
              </button>
            </>
          ) : (
            <span className={`wa-chip ${isClosed ? "closed" : "open"}`}>
              {isClosed ? "Closed" : "Open"}
            </span>
          )}

          <input
            className="wa-search"
            placeholder="Search in chat"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ✅ BODY */}
      <div className="wa-body" ref={bodyRef} onScroll={onBodyScroll}>
        <div className="wa-bg" aria-hidden="true" />

        <div className="wa-body-inner">
          {hasMoreOlder ? (
            <div className="wa-older">
              {loadingOlder ? "Loading older..." : "Scroll up to load older"}
            </div>
          ) : (
            <div className="wa-older muted">No more messages</div>
          )}

          {loading ? (
            <div className="wa-loading">Loading messages…</div>
          ) : (filteredMessages || []).length === 0 ? (
            <div className="wa-nomsg">{search.trim() ? "No match found" : "No messages yet"}</div>
          ) : (
            (filteredMessages || []).map((m, i) => (
              <Bubble
                key={m.id || `${m.createdAt}_${i}`}
                m={m}
                onQuickReply={async (btn) => {
                  // send button title as reply
                  const title = String(btn?.title || "").trim();
                  if (!title) return;
                  await onSend?.(title);

                  autoScrollEnabledRef.current = true;
                  setShowJumpBtn(false);
                  setTimeout(() => jumpToBottom(true), 60);
                }}
              />
            ))
          )}

          {showJumpBtn ? (
            <button
              type="button"
              className="wa-jump"
              onClick={() => {
                autoScrollEnabledRef.current = true;
                setShowJumpBtn(false);
                jumpToBottom(true);
              }}
            >
              ↓ New messages
            </button>
          ) : null}
        </div>
      </div>

      {/* ✅ FOOTER */}
      <div className="wa-footer">
        {isClosed ? (
          <div className="wa-closed-note">
            This conversation is closed. Reopen to send messages.
          </div>
        ) : (
          <div className="wa-footer-inner">
            <div className="wa-tools">
              <button type="button" className="wa-toolbtn" onClick={openAttachModal} title="Attach">
                📎
              </button>
              <button
                type="button"
                className="wa-toolbtn"
                onClick={() => setShowEmojiPicker(prev => !prev)}
                title="Emoji"
              >
                😀
              </button>
            </div>

            <div className="wa-input-wrap">
              <textarea
                ref={textareaRef}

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

            {showEmojiPicker && (
              <div ref={emojiWrapperRef} className="wa-emoji-picker">
                <Picker
                  data={emojiData}
                  onEmojiSelect={(emoji) => {
                    const textarea = textareaRef.current;
                    if (!textarea) return;

                    const start = textarea.selectionStart;
                    const end = textarea.selectionEnd;

                    const newText =
                      text.substring(0, start) +
                      emoji.native +
                      text.substring(end);

                    setText(newText);

                    setTimeout(() => {
                      textarea.selectionStart =
                        textarea.selectionEnd =
                        start + emoji.native.length;
                      textarea.focus();
                    }, 0);
                  }}
                  theme="light"
                  emojiSize={20}
                  perLine={8}
                  previewPosition="none"
                />
              </div>
            )}

            <button className="wa-send" onClick={handleSend} disabled={sending || sessionBusy}>
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
        )}
      </div>

      {/* ✅ ATTACHMENT MODAL */}
      {attachOpen ? (
        <div className="wa-modal-backdrop" onClick={() => setAttachOpen(false)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <div className="wa-modal-title">Send attachment</div>
            <div className="wa-modal-sub">Choose file type</div>

            <div className="wa-modal-grid">
              <button className={`wa-card ${attachKind === "image" ? "active" : ""}`} onClick={() => pickFile("image")}>
                <div className="wa-card-ico">🖼️</div>
                <div className="wa-card-t">Image</div>
                <div className="wa-card-s">jpg, png, webp</div>
              </button>

              <button className={`wa-card ${attachKind === "video" ? "active" : ""}`} onClick={() => pickFile("video")}>
                <div className="wa-card-ico">🎥</div>
                <div className="wa-card-t">Video</div>
                <div className="wa-card-s">mp4, mov</div>
              </button>

              <button className={`wa-card ${attachKind === "pdf" ? "active" : ""}`} onClick={() => pickFile("pdf")}>
                <div className="wa-card-ico">📄</div>
                <div className="wa-card-t">PDF</div>
                <div className="wa-card-s">application/pdf</div>
              </button>
            </div>

            <input ref={fileInputRef} type="file" style={{ display: "none" }} onChange={onFilePicked} />

            {selectedFile ? (
              <div className="wa-file-row">
                <div className="wa-file-name">{selectedFile.name}</div>
                <div className="wa-file-size">{Math.ceil(selectedFile.size / 1024)} KB</div>
              </div>
            ) : (
              <div className="wa-file-hint">No file selected yet</div>
            )}

            <div className="wa-modal-actions">
              <button className="wa-btn ghost" onClick={() => setAttachOpen(false)}>
                Cancel
              </button>
              <button className="wa-btn primary" disabled={!selectedFile} onClick={sendAttachmentNow}>
                Send
              </button>
            </div>

            <div className="wa-modal-note">
              Note: Abhi demo me attachment as text send ho raha hai. Aapke backend media-send API se connect karne pe actual image/video/pdf WhatsApp me jayega.
            </div>
          </div>
        </div>
      ) : null}

      <AgentNotificationListener />

    </div>
  );
}

function Bubble({ m, onQuickReply }) {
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

  // meta render
  const meta = m?.meta || {};
  const header = meta?.header?.link || null;
  const headerType = String(meta?.header?.type || "").toUpperCase();
  const headerUrl = header?.url || meta?.header?.link || null;
  const buttons = Array.isArray(meta?.templateButtons) ? meta.templateButtons : Array.isArray(meta?.interactive?.buttons) ? meta.interactive.buttons : meta?.buttons || []
    ;

  const contentText = String(m.content || "").trim();

  return (
    <div className={`wa-row ${isOut ? "out" : "in"}`}>
      <div className={`wa-bubble ${isOut ? "out" : "in"}`}>
        {/* Media header like WhatsApp template */}
        {header && headerUrl ? (
          <div className="wa-media">
            {headerType === "IMAGE" ? (
              <img src={headerUrl} alt="media" className="wa-img" />
            ) : headerType === "VIDEO" ? (
              <video src={headerUrl} className="wa-video" controls />
            ) : (
              <a className="wa-doc" href={headerUrl} target="_blank" rel="noreferrer">
                <div className="wa-doc-ico">📄</div>
                <div className="wa-doc-meta">
                  <div className="wa-doc-title">{meta?.fileName || "Document"}</div>
                  <div className="wa-doc-sub">{headerType || "DOCUMENT"}</div>
                </div>
                <div className="wa-doc-open">Open</div>
              </a>
            )}
          </div>
        ) : null}

        {/* Text content */}
        {contentText ? (
          <div className="wa-text">
            {/* if stored as TEMPLATE:xxx in DB -> show friendly */}
            {contentText.startsWith("TEMPLATE:") ? (
              <span>
                <b>Template</b>: {contentText.replace("TEMPLATE:", "")}
              </span>
            ) : (
              contentText
            )}
          </div>
        ) : null}

        {/* Buttons under bubble (quick replies) */}
        {buttons?.length ? (
          <div className="wa-btns" >
            {buttons.slice(0, 3).map((b, idx) => (
              <button
                key={b.id || idx}
                type="button"
                className="wa-quick"
              // onClick={() => onQuickReply?.(b)}
              >
                {b?.text || b?.title || `Option ${idx + 1}`}
              </button>
            ))}
          </div>
        ) : null}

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
