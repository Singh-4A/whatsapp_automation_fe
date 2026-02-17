import { Box, Skeleton, Stack } from "@mui/material";

function AgentsSkeleton() {
  return (
    <Box
      sx={{
        borderRadius: 4,
        border: "1px solid #eef2f7",
        background: "#fff",
        p: 2,
      }}
    >
      {/* Top row skeleton like your screenshot */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Skeleton variant="circular" width={44} height={44} />
          <Box>
            <Skeleton variant="text" width={220} height={26} />
            <Skeleton variant="text" width={320} height={18} />
          </Box>
        </Stack>

        <Skeleton variant="rounded" width={160} height={40} sx={{ borderRadius: 3 }} />
      </Stack>

      {/* Filter/search row skeleton */}
      <Stack direction={{ xs: "column", md: "row" }} gap={2} sx={{ mb: 2 }}>
        <Skeleton variant="rounded" height={52} sx={{ flex: 1, borderRadius: 3 }} />
        <Skeleton variant="rounded" height={52} sx={{ width: { xs: "100%", md: 260 }, borderRadius: 3 }} />
        <Skeleton variant="rounded" height={52} sx={{ width: { xs: "100%", md: 180 }, borderRadius: 3 }} />
      </Stack>

      {/* Cards grid skeleton */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" },
          gap: 2,
        }}
      >
        {Array.from({ length: 9 }).map((_, idx) => (
          <Box
            key={idx}
            sx={{
              border: "1px solid #eef2f7",
              borderRadius: 4,
              overflow: "hidden",
              p: 2,
              background: "#fff",
            }}
          >
            <Skeleton variant="rounded" height={26} sx={{ borderRadius: 2, mb: 1 }} />
            <Skeleton variant="rounded" height={18} sx={{ borderRadius: 2, width: "70%", mb: 2 }} />

            <Skeleton variant="rounded" height={140} sx={{ borderRadius: 4, mb: 2 }} />

            <Stack direction="row" gap={1}>
              <Skeleton variant="rounded" width={90} height={26} sx={{ borderRadius: 99 }} />
              <Skeleton variant="rounded" width={110} height={26} sx={{ borderRadius: 99 }} />
            </Stack>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default AgentsSkeleton;