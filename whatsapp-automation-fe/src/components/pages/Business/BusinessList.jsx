import React, { useEffect, useMemo, useState } from "react";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Avatar,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  IconButton,
  Tooltip,
  Pagination,
  Skeleton,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
} from "@mui/material";

import BusinessIcon from "@mui/icons-material/Business";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import GridViewIcon from "@mui/icons-material/GridView";
import TableRowsIcon from "@mui/icons-material/TableRows";

import { getBusinesses } from "../../api/bussines.api";
import BusinessCreateModal from "./BusinessCreateModal";

const VERIFIED_OPTIONS = ["", "VERIFIED", "NOT_VERIFIED"];

export default function BusinessList() {
  const navigate = useNavigate();

  // ✅ toggle view like campaigns
  const [view, setView] = useState("grid"); // "grid" | "table"

  // ✅ filters
  const [q, setQ] = useState("");
  const [verifiedFilter, setVerifiedFilter] = useState("");
  const [page, setPage] = useState(1);

  // limits
  const gridLimit = 9;
  const tableLimit = 10;

  // ✅ data
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  // ✅ create modal
  const [openCreate, setOpenCreate] = useState(false);

  // ✅ active business local
  const [activeBusinessId, setActiveBusinessId] = useState("");

  // ✅ debounce search (Campaigns style)
  const [searchValue, setSearchValue] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(searchValue), 350);
    return () => clearTimeout(t);
  }, [searchValue]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === activeBusinessId) || null,
    [businesses, activeBusinessId]
  );

  const headerRightCount = useMemo(
    () => `${meta?.total || 0} businesses`,
    [meta?.total]
  );

  const verifiedChip = (v) => {
    if (v)
      return {
        bgcolor: "rgba(46,125,50,0.12)",
        color: "#2e7d32",
      };
    return {
      bgcolor: "rgba(148,163,184,0.18)",
      color: "#334155",
    };
  };

  const fetchAll = async ({ p = page, query = q, vf = verifiedFilter } = {}) => {
    try {
      setLoading(true);

      const verified =
        vf === "VERIFIED" ? true : vf === "NOT_VERIFIED" ? false : undefined;

      const limit = view === "table" ? tableLimit : gridLimit;

      const res = await getBusinesses({
        page: p,
        limit,
        q: query,
        ...(verified !== undefined ? { verified } : {}),
      });

      const list = Array.isArray(res?.data) ? res.data : [];
      const m = res?.meta || {};

      setBusinesses(list);
      setMeta({
        total: m.total ?? list.length,
        totalPages: m.totalPages ?? 1,
      });

      if (!activeBusinessId && list.length > 0) setActiveBusinessId(list[0].id);
    } finally {
      setLoading(false);
    }
  };

  // when filters/view change => reset page + refetch
  useEffect(() => {
    setPage(1);
    fetchAll({ p: 1, query: q, vf: verifiedFilter });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, verifiedFilter, view]);

  // when page changes
  useEffect(() => {
    fetchAll({ p: page, query: q, vf: verifiedFilter });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, background: "#f6f8fb", minHeight: "100vh" }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: "rgba(32, 193, 142, 0.18)", color: "#20c18e" }}>
            <BusinessIcon />
          </Avatar>

          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Businesses
            </Typography>

            {activeBusiness ? (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Active: <b>{activeBusiness.name}</b>
              </Typography>
            ) : (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                No active business selected
              </Typography>
            )}
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            sx={{
              borderRadius: 2,
              bgcolor: "#20c18e",
              "&:hover": { bgcolor: "#18a97c" },
              textTransform: "none",
              fontWeight: 700,
            }}
            onClick={() => setOpenCreate(true)}
          >
            Add Business
          </Button>

          {/* ✅ Toggle grid/table like campaigns */}
          <ToggleButtonGroup
            exclusive
            value={view}
            onChange={(_, v) => v && setView(v)}
            sx={{ "& .MuiToggleButton-root": { borderRadius: 2, px: 1.2 } }}
          >
            <ToggleButton value="grid">
              <GridViewIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="table">
              <TableRowsIcon fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Stack>

      {/* Filters (Campaign style) */}
      <Card sx={{ borderRadius: 3, mb: 2 }}>
        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 220px" },
              gap: 2,
              alignItems: "center",
            }}
          >
            <TextField
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search by business / phone / email..."
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "text.secondary" }} />
                  </InputAdornment>
                ),
              }}
            />






            <Box
              sx={{
                height: 44,
                borderRadius: 999,
                bgcolor: "#eef1f4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
              }}
            >
              {loading ? <Skeleton width={90} /> : headerRightCount}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* ✅ GRID VIEW */}
      {view === "grid" ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
            gap: 2,
          }}
        >
          {(loading ? Array.from({ length: gridLimit }) : businesses).map((b, idx) => {
            const isActive = b?.id === activeBusinessId;

            return (
              <Card key={b?.id || idx} sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Typography sx={{ fontWeight: 900, pr: 1 }} noWrap>
                      {loading ? <Skeleton width={180} /> : (b?.name || "—")}
                    </Typography>

                    {loading ? (
                      <Skeleton width={70} height={26} />
                    ) : isActive ? (
                      <Chip
                        size="small"
                        icon={<StarRoundedIcon sx={{ fontSize: 16 }} />}
                        label="Active"
                        sx={{
                          borderRadius: 999,
                          fontWeight: 900,
                          bgcolor: "rgba(32,193,142,0.14)",
                          color: "#18a97c",
                        }}
                      />
                    ) : null}
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap">
                    {loading ? (
                      <Skeleton width={110} height={24} />
                    ) : (
                      <Chip
                        size="small"
                        label={b?.verified ? "Verified" : "Not Verified"}
                        sx={{ borderRadius: 999, fontWeight: 900, ...verifiedChip(Boolean(b?.verified)) }}
                      />
                    )}
                  </Stack>

                  <Box sx={{ mt: 1.2 }}>
                    <Stack spacing={0.9}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <PhoneOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "#334155" }}>
                          {loading ? <Skeleton width={140} /> : (b?.phone || "—")}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <EmailOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "#334155" }}>
                          {loading ? <Skeleton width={200} /> : (b?.email || "—")}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <LocationOnOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />

                        <Typography
                          sx={{
                            fontSize: 13,
                            fontWeight: 800,
                            color: "#334155",
                            maxWidth: 240,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {loading ? (
                            <Skeleton width={180} />
                          ) : (
                            b?.address
                              ? `${b.address}${b.city ? `, ${b.city}` : ""}`
                              : "—"
                          )}
                        </Typography>
                      </Stack>
                      {!loading && b?.businessType && (
                        <Chip
                          size="small"
                          label={b.businessType}
                          sx={{
                            borderRadius: 999,
                            fontWeight: 800,
                            bgcolor: "rgba(59,130,246,0.12)",
                            color: "#2563eb",
                          }}
                        />
                      )}
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CheckCircleRoundedIcon
                          sx={{ fontSize: 18, color: b?.verified ? "#2e7d32" : "#94a3b8" }}
                        />
                        <Typography sx={{ fontSize: 13, fontWeight: 900, color: "#334155" }}>
                          {loading ? <Skeleton width={120} /> : (b?.verified ? "Verified business" : "Not verified")}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>

                  <Divider sx={{ my: 1.4 }} />

                  <Stack direction="row" justifyContent="flex-end" spacing={1}>
                    <Tooltip title="View">
                      <span>
                        <IconButton
                          size="small"
                          disabled={loading}
                          onClick={() => navigate(`/business/${b.id}`)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>

                    <Tooltip title={isActive ? "Active" : "Set Active"}>
                      <span>
                        <IconButton
                          size="small"
                          disabled={loading}
                          onClick={() => setActiveBusinessId(b.id)}
                          sx={{
                            bgcolor: isActive ? "rgba(32,193,142,0.18)" : "rgba(32,193,142,0.12)",
                            border: "1px solid rgba(32,193,142,0.24)",
                            "&:hover": { bgcolor: "rgba(32,193,142,0.20)" },
                          }}
                        >
                          <StarRoundedIcon fontSize="small" sx={{ color: "#18a97c" }} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      ) : (
        /* ✅ TABLE VIEW */
        <TableContainer component={Paper} sx={{ borderRadius: 3, overflow: "hidden" }}>
          <Table>
            <TableHead>
              <TableRow>

                <TableCell sx={{ fontWeight: 900 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Phone</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Address</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Verified</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Active</TableCell>
                <TableCell sx={{ fontWeight: 900 }} align="right">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {(loading ? Array.from({ length: tableLimit }) : businesses).map((b, idx) => {
                const isActive = b?.id === activeBusinessId;

                return (
                  <TableRow key={b?.id || idx} hover>
                    <TableCell sx={{ fontWeight: 800 }}>
                      {loading ? <Skeleton width={180} /> : (b?.name || "—")}
                    </TableCell>
                    <TableCell>
                      {loading ? <Skeleton width={140} /> : (b?.phone || "—")}
                    </TableCell>
                    <TableCell>
                      {loading ? <Skeleton width={200} /> : (b?.email || "—")}

                    </TableCell>

                    <TableCell>
                      {loading ? (
                        <Skeleton width={200} />
                      ) : (
                        b?.address
                          ? `${b.address}${b.city ? `, ${b.city}` : ""}`
                          : "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {loading ? (
                        <Skeleton width={90} height={26} />
                      ) : (
                        <Chip
                          size="small"
                          label={b?.verified ? "Verified" : "Not Verified"}
                          sx={{ borderRadius: 999, fontWeight: 900, ...verifiedChip(Boolean(b?.verified)) }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {loading ? (
                        <Skeleton width={70} height={26} />
                      ) : (
                        isActive ? (
                          <Chip
                            size="small"
                            label="Active"
                            sx={{
                              borderRadius: 999,
                              fontWeight: 900,
                              bgcolor: "rgba(32,193,142,0.14)",
                              color: "#18a97c",
                            }}
                          />
                        ) : (
                          <Chip
                            size="small"
                            label="—"
                            sx={{ borderRadius: 999, fontWeight: 900, bgcolor: "rgba(0,0,0,0.06)" }}
                          />
                        )
                      )}
                    </TableCell>

                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Tooltip title="View">
                          <span>
                            <IconButton
                              size="small"
                              disabled={loading}
                              onClick={() => navigate(`/business/${b.id}`)}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title={isActive ? "Active" : "Set Active"}>
                          <span>
                            <IconButton
                              size="small"
                              disabled={loading}
                              onClick={() => setActiveBusinessId(b.id)}
                              sx={{
                                bgcolor: isActive ? "rgba(32,193,142,0.18)" : "rgba(32,193,142,0.12)",
                                border: "1px solid rgba(32,193,142,0.24)",
                                "&:hover": { bgcolor: "rgba(32,193,142,0.20)" },
                              }}
                            >
                              <StarRoundedIcon fontSize="small" sx={{ color: "#18a97c" }} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Pagination */}
      <Stack direction="row" justifyContent="center" sx={{ mt: 3 }}>
        <Pagination
          count={Math.max(meta?.totalPages || 1, 1)}
          page={page}
          onChange={(_, p) => setPage(p)}
          shape="rounded"
          color="primary"
        />
      </Stack>

      {/* Create Modal */}
      <BusinessCreateModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={() => {
          setPage(1);
          setSearchValue("");
          setQ("");
          fetchAll({ p: 1, query: "", vf: verifiedFilter });
        }}
      />
    </Box>
  );
}
