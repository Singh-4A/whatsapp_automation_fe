import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Pagination,
  Stack,
  Typography,
  TextField,
  Tooltip,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";

import WhatsAppAddModal from "./WhatsAppAddModal";
import { getWhatsAppByBusiness } from "../../api/whatsapp.api";
// import { getWhatsAppAccounts, setWhatsAppActive } from "../../../api/whatsapp.api";

export default function WhatsAppAccounts() {
  const [openAdd, setOpenAdd] = useState(false);

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [page, setPage] = useState(1);
  const limit = 10;
  const [q, setQ] = useState("");

  const [activatingId, setActivatingId] = useState("");

  const activeRow = useMemo(() => rows.find((r) => r.isActive), [rows]);

  const fetchList = async (opts = {}) => {
    const nextPage = opts.page ?? page;
    const nextQ = opts.q ?? q;

    try {
      setLoading(true);
      const res = await getWhatsAppByBusiness({ page: nextPage, limit, q: nextQ });
      setRows(res?.data ?? []);
      setMeta(res?.meta ?? { page: 1, limit, total: 0, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList({ page, q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const onSearch = () => {
    setPage(1);
    fetchList({ page: 1, q });
  };

  const onReset = () => {
    setQ("");
    setPage(1);
    fetchList({ page: 1, q: "" });
  };

  const onSetActive = async (id) => {
    try {
      setActivatingId(id);
      await setWhatsAppActive(id);
      fetchList({ page, q });
    } finally {
      setActivatingId("");
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Box>
          <Typography sx={{ fontSize: 22, fontWeight: 900, color: "#0f172a" }}>
            WhatsApp Accounts (WABA)
          </Typography>
          <Typography sx={{ color: "#64748b", fontSize: 13, mt: 0.5 }}>
            Active: <b>{activeRow?.phoneNumber || "None"}</b>
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={() => setOpenAdd(true)}
          sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 900, px: 2, py: 1.1 }}
        >
          Add WhatsApp Account
        </Button>
      </Stack>

      {/* Search */}
      <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2 }}>
        <TextField
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by phone / phoneId / wabaId"
          size="small"
          fullWidth
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
        />
        <Button
          variant="outlined"
          startIcon={<SearchRoundedIcon />}
          onClick={onSearch}
          sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 800 }}
        >
          Search
        </Button>
        <IconButton
          onClick={onReset}
          sx={{ borderRadius: "14px", border: "1px solid #E5E7EB" }}
          title="Reset"
        >
          <RefreshRoundedIcon />
        </IconButton>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* List */}
      {loading ? (
        <Typography sx={{ color: "#64748b" }}>Loading WhatsApp accounts...</Typography>
      ) : rows.length === 0 ? (
        <Card sx={{ borderRadius: "18px" }}>
          <CardContent>
            <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>
              No WhatsApp Accounts Connected
            </Typography>
            <Typography sx={{ color: "#64748b", mt: 0.5 }}>
              Add your Meta WhatsApp account details to start automation.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setOpenAdd(true)}
              sx={{ mt: 2, borderRadius: "14px", textTransform: "none", fontWeight: 900 }}
            >
              Add WhatsApp Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Stack spacing={1.3}>
            {rows.map((r) => {
              const isActive = Boolean(r.isActive);

              return (
                <Card
                  key={r.id}
                  sx={{
                    borderRadius: "18px",
                    border: isActive ? "2px solid rgba(34,197,94,0.45)" : "1px solid #E5E7EB",
                    bgcolor: isActive ? "rgba(34,197,94,0.06)" : "#fff",
                    boxShadow: "none",
                  }}
                >
                  <CardContent>
                    <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems="center">
                      <Box sx={{ flex: 1, width: "100%" }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography sx={{ fontWeight: 900, color: "#0f172a", fontSize: 16 }}>
                            {r.phoneNumber}
                          </Typography>

                          {isActive ? (
                            <Chip
                              label="Active"
                              icon={<CheckCircleRoundedIcon />}
                              color="success"
                              size="small"
                              sx={{ fontWeight: 900, borderRadius: "10px" }}
                            />
                          ) : (
                            <Chip
                              label="Inactive"
                              icon={<CancelRoundedIcon />}
                              size="small"
                              sx={{ fontWeight: 900, borderRadius: "10px" }}
                            />
                          )}
                        </Stack>

                        <Typography sx={{ color: "#64748b", fontSize: 13, mt: 0.8 }}>
                          <b>WABA ID:</b> {r.wabaId}
                        </Typography>
                        <Typography sx={{ color: "#64748b", fontSize: 13, mt: 0.4 }}>
                          <b>Phone Number ID:</b> {r.phoneNumberId}
                        </Typography>
                        <Typography sx={{ color: "#94a3b8", fontSize: 12, mt: 0.6 }}>
                          Created: {new Date(r.createdAt).toLocaleString()}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1} sx={{ width: { xs: "100%", md: "auto" } }}>
                        <Tooltip title="Set this account as Active">
                          <span style={{ width: "100%" }}>
                            <Button
                              fullWidth
                              variant={isActive ? "outlined" : "contained"}
                              startIcon={<BoltRoundedIcon />}
                              disabled={isActive || activatingId === r.id}
                              onClick={() => onSetActive(r.id)}
                              sx={{
                                borderRadius: "14px",
                                textTransform: "none",
                                fontWeight: 900,
                                px: 2,
                                py: 1.0,
                              }}
                            >
                              {isActive ? "Active" : activatingId === r.id ? "Activating..." : "Set Active"}
                            </Button>
                          </span>
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              );
            })}
          </Stack>

          {/* Pagination */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
            <Typography sx={{ color: "#64748b", fontSize: 13, fontWeight: 700 }}>
              Total: {meta.total || rows.length}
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

      {/* Add Modal */}
      <WhatsAppAddModal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        onCreated={() => {
          setPage(1);
          fetchList({ page: 1, q: "" });
        }}
      />
    </Box>
  );
}
