import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Stack,
  IconButton,
  Button,
  Divider,
  Skeleton,
  Chip,
} from "@mui/material";

import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import PhoneIphoneRoundedIcon from "@mui/icons-material/PhoneIphoneRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import CampaignRoundedIcon from "@mui/icons-material/CampaignRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import { getCampaignDashboard } from "../../api/dashboard.api";



// ✅ small helper (safe number)
const n = (v) => (v === null || v === undefined ? 0 : Number(v));

function StatCard({ title, value, sub, icon, accent = "#2563eb", loading }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 2.5,
        border: "1px solid #E5E7EB",
      }}
    >
      <CardContent sx={{ p: 1.8 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography sx={{ color: "#64748b", fontWeight: 700, fontSize: 12 }}>
              {title}
            </Typography>

            {loading ? (
              <Skeleton width={50} height={28} />
            ) : (
              <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
                {value}
              </Typography>
            )}

            {sub && (
              <Typography sx={{ color: "#0f766e", fontSize: 11, fontWeight: 600 }}>
                {sub}
              </Typography>
            )}
          </Box>

          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: `${accent}14`,
              color: accent,
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}


function ActionTile({ title, icon, bg, onClick }) {
  return (
    <Button
      onClick={onClick}
      variant="contained"
      disableElevation
      sx={{
        width: "100%",
        height: 76,
        borderRadius: 2.5,
        textTransform: "none",
        fontWeight: 700,
        fontSize: 12,
        bgcolor: bg,
        "&:hover": { bgcolor: bg },
        display: "flex",
        gap: 0.6,
        flexDirection: "column",
      }}
    >
      {icon}
      {title}
    </Button>
  );
}

export default function Dashboard() {
  // ✅ change this tenantId source as per your app:
  // option-1: from localStorage
  const tenantId = useMemo(
    () => localStorage.getItem("tenantId") || "48faf83f-152f-406e-ae8c-65bcbdb0954a",
    []
  );

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, read: 0, failed: 0, readRate: "0.00" });
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getCampaignDashboard(tenantId);
        if (!alive) return;

        const d = res?.data || {};
        setStats({
          total: n(d.total),
          read: n(d.read),
          failed: n(d.failed),
          readRate: String(d.readRate ?? "0.00"),
        });
      } catch (e) {
        if (!alive) return;
        setError(e?.response?.data?.message || "Failed to load dashboard");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [tenantId]);

  return (
    <Box>
      {/* Header row (like screenshot) */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        alignItems={{ xs: "flex-start", md: "center" }}
        justifyContent="space-between"
        gap={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Stack direction="row" alignItems="center" gap={1}>
            <Typography sx={{ fontSize: 22, fontWeight: 900 }}>
              Dashboard
            </Typography>
            <Chip label="v2.0.0" size="small" sx={{ fontWeight: 800 }} />
          </Stack>
          <Typography sx={{ color: "#64748b", fontWeight: 600, mt: 0.5 }}>
            Overview of your WhatsApp automation activities
          </Typography>
        </Box>

        <Stack direction="row" gap={1} alignItems="center">
          <IconButton
            sx={{
              border: "1px solid #E5E7EB",
              borderRadius: 2,
              bgcolor: "#fff",
            }}
          >
            <AutoAwesomeRoundedIcon />
          </IconButton>

          <Button
            variant="contained"
            disableElevation
            sx={{
              borderRadius: 2.5,
              textTransform: "none",
              fontWeight: 900,
            }}
          >
            Upgrade
          </Button>
        </Stack>
      </Stack>

      {/* Banner */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 4,
          overflow: "hidden",
          border: "1px solid #E5E7EB",
          mb: 2.5,
          background:
            "linear-gradient(90deg, rgba(37,99,235,0.9), rgba(147,51,234,0.75))",
        }}
      >
        <Box
          sx={{
            px: { xs: 2.2, md: 3 },
            py: { xs: 2.2, md: 3 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            color: "white",
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 22, fontWeight: 800 }}>
              Welcome back!
            </Typography>

            <Typography sx={{ opacity: 0.9, fontWeight: 500, fontSize: 13, mt: 0.4 }}>
              Here's what's happening with your WhatsApp automation today.
            </Typography>

          </Box>

          <Box
            sx={{
              width: 78,
              height: 78,
              borderRadius: 3,
              bgcolor: "rgba(255,255,255,0.18)",
              display: { xs: "none", md: "grid" },
              placeItems: "center",
              backdropFilter: "blur(8px)",
            }}
          >
            <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 38 }} />
          </Box>
        </Box>
      </Card>

      {error ? (
        <Card
          elevation={0}
          sx={{ border: "1px solid #FCA5A5", bgcolor: "#FEF2F2", borderRadius: 3, mb: 2 }}
        >
          <CardContent>
            <Typography sx={{ fontWeight: 900, color: "#991B1B" }}>{error}</Typography>
          </CardContent>
        </Card>
      ) : null}

      {/* Stats cards row */}
      <Grid container spacing={2.2} sx={{ mb: 2.2 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Messages Sent"
            value={stats.total}
            sub="Total Messages"
            icon={<SendRoundedIcon />}
            accent="#2563eb"
            loading={loading}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Read"
            value={stats.read}
            sub={`Read rate: ${stats.readRate}%`}
            icon={<BarChartRoundedIcon />}
            accent="#16a34a"
            loading={loading}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Failed"
            value={stats.failed}
            sub="Delivery failed"
            icon={<CampaignRoundedIcon />}
            accent="#f97316"
            loading={loading}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Contacts"
            value={0}
            sub="All contacts"
            icon={<PeopleAltRoundedIcon />}
            accent="#9333ea"
            loading={false}
          />
        </Grid>
      </Grid>

      {/* Bottom section: Recent + Actions */}
      <Grid container spacing={2.2}>
        {/* Recent Activity */}
        <Grid item xs={12} md={7}>
          <Card
            elevation={0}
            sx={{ borderRadius: 4, border: "1px solid #E5E7EB", height: "100%" }}
          >
            <CardContent sx={{ p: 2.4 }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" alignItems="center" gap={1}>
                  <HistoryRoundedIcon sx={{ color: "#64748b" }} />
                  <Typography sx={{ fontWeight: 900, fontSize: 16 }}>
                    Recent Activity
                  </Typography>
                </Stack>
                <Button
                  variant="text"
                  sx={{ textTransform: "none", fontWeight: 900 }}
                >
                  View All
                </Button>
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ fontWeight: 900, color: "#0f172a" }}>
                  No recent activities
                </Typography>
                <Typography sx={{ color: "#64748b", fontWeight: 600, mt: 0.6 }}>
                  Activities will appear here as you use the app
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={5}>
          <Card
            elevation={0}
            sx={{ borderRadius: 4, border: "1px solid #E5E7EB", height: "100%" }}
          >
            <CardContent sx={{ p: 2.4 }}>
              <Typography sx={{ fontWeight: 900, fontSize: 16, mb: 2 }}>
                Quick Actions
              </Typography>

              <Grid container spacing={1.4}>
                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Send Bulk\nMessage"}
                    icon={<SendRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#2563eb"
                    onClick={() => alert("Go to Campaigns / Bulk")}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Add\nDevice"}
                    icon={<PhoneIphoneRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#16a34a"
                    onClick={() => alert("Go to WhatsApp / Devices")}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Create\nTemplate"}
                    icon={<DescriptionRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#f97316"
                    onClick={() => alert("Go to Templates")}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Import\nContacts"}
                    icon={<PeopleAltRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#9333ea"
                    onClick={() => alert("Go to Contacts")}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Chatbot"}
                    icon={<ChatBubbleOutlineRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#4f46e5"
                    onClick={() => alert("Go to Chatbot")}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <ActionTile
                    title={"Reports"}
                    icon={<BarChartRoundedIcon sx={{ fontSize: 18 }} />}
                    bg="#ec4899"
                    onClick={() => alert("Open Reports")}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
