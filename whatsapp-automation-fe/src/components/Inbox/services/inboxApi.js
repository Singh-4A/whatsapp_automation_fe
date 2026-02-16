import api from "../../../api/axios";

/* ===============================
   CONTACTS
================================ */

export async function fetchContacts({ businessId, whatsappAccountId, q, page = 1, take = 20 }) {
  const { data } = await api.get("/inbox/contacts", {
    params: { businessId, whatsappAccountId, q, page, take },
  });
  return data?.data ?? data ?? [];
}

/* ===============================
   MESSAGES
================================ */

export async function fetchMessages({ contactId, whatsappAccountId, take = 20, before = null }) {
  const { data } = await api.get("/inbox/messages", {
    params: { contactId, whatsappAccountId, take, before },
  });
  return data?.data ?? data ?? [];
}

/* ===============================
   SEND MESSAGE
================================ */

export async function sendMessageApi({ whatsappAccountId, contactId, content }) {
  const { data } = await api.post("/inbox/send", {
    whatsappAccountId,
    contactId,
    content,
  });
  return data?.data ?? data;
}

/* =====================================================
   🔥 NEW: CHAT SESSION / AGENT MANAGEMENT APIs
===================================================== */

/* ===============================
   FETCH CHAT SESSIONS
   (Open / Closed / Assigned)
================================ */
export async function fetchSessions({
  businessId,
  status = "OPEN",
  assignedAgentId = null,
  contactId = null, // ✅ ADD
}) {
  const { data } = await api.get("/chat/sessions", {
    params: { businessId, status, assignedAgentId, contactId }, // ✅ ADD
  });
  return data?.data ?? data ?? [];
}


/* ===============================
   FETCH SESSION MESSAGES
================================ */
export async function fetchSessionMessages(sessionId) {
  const { data } = await api.get(`/chat/sessions/${sessionId}/messages`);
  return data?.data ?? data ?? [];
}

/* ===============================
   ASSIGN / CHANGE AGENT
================================ */
export async function assignSessionAgent({ sessionId, agentId }) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/assign`, {
    agentId,
  });

  return data?.data ?? data;
}

/* ===============================
   CLOSE CONVERSATION
================================ */
export async function closeSession({ sessionId, closedByAgentId = null }) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/close`, {
    closedByAgentId,
  });

  return data?.data ?? data;
}

/* ===============================
   REOPEN CONVERSATION
================================ */
export async function reopenSession(sessionId) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/reopen`);
  return data?.data ?? data;
}

/* ===============================
   FETCH BUSINESS AGENTS
   (for dropdown assign option)
================================ */
export async function fetchBusinessAgents(businessId) {
  const { data } = await api.get("/chat/sessions", {
    params: { businessId },
  });
  return data?.data ?? data ?? [];
}
