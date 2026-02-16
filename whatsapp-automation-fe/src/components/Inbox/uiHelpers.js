export const fmtTime = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export const initials = (nameOrPhone = "") => {
  const s = String(nameOrPhone || "").trim();
  if (!s) return "?";
  const parts = s.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

export const normalizeMessageText = (m) => {
  const t = String(m?.content || "");
  // your templates appear as "TEMPLATE:xxx" etc
  if (t.startsWith("TEMPLATE:")) return `📄 ${t.replace("TEMPLATE:", "")}`;
  return t;
};
