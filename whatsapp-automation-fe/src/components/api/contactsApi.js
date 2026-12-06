// src/components/pages/Contacts/contactsApi.js
//
// Aapke campaign API jaisa hi pattern: shared axios instance (api).
// Token / baseURL aapke `api/axios` interceptors se aata hai.

import api from "../../api/axios";

// businessId optional hai: localStorage mein "businessId" ho to bhejta hai,
// warna backend user ka pehla business use karta hai (campaign API jaisa).
const withBusiness = (params = {}) => {
  const businessId = localStorage.getItem("businessId");
  return businessId ? { ...params, businessId } : params;
};

// axios error -> simple Error(message), taaki UI mein e.message dikhe
const unwrap = async (promise) => {
  try {
    const res = await promise;
    return res?.data;
  } catch (err) {
    throw new Error(err?.response?.data?.message || err?.message || "Something went wrong");
  }
};

// ----------------------------- API calls -----------------------------------

// ✅ Contacts list (page, limit, search, tag, status=optin|optout, source)
export const fetchContacts = ({ page = 1, limit = 10, search = "", tag = "", status = "", source = "" } = {}) =>
  unwrap(
    api.get("/contacts", {
      params: withBusiness({
        page,
        limit,
        search: search || undefined,
        tag: tag || undefined,
        status: status || undefined,
        source: source || undefined,
      }),
    }),
  );

export const fetchStats = () => unwrap(api.get("/contacts/stats", { params: withBusiness() }));

export const fetchTags = () => unwrap(api.get("/contacts/tags", { params: withBusiness() }));

export const fetchAudience = ({ type, tags = [] }) =>
  unwrap(
    api.get("/contacts/audience", {
      params: withBusiness({ type, tags: tags.length ? tags.join(",") : undefined }),
    }),
  );

export const createContact = (payload) =>
  unwrap(api.post("/contacts/add", payload, { params: withBusiness() }));

export const updateContact = (id, payload) =>
  unwrap(api.put(`/contacts/${id}`, payload, { params: withBusiness() }));

// Backend: PATCH /contacts/:id/opt-in  body: { optedIn: true/false }
export const setOptIn = (id, optedIn) =>
  unwrap(api.patch(`/contacts/${id}/opt-in`, { optedIn }, { params: withBusiness() }));

export const deleteContact = (id) =>
  unwrap(api.delete(`/contacts/${id}`, { params: withBusiness() }));

// contacts: [{ phone, name?, tags? }]
export const importContacts = (contacts, optedIn = true) =>
  unwrap(api.post("/contacts/import", { contacts, optedIn }, { params: withBusiness() }));

export const deleteTag = (name) =>
  unwrap(api.delete(`/contacts/tags/${encodeURIComponent(name)}`, { params: withBusiness() }));

// ----------------------------- mappers -------------------------------------
export const digitsOf = (s) => String(s || "").replace(/\D/g, "");

// DB: phone "+919876543210", countryCode "+91"  ->  { cc: "+91", national: "9876543210" }
export function splitPhone(contact) {
  const digits = digitsOf(contact.phone);
  const cc = digitsOf(contact.countryCode);
  if (cc && digits.startsWith(cc) && digits.length > cc.length) {
    return { cc: `+${cc}`, national: digits.slice(cc.length) };
  }
  return { cc: cc ? `+${cc}` : "+91", national: digits };
}

const groupNational = (n) => (n.length === 10 ? `${n.slice(0, 5)} ${n.slice(5)}` : n);

export function displayPhone(contact) {
  const { cc, national } = splitPhone(contact);
  return national ? `${cc} ${groupNational(national)}` : contact.phone || "—";
}

// DB source (free text) -> UI label
export function sourceLabel(raw) {
  const s = String(raw || "").toLowerCase();
  if (s.includes("whatsapp")) return "WhatsApp";
  if (s.includes("csv") || s.includes("import")) return "Import CSV";
  if (s.includes("order")) return "Order";
  if (s.includes("manual")) return "Manual Add";
  return raw || "—";
}

export function mapContact(c) {
  return {
    id: c.id,
    name: c.name || "",
    email: c.email || "",
    phone: displayPhone(c),
    rawPhone: c.phone,
    countryCode: c.countryCode || "",
    tags: c.tags || [],
    optIn: !!c.optedIn,
    source: sourceLabel(c.source),
    addedAt: c.createdAt,
  };
}