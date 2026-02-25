import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Divider,
  Chip,
  Grid,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import { getBusinessById } from "../../api/bussines.api";
import { getWhatsAppByBusinessId } from "../../api/whatsapp.api";

export default function BusinessView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState(null);
  const [whatsapp, setWhatsapp] = useState(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        // ✅ 1) Business details
        const bizRes = await getBusinessById(id);
        const biz = bizRes?.data || null;

        if (!mounted) return;
        setBusiness(biz);

        // ✅ 2) WhatsApp (optional)
        const waRes = await getWhatsAppByBusinessId(id).catch(() => null);
        const waRow = waRes?.data?.[0] || null;

        if (!mounted) return;

        setWhatsapp(
          waRow
            ? {
                id: waRow.id,
                phoneNumber: waRow.phoneNumber,
                phoneNumberId: waRow.phoneNumberId,
                wabaId: waRow.wabaId,
                isActive: waRow.isActive,
              }
            : null
        );
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">Loading business...</Typography>
      </Box>
    );
  }

  if (!business) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">Business not found</Typography>
        <Button onClick={() => navigate("/business")} sx={{ mt: 2 }}>
          Back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} mb={2}>
        <Button
          startIcon={<ArrowBackRoundedIcon />}
          onClick={() => navigate("/business")}
          sx={{ textTransform: "none", fontWeight: 800 }}
        >
          Back
        </Button>

        <Typography sx={{ fontSize: 22, fontWeight: 900 }}>
          Business Details
        </Typography>
      </Stack>

      <Grid container spacing={2}>
        {/* Business Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: "18px" }}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <BusinessRoundedIcon color="primary" />
                  <Typography sx={{ fontSize: 18, fontWeight: 900 }}>
                    {business.name}
                  </Typography>

                  <Chip
                    size="small"
                    label={business.verified ? "Verified" : "Not Verified"}
                    color={business.verified ? "success" : "default"}
                  />
                </Stack>

                <Divider />

                <Stack direction="row" spacing={1} alignItems="center">
                  <PhoneOutlinedIcon color="action" />
                  <Typography fontWeight={700}>{business.phone || "—"}</Typography>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                  <EmailOutlinedIcon color="action" />
                  <Typography fontWeight={700}>{business.email || "—"}</Typography>
                </Stack>

                <Typography sx={{ fontSize: 13, color: "#64748b" }}>
                  GST Number: {business.gstNumber || "—"}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* WhatsApp Card */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: "18px" }}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <WhatsAppIcon color="success" />
                  <Typography sx={{ fontSize: 18, fontWeight: 900 }}>
                    WhatsApp Account
                  </Typography>

                  {whatsapp?.isActive ? (
                    <Chip
                      size="small"
                      label="Active"
                      color="success"
                      icon={<CheckCircleRoundedIcon />}
                    />
                  ) : null}
                </Stack>

                <Divider />

                {!whatsapp ? (
                  <Typography sx={{ color: "#64748b", fontWeight: 700 }}>
                    WhatsApp not connected for this business.
                  </Typography>
                ) : (
                  <>
                    <Typography fontWeight={700}>
                      Phone: {whatsapp.phoneNumber || "—"}
                    </Typography>
                    <Typography fontWeight={700}>
                      Phone ID: {whatsapp.phoneNumberId || "—"}
                    </Typography>
                    <Typography fontWeight={700}>
                      WABA ID: {whatsapp.wabaId || "—"}
                    </Typography>
                  </>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
