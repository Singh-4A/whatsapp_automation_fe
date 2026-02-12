import React from "react";
import { Box, Card, CardContent, Skeleton, Stack } from "@mui/material";

export default function WhatsAppCampaignSkeleton() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        p: { xs: 2, md: 4 },
        background:
          "radial-gradient(1200px 600px at 10% 10%, rgba(37, 211, 102, 0.18), transparent), radial-gradient(900px 500px at 90% 20%, rgba(33, 150, 243, 0.12), transparent), #0b1220",
      }}
    >
      <Box sx={{ maxWidth: 1100, mx: "auto" }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <Skeleton variant="circular" width={46} height={46} />
          <Box sx={{ flex: 1 }}>
            <Skeleton variant="text" width="35%" height={34} />
            <Skeleton variant="text" width="60%" height={22} />
          </Box>
        </Stack>

        <Card
          sx={{
            borderRadius: 4,
            overflow: "hidden",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.03))",
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
          }}
        >
          <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <Skeleton variant="text" width="25%" height={26} />
            <Box
              sx={{
                mt: 2,
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2,
              }}
            >
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="rounded" height={56} />
            </Box>

            <Skeleton variant="rounded" height={56} sx={{ mt: 3 }} />

            <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mt: 3 }}>
              <Skeleton variant="rounded" height={92} sx={{ flex: 1 }} />
              <Skeleton variant="rounded" height={52} sx={{ width: { xs: "100%", md: 220 } }} />
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
