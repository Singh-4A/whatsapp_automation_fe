import { Box, Skeleton, Divider } from "@mui/material";

const SidebarSkeleton = () => {
  return (
    <Box sx={{ width: 260, height: "100%", p: 2 }}>
      {/* Brand Skeleton */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 2 }}>
        <Skeleton variant="circular" width={36} height={36} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="70%" height={20} />
          <Skeleton width="50%" height={15} />
        </Box>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* Menu Items Skeleton */}
      {[...Array(8)].map((_, index) => (
        <Box
          key={index}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            mb: 1.2,
            px: 1,
            py: 1,
          }}
        >
          <Skeleton variant="circular" width={28} height={28} />
          <Skeleton width="70%" height={20} />
        </Box>
      ))}

      {/* Bottom Skeleton */}
      <Box sx={{ mt: "auto" }}>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Skeleton variant="circular" width={28} height={28} />
          <Skeleton width="60%" height={20} />
        </Box>
      </Box>
    </Box>
  );
};

export default SidebarSkeleton;