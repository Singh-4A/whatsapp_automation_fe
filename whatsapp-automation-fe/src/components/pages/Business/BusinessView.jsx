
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
import QrCode2Icon from "@mui/icons-material/QrCode2";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DownloadIcon from "@mui/icons-material/Download";

import QRCode from "react-qr-code";

import { getBusinessById } from "../../api/bussines.api";
import { getWhatsAppByBusinessId } from "../../api/whatsapp.api";

export default function BusinessView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState(null);
  const [whatsapp, setWhatsapp] = useState(null);

  // Public menu URL
  const menuUrl = `${window.location.origin}/menu/${encodeURIComponent(id)}`;

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        // 1. Business details
        const bizRes = await getBusinessById(id);
        const biz = bizRes?.data || null;

        if (!mounted) return;

        setBusiness(biz);

        // 2. WhatsApp details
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

      } catch (error) {
        console.error("Business load error:", error);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  // Copy public menu link
  const copyMenuLink = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      alert("Menu link copied successfully!");
    } catch (error) {
      console.error("Copy failed:", error);
      alert("Unable to copy menu link.");
    }
  };

  // Open public menu
  const openMenu = () => {
    window.open(menuUrl, "_blank", "noopener,noreferrer");
  };

  // Download QR Code
  const downloadQR = () => {
    const svg = document.getElementById("business-menu-qr");

    if (!svg) return;

    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);

    const blob = new Blob(
      ['<?xml version="1.0" standalone="no"?>\r\n', source],
      { type: "image/svg+xml;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${business?.name || "business"}-menu-qr.svg`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">
          Loading business...
        </Typography>
      </Box>
    );
  }

  if (!business) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">
          Business not found
        </Typography>

        <Button onClick={() => navigate("/business")} sx={{ mt: 2 }}>
          Back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>

      {/* Header */}
      <Stack
        direction="row"
        alignItems="center"
        spacing={2}
        mb={3}
      >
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
          <Card sx={{ borderRadius: "18px", height: "100%" }}>
            <CardContent>
              <Stack spacing={1.5}>

                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                >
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
                  <Typography fontWeight={700}>
                    {business.phone || "—"}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                  <EmailOutlinedIcon color="action" />
                  <Typography fontWeight={700}>
                    {business.email || "—"}
                  </Typography>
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
          <Card sx={{ borderRadius: "18px", height: "100%" }}>
            <CardContent>
              <Stack spacing={1.5}>

                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                >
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

        {/* PUBLIC MENU QR CODE */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: "18px", height: "100%" }}>
            <CardContent>

              <Stack spacing={2} alignItems="center">

                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{ alignSelf: "flex-start" }}
                >
                  <QrCode2Icon color="success" />

                  <Typography fontSize={18} fontWeight={900}>
                    Public Menu QR Code
                  </Typography>
                </Stack>

                <Divider sx={{ width: "100%" }} />

                <Typography
                  fontWeight={800}
                  textAlign="center"
                >
                  {business.name}
                </Typography>

                {/* QR CODE */}
                <Box
                  sx={{
                    p: 2,
                    bgcolor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 2,
                  }}
                >
                  <QRCode
                    id="business-menu-qr"
                    value={menuUrl}
                    size={200}
                    level="H"
                    bgColor="#ffffff"
                    fgColor="#111827"
                  />
                </Box>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  textAlign="center"
                >
                  Scan this QR code to view the public menu
                  and place an order.
                </Typography>

                {/* MENU URL */}
                <Box
                  sx={{
                    width: "100%",
                    bgcolor: "#f1f5f9",
                    p: 1.5,
                    borderRadius: 2,
                    overflowWrap: "anywhere",
                  }}
                >
                  <Typography
                    fontSize={12}
                    fontWeight={700}
                    color="text.secondary"
                  >
                    PUBLIC MENU LINK
                  </Typography>

                  <Typography fontSize={13}>
                    {menuUrl}
                  </Typography>
                </Box>

                {/* ACTION BUTTONS */}
                <Stack
                  direction="row"
                  spacing={1}
                  flexWrap="wrap"
                  justifyContent="center"
                >
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<ContentCopyIcon />}
                    onClick={copyMenuLink}
                  >
                    Copy Link
                  </Button>

                  <Button
                    variant="outlined"
                    startIcon={<OpenInNewIcon />}
                    onClick={openMenu}
                  >
                    Open Menu
                  </Button>

                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={downloadQR}
                  >
                    Download QR
                  </Button>
                </Stack>

              </Stack>
            </CardContent>
          </Card>
        </Grid>

      </Grid>
    </Box>
  );
}
