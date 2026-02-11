import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
  TextField,
  IconButton,
  Pagination,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";

import { getBusinesses } from "../../api/bussines.api";
import BusinessCreateModal from "./BusinessCreateModal";

export default function BusinessList() {
  const navigate = useNavigate();

  // ✅ Pagination
  const [page, setPage] = useState(1);
  const limit = 10;
  const [q, setQ] = useState("");

  // ✅ Data
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // ✅ Modal
  const [openCreate, setOpenCreate] = useState(false);

  // ✅ Active business id (optional: backend se aayega future me)
  const [activeBusinessId, setActiveBusinessId] = useState("");

  const fetchAll = async (opts = {}) => {
    const nextPage = opts.page ?? page;
    const nextQ = opts.q ?? q;

    try {
      setLoading(true);

      const listRes = await getBusinesses({ page: nextPage, limit, q: nextQ });

      const listRows = listRes?.data ?? [];
      const m = listRes?.meta ?? {};

      setBusinesses(Array.isArray(listRows) ? listRows : []);

      setMeta({
        page: m.page ?? nextPage,
        limit: m.limit ?? limit,
        total: m.total ?? 0,
        totalPages: m.totalPages ?? 1,
        hasNext: Boolean(m.hasNext),
        hasPrev: Boolean(m.hasPrev),
      });

      // ✅ optional: set default active business if empty
      // (if you don't want auto active, remove this block)
      if (!activeBusinessId && Array.isArray(listRows) && listRows.length > 0) {
        setActiveBusinessId(listRows[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll({ page, q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === activeBusinessId) || null,
    [businesses, activeBusinessId]
  );

  const handleSearch = () => {
    setPage(1);
    fetchAll({ page: 1, q });
  };

  const handleReset = () => {
    setQ("");
    setPage(1);
    fetchAll({ page: 1, q: "" });
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: 22, fontWeight: 900, color: "#0f172a" }}>
            Businesses
          </Typography>

          {activeBusiness ? (
            <Typography sx={{ mt: 0.5, color: "#64748b", fontSize: 13 }}>
              Active: <b>{activeBusiness.name}</b>
            </Typography>
          ) : (
            <Typography sx={{ mt: 0.5, color: "#64748b", fontSize: 13 }}>
              No active business selected
            </Typography>
          )}
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={() => setOpenCreate(true)}
          sx={{
            borderRadius: "14px",
            px: 2,
            py: 1.1,
            textTransform: "none",
            fontWeight: 800,
          }}
        >
          Add Business
        </Button>
      </Box>

      {/* Search */}
      <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2 }}>
        <TextField
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search business by name / phone / email"
          size="small"
          fullWidth
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSearch();
          }}
        />

        <Button
          variant="outlined"
          startIcon={<SearchRoundedIcon />}
          onClick={handleSearch}
          sx={{
            borderRadius: "14px",
            textTransform: "none",
            fontWeight: 800,
            px: 2,
          }}
        >
          Search
        </Button>

        <IconButton
          onClick={handleReset}
          sx={{ borderRadius: "14px", border: "1px solid #E5E7EB" }}
          title="Reset"
        >
          <RefreshRoundedIcon />
        </IconButton>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* Body */}
      {loading ? (
        <Typography sx={{ color: "#64748b" }}>Loading businesses...</Typography>
      ) : businesses.length === 0 ? (
        <Card sx={{ borderRadius: "18px" }}>
          <CardContent>
            <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>
              No Businesses Found
            </Typography>
            <Typography sx={{ color: "#64748b", mt: 0.5 }}>
              Create your first business to start using WhatsApp automation.
            </Typography>

            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setOpenCreate(true)}
              sx={{
                mt: 2,
                borderRadius: "14px",
                textTransform: "none",
                fontWeight: 800,
              }}
            >
              Create Business
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Grid container spacing={2}>
            {businesses.map((b) => {
              const isActive = b.id === activeBusinessId;

              return (
                <Grid item xs={12} md={6} lg={4} key={b.id}>
                  <Card
                    sx={{
                      borderRadius: "18px",
                      border: isActive
                        ? "2px solid rgba(43, 179, 163, 0.55)"
                        : "1px solid #E5E7EB",
                      bgcolor: isActive ? "rgba(43, 179, 163, 0.06)" : "#fff",
                      boxShadow: "none",
                      transition: "transform 120ms ease",
                      "&:hover": { transform: "translateY(-2px)" },
                    }}
                  >
                    <CardContent>
                      {/* Title + Badge */}
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                      >
                        <Typography
                          sx={{
                            fontSize: 16,
                            fontWeight: 900,
                            color: "#0f172a",
                          }}
                        >
                          {b.name || "—"}
                        </Typography>

                        {isActive ? (
                          <Chip
                            label="Active"
                            size="small"
                            sx={{
                              fontWeight: 900,
                              borderRadius: "10px",
                              bgcolor: "rgba(43, 179, 163, 0.18)",
                            }}
                          />
                        ) : null}
                      </Stack>

                      {/* Details */}
                      <Stack spacing={1} sx={{ mt: 1.5 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <PhoneOutlinedIcon sx={{ fontSize: 18, color: "#64748b" }} />
                          <Typography
                            sx={{ fontSize: 13, color: "#334155", fontWeight: 700 }}
                          >
                            {b.phone || "—"}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={1} alignItems="center">
                          <EmailOutlinedIcon sx={{ fontSize: 18, color: "#64748b" }} />
                          <Typography
                            sx={{ fontSize: 13, color: "#334155", fontWeight: 700 }}
                          >
                            {b.email || "—"}
                          </Typography>
                        </Stack>

                        <Stack direction="row" spacing={1} alignItems="center">
                          <CheckCircleRoundedIcon
                            sx={{
                              fontSize: 18,
                              color: b.verified ? "primary.main" : "#94a3b8",
                            }}
                          />
                          <Typography
                            sx={{ fontSize: 13, color: "#334155", fontWeight: 800 }}
                          >
                            {b.verified ? "Verified" : "Not Verified"}
                          </Typography>
                        </Stack>
                      </Stack>

                      {/* Actions */}
                      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                        <Button
                          fullWidth
                          variant={isActive ? "outlined" : "contained"}
                          onClick={() => setActiveBusinessId(b.id)}
                          sx={{
                            borderRadius: "14px",
                            textTransform: "none",
                            fontWeight: 900,
                            py: 1.0,
                          }}
                        >
                          {isActive ? "Active" : "Set Active"}
                        </Button>

                        <Button
                          fullWidth
                          variant="outlined"
                          startIcon={<VisibilityOutlinedIcon />}
                          onClick={() => navigate(`/business/${b.id}`)}
                          sx={{
                            borderRadius: "14px",
                            textTransform: "none",
                            fontWeight: 900,
                            py: 1.0,
                          }}
                        >
                          View
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          {/* Pagination footer */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mt: 2,
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Typography sx={{ color: "#64748b", fontSize: 13, fontWeight: 700 }}>
              Total: {meta.total}
            </Typography>

            <Pagination
              count={meta.totalPages || 1}
              page={page}
              onChange={(e, val) => setPage(val)}
              shape="rounded"
            />
          </Box>
        </>
      )}

      <BusinessCreateModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={() => {
          setPage(1);
          fetchAll({ page: 1, q: "" });
        }}
      />
    </Box>
  );
}
