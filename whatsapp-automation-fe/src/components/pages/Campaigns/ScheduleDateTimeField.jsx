// src/components/pages/Campaigns/ScheduleDateTimeField.jsx
// 12-ghante wala (AM/PM) date-time picker. Browser ka native datetime-local OS ki language/region
// par chalta hai (isliye 24-hour dikhta tha), ye har browser mein same AM/PM dikhata hai.
//
// value / onChange ka format wahi hai: "YYYY-MM-DDTHH:mm" (24-hour, local time) ya "" (adhura).

import { useEffect, useState } from "react";
import { Box, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";

const BRAND = "#20c18e";
const pad = (n) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const parse = (value) => {
  if (!value || value.length < 16) return { date: "", h: "", m: "", ap: "AM" };
  const h24 = Number(value.slice(11, 13));
  return {
    date: value.slice(0, 10),
    h: h24 % 12 || 12,
    m: Number(value.slice(14, 16)),
    ap: h24 >= 12 ? "PM" : "AM",
  };
};

const compose = ({ date, h, m, ap }) => {
  if (!date || h === "" || m === "") return "";
  const h24 = ap === "PM" ? (Number(h) % 12) + 12 : Number(h) % 12;
  return `${date}T${pad(h24)}:${pad(m)}`;
};

export default function ScheduleDateTimeField({ value, onChange, min, error }) {
  const [parts, setParts] = useState(() => parse(value));

  // bahar se value reset ho (jaise naya campaign) to andar bhi reset ho
  useEffect(() => {
    if (!value) setParts((p) => (p.date || p.h !== "" || p.m !== "" ? { date: "", h: "", m: "", ap: "AM" } : p));
  }, [value]);

  const update = (patch) => {
    const next = { ...parts, ...patch };
    setParts(next);
    onChange(compose(next));
  };

  const full = compose(parts);
  const preview = full
    ? new Date(full).toLocaleString("en-GB", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true,
      })
    : "";

  return (
    <Box>
      <TextField
        label="Date" type="date" fullWidth size="small" value={parts.date}
        onChange={(e) => update({ date: e.target.value })}
        InputLabelProps={{ shrink: true }}
        inputProps={{ min: min ? min.slice(0, 10) : undefined }}
        error={!!error}
        sx={{ mb: 1.5 }}
      />

      <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
        <TextField select label="Hour" size="small" value={parts.h} onChange={(e) => update({ h: e.target.value })}
          error={!!error} sx={{ width: 90 }}
          SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}>
          {HOURS.map((h) => <MenuItem key={h} value={h}>{pad(h)}</MenuItem>)}
        </TextField>

        <Typography fontWeight={800}>:</Typography>

        <TextField select label="Minute" size="small" value={parts.m} onChange={(e) => update({ m: e.target.value })}
          error={!!error} sx={{ width: 90 }}
          SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}>
          {MINUTES.map((m) => <MenuItem key={m} value={m}>{pad(m)}</MenuItem>)}
        </TextField>

        <ToggleButtonGroup
          exclusive size="small" value={parts.ap} onChange={(_, v) => v && update({ ap: v })}
          sx={{
            "& .MuiToggleButton-root": { fontWeight: 800, px: 1.6, textTransform: "none" },
            "& .Mui-selected, & .Mui-selected:hover": { bgcolor: BRAND, color: "#fff" },
          }}
        >
          <ToggleButton value="AM">AM</ToggleButton>
          <ToggleButton value="PM">PM</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {error ? (
        <Typography color="error" fontSize={12.5} mt={1}>{error}</Typography>
      ) : (
        preview && <Typography color="text.secondary" fontSize={12.5} mt={1}>Send hoga: {preview}</Typography>
      )}
    </Box>
  );
}