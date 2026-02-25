import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
  Alert,
  Autocomplete,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { createWhatsAppAccount, getBusinesses } from "../../api/whatsapp.api";


export default function WhatsAppAddModal({ open, onClose, onCreated }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [businesses, setBusinesses] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [accessToken, setAccessToken] = useState("");

  // 🔥 Fetch businesses when modal opens
  useEffect(() => {
    if (open) {
      fetchBusinesses();
    }
  }, [open]);

  const fetchBusinesses = async () => {
    try {
      const res = await getBusinesses({ page: 1, limit: 50 });
      setBusinesses(res?.data || []);
    } catch (error) {
      console.error("Failed to fetch businesses", error);
    }
  };

  const canSubmit = useMemo(() => {
    return (
      selectedBusiness &&
      phoneNumber.trim() &&
      phoneNumberId.trim() &&
      wabaId.trim() &&
      accessToken.trim() &&
      !loading
    );
  }, [selectedBusiness, phoneNumber, phoneNumberId, wabaId, accessToken, loading]);

  const reset = () => {
    setSelectedBusiness(null);
    setPhoneNumber("");
    setPhoneNumberId("");
    setWabaId("");
    setAccessToken("");
    setErr("");
  };

  const handleClose = () => {
    if (!loading) {
      reset();
      onClose?.();
    }
  };

  const handleSubmit = async () => {
    setErr("");
    setLoading(true);
    try {
      await createWhatsAppAccount({
        businessId: selectedBusiness.id, // 🔥 Important
        phoneNumber,
        phoneNumberId,
        wabaId,
        accessToken,
      });

      onCreated?.();
      handleClose();
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to add WhatsApp account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle
        sx={{
          fontWeight: 900,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        Add WhatsApp Account (Meta)
        <IconButton onClick={handleClose}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Typography sx={{ color: "#64748b", fontSize: 13, mb: 2 }}>
          Add Meta details. Rule: <b>1 WhatsApp number = 1 business only</b>.
        </Typography>

        {err ? <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert> : null}

        <Stack spacing={1.3}>
          
          {/* 🔥 Business AutoComplete */}
          <Autocomplete
            options={businesses}
            getOptionLabel={(option) => option.name}
            value={selectedBusiness}
            onChange={(e, value) => setSelectedBusiness(value)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Select Business"
                placeholder="Choose business"
              />
            )}
            fullWidth
          />

          <TextField
            label="Phone Number"
            placeholder="15551234567"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            fullWidth
          />

          <TextField
            label="Phone Number ID"
            placeholder="918800967991306"
            value={phoneNumberId}
            onChange={(e) => setPhoneNumberId(e.target.value)}
            fullWidth
          />

          <TextField
            label="WABA ID"
            placeholder="1939025857498207"
            value={wabaId}
            onChange={(e) => setWabaId(e.target.value)}
            fullWidth
          />

          <TextField
            label="Access Token"
            placeholder="EAAG... (Meta token)"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            fullWidth
            multiline
            minRows={3}
          />

          <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
            <Button
              fullWidth
              variant="outlined"
              onClick={handleClose}
              sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 900 }}
            >
              Cancel
            </Button>
            <Button
              fullWidth
              variant="contained"
              disabled={!canSubmit}
              onClick={handleSubmit}
              sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 900 }}
            >
              {loading ? "Saving..." : "Save Account"}
            </Button>
          </Box>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}