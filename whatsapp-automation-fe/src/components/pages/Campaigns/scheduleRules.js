// src/components/pages/Campaigns/scheduleRules.js
// Page aur Campaigns list dono yahin ke rules use karein.

// Ek campaign mein kitne log: kam se kam 5, zyada se zyada 15
export const MIN_RECIPIENTS = 1;
export const MAX_RECIPIENTS = 15;

const pad = (n) => String(n).padStart(2, "0");

// Date -> "YYYY-MM-DDTHH:mm" (datetime-local input ka format, local time)
export const toLocalInput = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Schedule kabhi ka bhi ho sakta hai, bas aane wala time ho (max limit nahi)
export const getScheduleBounds = () => ({ min: toLocalInput(new Date(Date.now() + 60 * 1000)) });

// Error string return karta hai, sahi ho to "" (empty)
export const validateSchedule = (value) => {
  if (!value) return "Date aur time chunein";
  const t = new Date(value).getTime();
  if (isNaN(t)) return "Sahi date aur time daalein";
  if (t <= Date.now()) return "Aane wala date aur time chunein";
  return "";
};

// Recipients ka count check
export const validateRecipients = (count) => {
  if (count < MIN_RECIPIENTS) return `Kam se kam ${MIN_RECIPIENTS} contacts chahiye (abhi ${count})`;
  if (count > MAX_RECIPIENTS) return `Ek campaign mein max ${MAX_RECIPIENTS} contacts hi bhej sakte hain (abhi ${count})`;
  return "";
};