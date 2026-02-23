import api from "../../../api/axios";

// -------------------- BUSINESS / WA --------------------

// ✅ Businesses list (with search q)
export const getBusinesses = async ({ page = 1, limit = 50, q = "" }) => {
  const res = await api.get(`/business`, { params: { page, limit, q } });
  return res?.data;
};

// ✅ Get WhatsApp accounts by business
export const getWhatsAppByBusiness = async (businessId) => {
  const res = await api.get(`/whatsapp/all`, {
    params: { businessId, page: 1, limit: 50 },
  });
  return res?.data;
};

// -------------------- INBOX --------------------

export async function fetchContacts({
  businessId,
  whatsappAccountId,
  q,
  page = 1,
  take = 20,
}) {
  const { data } = await api.get("/inbox/contacts", {
    params: { businessId, whatsappAccountId, q, page, take },
  });
  return data?.data ?? data ?? [];
}

export async function fetchMessages({
  contactId,
  whatsappAccountId,
  take = 20,
  before = null,
}) {
  const { data } = await api.get("/inbox/messages", {
    params: { contactId, whatsappAccountId, take, before },
  });
  return data?.data ?? data ?? [];
}

export async function sendMessageApi({ whatsappAccountId, contactId, content }) {
  const { data } = await api.post("/inbox/send", {
    whatsappAccountId,
    contactId,
    content,
  });
  return data?.data ?? data;
}

// -------------------- AGENTS + SESSIONS --------------------

// ✅ get agents of business
export async function fetchBusinessAgents(businessId) {
  const { data } = await api.get(`/chat/agents`, { params: { businessId } });
  return data?.data ?? data ?? [];
}

// ✅ get sessions (open/closed) by business/contact
export async function fetchSessions({ businessId, status = "OPEN", contactId }) {
  const { data } = await api.get(`/chat/sessions`, {
    params: { businessId, status, contactId },
  });
  return data?.data ?? data ?? [];
}

// ✅ assign agent to session
export async function assignSessionAgent({ sessionId, agentId }) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/assign`, {
    agentId,
  });
  return data?.data ?? data;
}

// ✅ close session (UI close)
export async function closeSession({ sessionId }) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/close`);
  return data?.data ?? data;
}

// ✅ reopen session
export async function reopenSession(sessionId) {
  const { data } = await api.patch(`/chat/sessions/${sessionId}/reopen`);
  return data?.data ?? data;
}

// -------------------- ✅ NEW: BOT PAUSE/RESUME --------------------

// ✅ Pause bot (human takeover)
export async function pauseBotForContact({ businessId, contactId }) {
  const { data } = await api.post(`/agents/pause-bot`, { businessId, contactId });
  return data?.data ?? data;
}

// ✅ Resume bot
export async function resumeBotForContact({ businessId, contactId }) {
  const { data } = await api.post(`/agents/resume-bot`, { businessId, contactId });
  return data?.data ?? data;


}

export async function markContactAsRead({ businessId, contactId }) {
  const { data } = await api.post(`/mark-read`, {
    businessId,
    contactId,
  });

  return data?.data ?? data;
}