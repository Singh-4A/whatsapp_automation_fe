import React from "react";
import { Box, Card, CardContent, Skeleton, Stack } from "@mui/material";

export default function CampaignsSkeleton() {
  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Skeleton variant="circular" width={44} height={44} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="25%" height={32} />
          <Skeleton variant="text" width="45%" height={20} />
        </Box>
        <Skeleton variant="rounded" width={160} height={40} />
      </Stack>

      <Card sx={{ borderRadius: 3 }}>
        <CardContent>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 220px" },
              gap: 2,
              alignItems: "center",
            }}
          >
            <Skeleton variant="rounded" height={52} />
            <Skeleton variant="rounded" height={52} />
            <Skeleton variant="rounded" height={44} />
          </Box>

          <Box
            sx={{
              mt: 2,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
              gap: 2,
            }}
          >
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" height={170} />
            ))}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
