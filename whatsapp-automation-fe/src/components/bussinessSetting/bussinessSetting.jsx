import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Autocomplete,
  Divider,
  CircularProgress,
  Button,
  Snackbar,
  Alert,
  Switch,
  FormControlLabel,
} from "@mui/material";

import {
  getBusinesses,
  getWhatsAppByBusiness,
  updateBusinessTimingApi,
  getBusinessById,
} from "./businessSettingApi";

const TAKE_BUSINESS = 50;

// HH:mm -> h:mm AM/PM
const toAmPm = (hhmm) => {
  if (!hhmm) return "";
  const [hStr, mStr] = String(hhmm).split(":");
  const h = Number(hStr);
  const m = String(mStr || "00").padStart(2, "0");
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${suffix}`;
};

const isValidHHMM = (v) => /^\d{2}:\d{2}$/.test(String(v || ""));

// parse typing -> HH:mm
const parseTimeToHHMM = (raw) => {
  const input = String(raw || "").trim().toLowerCase();
  if (!input) return "";

  // already HH:mm
  if (isValidHHMM(input)) {
    const [hh, mm] = input.split(":").map(Number);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) return input;
    return "";
  }

  // "9am", "9:30 pm"
  const m = input.match(/^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)$/);
  if (!m) return "";

  let hh = Number(m[1]);
  let mm = Number(m[2] ?? "0");
  const ap = m[3];

  if (hh < 1 || hh > 12) return "";
  if (mm < 0 || mm > 59) return "";

  if (ap === "pm" && hh !== 12) hh += 12;
  if (ap === "am" && hh === 12) hh = 0;

  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

// dropdown options
const makeTimeOptions = (step = 15) => {
  const out = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += step) {
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      const value = `${hh}:${mm}`;
      out.push({ value, label: toAmPm(value) });
    }
  }
  return out;
};

const TIME_OPTIONS = makeTimeOptions(15);

function TimeField({
  label,
  valueHHMM,
  inputValue,
  setInputValue,
  setValueHHMM,
  errorText,
}) {
  const selectedOption = useMemo(() => {
    return TIME_OPTIONS.find((x) => x.value === valueHHMM) || null;
  }, [valueHHMM]);

  // ✅ PREFILL FIX: if inputValue empty, fallback to valueHHMM (AM/PM)
  const safeInputValue = inputValue || (valueHHMM ? toAmPm(valueHHMM) : "");

  return (
    <Autocomplete
      fullWidth
      freeSolo
      options={TIME_OPTIONS}
      value={selectedOption}
      inputValue={safeInputValue}
      onInputChange={(e, v) => {
        setInputValue(v);

        const parsed = parseTimeToHHMM(v);
        if (parsed) {
          setValueHHMM(parsed);
        }
      }}
      onChange={(e, opt) => {
        if (opt?.value) {
          setValueHHMM(opt.value);
          setInputValue(opt.label);
        }
      }}
      getOptionLabel={(opt) => (typeof opt === "string" ? opt : opt?.label || "")}
      renderOption={(props, opt) => (
        <li {...props} key={opt.value}>
          {opt.label}
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          fullWidth
          label={label}
          placeholder="Type: 9am, 9:30 pm, 21:00"
          error={!!errorText}
          helperText={errorText || " "}
          onBlur={() => {
            // ✅ BLUR FIX: typed value ko format kar do (9am -> 9:00 AM)
            const parsed = parseTimeToHHMM(safeInputValue);
            if (parsed) {
              setValueHHMM(parsed);
              setInputValue(toAmPm(parsed));
            }
          }}
        />
      )}
    />
  );
}

export default function BusinessSetting() {
  const defaultBusinessId = localStorage.getItem("businessId") || "";

  // business
  const [bizInput, setBizInput] = useState("");
  const [bizLoading, setBizLoading] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  // whatsapp
  const [waLoading, setWaLoading] = useState(false);
  const [waAccounts, setWaAccounts] = useState([]);
  const [selectedWaAccountId, setSelectedWaAccountId] = useState("");

  // timing
  const [isClosed, setIsClosed] = useState(false);
  const [isFixedTime, setIsFixedTime] = useState(false);

  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("21:00");
  const [openTimeInput, setOpenTimeInput] = useState(toAmPm("09:00"));
  const [closeTimeInput, setCloseTimeInput] = useState(toAmPm("21:00"));

  const [loadingSettings, setLoadingSettings] = useState(false);
  const [saving, setSaving] = useState(false);

  // toast
  const [snack, setSnack] = useState({ open: false, severity: "success", message: "" });
  const showToast = (severity, message) => setSnack({ open: true, severity, message });

  // 1) load businesses
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setBizLoading(true);
        const list = await getBusinesses({ page: 1, limit: TAKE_BUSINESS, q: bizInput });
        if (!alive) return;
        setBusinesses(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error(e);
        if (alive) setBusinesses([]);
      } finally {
        if (alive) setBizLoading(false);
      }
    })();
    return () => (alive = false);
  }, [bizInput]);

  // auto select business
  useEffect(() => {
    if (!defaultBusinessId) return;
    if (selectedBusiness?.id) return;
    const found = (businesses || []).find((b) => b.id === defaultBusinessId);
    if (found) setSelectedBusiness(found);
  }, [businesses, defaultBusinessId, selectedBusiness?.id]);

  // 2) load WA accounts
  useEffect(() => {
    const businessId = selectedBusiness?.id;
    if (!businessId) {
      setWaAccounts([]);
      setSelectedWaAccountId("");
      return;
    }

    let alive = true;
    (async () => {
      try {
        setWaLoading(true);
        const list = await getWhatsAppByBusiness(businessId);
        if (!alive) return;
        setWaAccounts(Array.isArray(list) ? list : []);
        setSelectedWaAccountId(list?.[0]?.id || "");
      } catch (e) {
        console.error(e);
        if (alive) {
          setWaAccounts([]);
          setSelectedWaAccountId("");
        }
      } finally {
        if (alive) setWaLoading(false);
      }
    })();

    return () => (alive = false);
  }, [selectedBusiness?.id]);

  // 3) load saved timing (prefill)
  useEffect(() => {
    const businessId = selectedBusiness?.id;
    if (!businessId) return;

    let alive = true;
    (async () => {
      try {
        setLoadingSettings(true);
        const resp = await getBusinessById(businessId);
        const b = resp?.data?.data ?? resp?.data ?? resp;

        if (!alive) return;

        setIsClosed(!!b?.isClosed);

        const is24 = b?.is24Hours ?? true;
        setIsFixedTime(!is24);

        const ot = b?.openTime || "09:00";
        const ct = b?.closeTime || "21:00";

        setOpenTime(ot);
        setCloseTime(ct);
        setOpenTimeInput(toAmPm(ot));
        setCloseTimeInput(toAmPm(ct));
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoadingSettings(false);
      }
    })();

    return () => (alive = false);
  }, [selectedBusiness?.id]);

  // ✅ EXTRA FIX: Fixed Time ON hote hi ensure defaults & input sync
  useEffect(() => {
    if (!isFixedTime) return;

    const ot = isValidHHMM(openTime) ? openTime : "09:00";
    const ct = isValidHHMM(closeTime) ? closeTime : "21:00";

    if (ot !== openTime) setOpenTime(ot);
    if (ct !== closeTime) setCloseTime(ct);

    setOpenTimeInput((prev) => prev || toAmPm(ot));
    setCloseTimeInput((prev) => prev || toAmPm(ct));
  }, [isFixedTime]); // only when toggled ON

  // validation
  const errors = useMemo(() => {
    const e = {};
    if (!selectedBusiness?.id) e.business = "Select business first";
    if (isFixedTime) {
      if (!isValidHHMM(openTime)) e.openTime = "Enter valid time: 9am / 9:30 pm / 21:00";
      if (!isValidHHMM(closeTime)) e.closeTime = "Enter valid time: 9pm / 21:00";
    }
    return e;
  }, [selectedBusiness?.id, isFixedTime, openTime, closeTime]);

  const isValid = Object.keys(errors).length === 0;

  // save
  const onSave = async () => {
    if (!isValid) return showToast("error", "Please fix errors");

    try {
      setSaving(true);
      const businessId = selectedBusiness.id;

      await updateBusinessTimingApi(businessId, {
        isClosed,
        is24Hours: !isFixedTime,
        openTime: isFixedTime ? openTime : null,
        closeTime: isFixedTime ? closeTime : null,
      });

      showToast("success", "Saved successfully");
    } catch (e) {
      console.error(e);
      showToast("error", e?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" fontWeight={900} sx={{ mb: 2 }}>
        Business Settings
      </Typography>

      <Card sx={{ borderRadius: 5, border: "1px solid #e5e7eb", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
        <CardContent>
          {/* Top row */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 320px" },
              gap: 2,
              alignItems: "center",
            }}
          >
            <Autocomplete
              fullWidth
              options={businesses || []}
              loading={bizLoading}
              value={selectedBusiness}
              inputValue={bizInput}
              onInputChange={(e, v) => setBizInput(v)}
              onChange={(e, val) => {
                setSelectedBusiness(val);
                localStorage.setItem("businessId", val?.id || "");
              }}
              isOptionEqualToValue={(o, v) => o?.id === v?.id}
              getOptionLabel={(o) => o?.name || ""}
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
                  label="Select Business"
                  placeholder="Type business name..."
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {bizLoading ? <CircularProgress size={18} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />

            <FormControl fullWidth disabled={!selectedBusiness?.id || waLoading}>
              <InputLabel>WhatsApp Account</InputLabel>
              <Select
                label="WhatsApp Account"
                value={selectedWaAccountId}
                onChange={(e) => setSelectedWaAccountId(e.target.value)}
              >
                {(waAccounts || []).map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.phoneNumber || a.phoneNumberId || a.id}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText>
                {selectedBusiness?.id ? "Select WhatsApp number for this business" : "Select business first"}
              </FormHelperText>
            </FormControl>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Typography fontWeight={900} sx={{ mb: 1 }}>
            Shop Timing
          </Typography>

          {loadingSettings ? (
            <Stack direction="row" alignItems="center" gap={1}>
              <CircularProgress size={18} />
              <Typography sx={{ opacity: 0.7 }}>Loading timing...</Typography>
            </Stack>
          ) : null}

          <Stack direction="row" gap={3} alignItems="center" sx={{ mt: 1 }}>
            <FormControlLabel
              control={<Switch checked={!isClosed} onChange={(e) => setIsClosed(!e.target.checked)} />}
              label={isClosed ? "Closed" : "Open"}
            />
            <FormControlLabel
              control={<Switch checked={isFixedTime} onChange={(e) => setIsFixedTime(e.target.checked)} />}
              label={isFixedTime ? "Fixed Time" : "24 Hours"}
            />
          </Stack>

          {isFixedTime ? (
            <Box
              sx={{
                mt: 2,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2,
                maxWidth: 720,
              }}
            >
              <TimeField
                label="Open Time"
                valueHHMM={openTime}
                inputValue={openTimeInput}
                setInputValue={setOpenTimeInput}
                setValueHHMM={setOpenTime}
                errorText={errors.openTime}
              />
              <TimeField
                label="Close Time"
                valueHHMM={closeTime}
                inputValue={closeTimeInput}
                setInputValue={setCloseTimeInput}
                setValueHHMM={setCloseTime}
                errorText={errors.closeTime}
              />
            </Box>
          ) : (
            <Typography sx={{ mt: 2, opacity: 0.7 }}>
              24 Hours enabled (no open/close time needed)
            </Typography>
          )}

          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button
              variant="contained"
              onClick={onSave}
              disabled={!selectedBusiness?.id || saving || !isValid}
              sx={{ borderRadius: 999, px: 4 }}
            >
              {saving ? "Saving..." : "SAVE"}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity={snack.severity} variant="filled" onClose={() => setSnack((p) => ({ ...p, open: false }))}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
