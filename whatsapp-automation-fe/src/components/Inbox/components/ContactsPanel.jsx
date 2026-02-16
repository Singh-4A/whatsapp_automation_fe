import React, { useMemo, useRef, useCallback } from "react";
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  Avatar,
  Badge,
  List,
  ListItemButton,
  Divider,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

const fmtTime = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const initials = (nameOrPhone = "") => {
  const s = String(nameOrPhone || "").trim();
  if (!s) return "?";
  const parts = s.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

export default function ContactsPanel({
  q,
  setQ,
  contacts,
  activeContactId,
  onPickContact,
  loading,
  // ✅ pagination props
  onLoadMore,
  hasMore,
  loadingMore,
}) {
  const list = useMemo(() => {
    return Array.isArray(contacts) ? contacts.filter((x) => x?.contact?.id) : [];
  }, [contacts]);

  const scrollRef = useRef(null);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 80;
    if (nearBottom && hasMore && !loadingMore && !loading) {
      onLoadMore?.();
    }
  }, [hasMore, loadingMore, loading, onLoadMore]);

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ p: 2, pb: 1.2 }}>
        <Typography sx={{ fontWeight: 900, fontSize: 22, color: "#0F172A" }}>
          Inbox
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: "#64748B", mt: 0.2 }}>
          Contacts & recent chats
        </Typography>

        <TextField
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name / phone"
          fullWidth
          size="small"
          sx={{ mt: 1.6 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ color: "#94A3B8" }} />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Divider />

      <Box
        ref={scrollRef}
        onScroll={onScroll}
        sx={{ flex: 1, overflow: "auto", minHeight: 0 }}
      >
        {loading ? (
          <Box sx={{ p: 2 }}>
            <Typography sx={{ color: "#64748B", fontSize: 13 }}>
              Loading...
            </Typography>
          </Box>
        ) : list.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <Typography sx={{ color: "#64748B", fontSize: 13 }}>
              No contacts found
            </Typography>
          </Box>
        ) : (
          <>
            <List sx={{ p: 1 }}>
              {list.map((row) => {
                const c = row.contact;
                const last = row.lastMessage;
                const isActive = c.id === activeContactId;
                const unread = Number(row.unreadCount || 0);

                return (
                  <ListItemButton
                    key={c.id}
                    onClick={() => onPickContact(c)}
                    sx={{
                      borderRadius: 3,
                      mb: 0.8,
                      alignItems: "center",
                      bgcolor: isActive ? "rgba(16,185,129,0.10)" : "transparent",
                      border: isActive
                        ? "1px solid rgba(16,185,129,0.25)"
                        : "1px solid transparent",
                      "&:hover": { bgcolor: "rgba(2,6,23,0.04)" },
                    }}
                  >
                    <Badge
                      color="error"
                      badgeContent={unread > 99 ? "99+" : unread}
                      invisible={unread === 0}
                    >
                      <Avatar
                        sx={{
                          width: 42,
                          height: 42,
                          bgcolor: "#E2E8F0",
                          color: "#0F172A",
                          fontWeight: 800,
                        }}
                      >
                        {initials(c.name || c.phone)}
                      </Avatar>
                    </Badge>

                    <Box sx={{ ml: 1.2, flex: 1, minWidth: 0 }}>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 1,
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 800,
                            fontSize: 14,
                            color: "#0F172A",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {c.name || c.phone}
                        </Typography>

                        <Typography sx={{ fontSize: 12, color: "#64748B" }}>
                          {fmtTime(last?.createdAt)}
                        </Typography>
                      </Box>

                      <Typography
                        sx={{
                          fontSize: 12.5,
                          color: "#64748B",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          mt: 0.2,
                        }}
                      >
                        {last
                          ? (last.direction === "OUTBOUND" ? "You: " : "") +
                            (last.content || "")
                          : "—"}
                      </Typography>
                    </Box>
                  </ListItemButton>
                );
              })}
            </List>

            {/* ✅ loader bottom */}
            {loadingMore ? (
              <Box sx={{ p: 1.5, textAlign: "center" }}>
                <Typography sx={{ fontSize: 12.5, color: "#64748B" }}>
                  Loading more...
                </Typography>
              </Box>
            ) : !hasMore ? (
              <Box sx={{ p: 1.5, textAlign: "center" }}>
                <Typography sx={{ fontSize: 12.5, color: "#94A3B8" }}>
                  No more contacts
                </Typography>
              </Box>
            ) : null}
          </>
        )}
      </Box>
    </Box>
  );
}
