import { AppBar, Toolbar, IconButton, Typography, Box } from "@mui/material";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";

export default function TopbarMui({ onMenu }) {
  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "white",
        borderBottom: "1px solid #E5E7EB",
        color: "#0f172a",
      }}
    >
      <Toolbar sx={{ gap: 1 }}>
        <IconButton
          onClick={onMenu}
          sx={{ display: { xs: "inline-flex", md: "none" } }}
        >
          <MenuRoundedIcon />
        </IconButton>

        <Typography fontWeight={900}>WhatsApp Automation</Typography>

        <Box sx={{ flex: 1 }} />
      </Toolbar>
    </AppBar>
  );
}
