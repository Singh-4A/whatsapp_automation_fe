import api from "../../../api/axios";

// export async function fetchContacts({ businessId, whatsappAccountId, q = "" }) {
//   const { data } = await api.get("/inbox/contacts", {
//     params: { businessId, whatsappAccountId, q },
//   });
//   console.log("API fetchContacts response:", data.data);
//   return data?.data || [];
// }

// export async function fetchMessages({ contactId, whatsappAccountId, take = 50 }) {
//   const { data } = await api.get("/inbox/messages", {
//     params: { contactId, whatsappAccountId, take },
//   });
//   return data?.data ?? []; // ✅ always array
// }


// export async function sendMessageApi({ whatsappAccountId, contactId, content }) {
//   const { data } = await api.post("/inbox/send", {
//     whatsappAccountId,
//     contactId,
//     content,
//   });
//   return data?.data || null;
// }

export async function fetchContacts({ businessId, whatsappAccountId, q, page = 1, take = 20 }) {
  const { data } = await api.get("/inbox/contacts", {
    params: { businessId, whatsappAccountId, q, page, take },
  });
  // return array OR {data:[]}
  return data?.data ?? data ?? [];
}

export async function fetchMessages({ contactId, whatsappAccountId, take = 20, before = null }) {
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
