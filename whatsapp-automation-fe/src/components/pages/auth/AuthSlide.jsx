import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginApi, signupApi } from "../../api/auth.api";


import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  IconButton,
  Stack,
  Alert,
  CircularProgress,
  Divider,
} from "@mui/material";

const permissionRouteMap = {
  DASHBOARD_VIEW: "/dashboard",
  BUSINESS_VIEW: "/business",
  WHATSAPP_VIEW: "/whatsapp",
  TEMPLATE_VIEW: "/templates",
  CAMPAIGN_VIEW: "/campaign",
  CHAT_VIEW: "/chat",
  PERMISSION_VIEW: "/permission",
  AGENT_MANAGEMENT_VIEW: "/agents",
  USER_MANAGEMENT_VIEW: "/users",
  SETTINGS_VIEW: "/settings",
};

import FacebookIcon from "@mui/icons-material/Facebook";
import GoogleIcon from "@mui/icons-material/Google";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import InputAdornment from "@mui/material/InputAdornment";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useAuth } from "../../../hooks/useAuth";

export default function AuthSlideMui() {
  const nav = useNavigate();
  const { login } = useAuth();

  const [rightActive, setRightActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [showInPassword, setShowInPassword] = useState(false);
  const [showUpPassword, setShowUpPassword] = useState(false);
  // Sign in
  const [inEmail, setInEmail] = useState("");
  const [inPass, setInPass] = useState("");

  // Sign up
  const [upName, setUpName] = useState("");
  const [upEmail, setUpEmail] = useState("");
  const [upPass, setUpPass] = useState("");
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = storedUser?.role === "ADMIN";

  const canSignIn = useMemo(
    () => inEmail.trim() && inPass.trim() && !loading,
    [inEmail, inPass, loading]
  );

  const canSignUp = useMemo(
    () => upName.trim() && upEmail.trim() && upPass.trim() && !loading,
    [upName, upEmail, upPass, loading]
  );

  const handleLogin = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    try {
      const res = await loginApi({ email: inEmail, password: inPass });
      const payload = res?.data?.data || res?.data || res;

      const permissions = payload.permissions || [];

      localStorage.setItem("permissions", JSON.stringify(permissions));

      login(payload);

      // ✅ First permission se redirect
      if (permissions.length > 0) {
        const firstPermission = permissions[0];
        const redirectPath = permissionRouteMap[firstPermission] || "/dashboard";
        nav(redirectPath, { replace: true });
      } else {
        nav("/no-access", { replace: true });
      }

    } catch (error) {
      setErr(error?.response?.data?.message || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  };
  const handleSignup = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    try {
      const res = await signupApi({
        name: upName,
        email: upEmail,
        password: upPass,
      });

      const payload = res?.data?.data || res?.data || res;

      console.log("SIGNUP PAYLOAD:", payload);
      console.log("SIGNUP PERMISSIONS:", payload.permissions);

      if (payload?.token && payload?.user) {
        // Save permissions
        const permissions = payload.permissions || [];

        localStorage.setItem(
          "permissions",
          JSON.stringify(permissions)
        );

        // Save token and user
        login(payload);

        // Redirect based on first permission
        if (permissions.length > 0) {
          const firstPermission = permissions[0];

          const redirectPath =
            permissionRouteMap[firstPermission] || "/dashboard";

          nav(redirectPath, { replace: true });
        } else {
          nav("/no-access", { replace: true });
        }

        return;
      }

      setErr("Registration successful, but token or user missing.");

    } catch (error) {
      console.error("Signup Error:", error);

      setErr(
        error?.response?.data?.message || "Signup failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // "dione"
  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#eef2f3",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, md: 4 },
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Background shapes */}
      <Box
        sx={{
          position: "absolute",
          left: -140,
          bottom: 40,
          width: 320,
          height: 320,
          bgcolor: "#f2c94c",
          borderRadius: "46px",
          opacity: 0.9,
        }}
      />
      <Box
        sx={{
          position: "absolute",
          right: -140,
          top: -90,
          width: 340,
          height: 340,
          bgcolor: "#eb5757",
          borderRadius: "46px",
          opacity: 0.3,
        }}
      />

      <Box sx={{ width: "100%", maxWidth: 1100, position: "relative", zIndex: 2 }}>
        {err ? (
          <Box sx={{ mb: 2 }}>
            <Alert severity="error">{err}</Alert>
          </Box>
        ) : null}

        <Paper
          elevation={0}
          sx={{
            borderRadius: "26px",
            overflow: "hidden",
            boxShadow: "0 30px 90px rgba(2, 6, 23, 0.18)",
            height: { xs: "auto", md: 560 },
            minHeight: { xs: 720, md: 560 },
            position: "relative",
            bgcolor: "white",
          }}
        >
          {/* MAIN GRID (2 columns) */}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            }}
          >
            {/* LEFT: SIGN IN FORM */}
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", px: { xs: 3, md: 7 }, py: { xs: 6, md: 0 } }}>
              <Box sx={{ width: "100%", maxWidth: 420 }}>
                <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: "12px",
                      bgcolor: "primary.main",
                      color: "white",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 900,
                    }}
                  >
                    W
                  </Box>
                  <Typography fontWeight={700} color="text.secondary">
                    WhatsApp Automation
                  </Typography>
                </Stack>

                <Typography variant="h3" fontWeight={900} color="primary.main">
                  Sign in
                </Typography>

                <Stack direction="row" spacing={1.2} sx={{ mt: 2 }}>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <FacebookIcon />
                  </IconButton>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <GoogleIcon />
                  </IconButton>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <LinkedInIcon />
                  </IconButton>
                </Stack>

                <Typography sx={{ mt: 2 }} color="text.secondary" variant="body2">
                  or use your email account:
                </Typography>

                <Box component="form" onSubmit={handleLogin} sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    placeholder="Email"
                    value={inEmail}
                    onChange={(e) => setInEmail(e.target.value)}
                    sx={{ mt: 1.2 }}
                    InputProps={{
                      startAdornment: <MailOutlineIcon sx={{ mr: 1, color: "text.disabled" }} />,
                    }}
                  />
                  <TextField
                    fullWidth
                    type={showInPassword ? "text" : "password"}
                    placeholder="Password"
                    value={inPass}
                    onChange={(e) => setInPass(e.target.value)}
                    sx={{ mt: 1.2 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ color: "text.disabled" }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowInPassword(!showInPassword)}
                            edge="end"
                          >
                            {showInPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    disabled={!canSignIn}
                    sx={{
                      mt: 2,
                      py: 1.3,
                      borderRadius: "999px",
                      fontWeight: 800,
                      letterSpacing: 1,
                    }}
                    variant="contained"
                  >
                    {loading ? (
                      <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
                        <CircularProgress size={18} sx={{ color: "white" }} />
                        <span>Signing in...</span>
                      </Stack>
                    ) : (
                      "SIGN IN"
                    )}
                  </Button>

                  <Button variant="text" fullWidth sx={{ mt: 1, color: "text.secondary" }}>
                    Forgot your password?
                  </Button>
                </Box>

                {/* Mobile switch */}
                <Box sx={{ display: { xs: "block", md: "none" }, mt: 3 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => setRightActive(true)}
                    sx={{ borderRadius: "999px", fontWeight: 800 }}
                  >
                    Go to Sign Up
                  </Button>
                </Box>
              </Box>
            </Box>

            {/* RIGHT: SIGN UP FORM (shows on desktop, on mobile it is shown when rightActive true) */}
            <Box
              sx={{
                display: { xs: rightActive ? "flex" : "none", md: "flex" },
                alignItems: "center",
                justifyContent: "center",
                px: { xs: 3, md: 7 },
                py: { xs: 6, md: 0 },
                bgcolor: { xs: "white", md: "transparent" },
              }}
            >
              <Box sx={{ width: "100%", maxWidth: 420 }}>
                <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: "12px",
                      bgcolor: "primary.main",
                      color: "white",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 900,
                    }}
                  >
                    W
                  </Box>
                  <Typography fontWeight={700} color="text.secondary">
                    WhatsApp Automation
                  </Typography>
                </Stack>

                <Typography variant="h3" fontWeight={900} color="primary.main">
                  Create Account
                </Typography>

                <Stack direction="row" spacing={1.2} sx={{ mt: 2 }}>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <FacebookIcon />
                  </IconButton>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <GoogleIcon />
                  </IconButton>
                  <IconButton sx={{ border: "1px solid #E5E7EB" }}>
                    <LinkedInIcon />
                  </IconButton>
                </Stack>

                <Typography sx={{ mt: 2 }} color="text.secondary" variant="body2">
                  or use your email for registration:
                </Typography>

                <Box component="form" onSubmit={handleSignup} sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    placeholder="Name"
                    value={upName}
                    onChange={(e) => setUpName(e.target.value)}
                    sx={{ mt: 1.2 }}
                    InputProps={{
                      startAdornment: <PersonOutlineIcon sx={{ mr: 1, color: "text.disabled" }} />,
                    }}
                  />
                  <TextField
                    fullWidth
                    placeholder="Email"
                    value={upEmail}
                    onChange={(e) => setUpEmail(e.target.value)}
                    sx={{ mt: 1.2 }}
                    InputProps={{
                      startAdornment: <MailOutlineIcon sx={{ mr: 1, color: "text.disabled" }} />,
                    }}
                  />
                  <TextField
                    fullWidth
                    type={showUpPassword ? "text" : "password"}
                    placeholder="Password"
                    value={upPass}
                    onChange={(e) => setUpPass(e.target.value)}
                    sx={{ mt: 1.2 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ color: "text.disabled" }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowUpPassword(!showUpPassword)}
                            edge="end"
                          >
                            {showUpPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    disabled={!canSignUp}
                    sx={{
                      mt: 2,
                      py: 1.3,
                      borderRadius: "999px",
                      fontWeight: 800,
                      letterSpacing: 1,
                    }}
                    variant="contained"
                  >
                    {loading ? (
                      <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
                        <CircularProgress size={18} sx={{ color: "white" }} />
                        <span>Creating...</span>
                      </Stack>
                    ) : (
                      "SIGN UP"
                    )}
                  </Button>
                </Box>

                {/* Mobile switch back */}
                <Box sx={{ display: { xs: "block", md: "none" }, mt: 3 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Button
                    fullWidth
                    variant="outlined"
                    onClick={() => setRightActive(false)}
                    sx={{ borderRadius: "999px", fontWeight: 800 }}
                  >
                    Back to Sign In
                  </Button>
                </Box>
              </Box>
            </Box>
          </Box>

          {/* OVERLAY (Desktop only) - IMPORTANT: pointerEvents only on button */}
          <Box
            sx={{
              display: { xs: "none", md: "block" },
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: "50%",
              transform: rightActive ? "translateX(100%)" : "translateX(0%)",
              transition: "transform 700ms cubic-bezier(.2,.8,.2,1)",
              bgcolor: "primary.main",
              color: "white",
              borderRadius: rightActive ? "0 26px 26px 0" : "26px 0 0 26px",
              zIndex: 5,
              overflow: "hidden",
              pointerEvents: "none", // overlay will NOT block forms
            }}
          >
            {/* circles */}
            <Box sx={{ position: "absolute", top: 70, left: 70, width: 54, height: 54, borderRadius: "50%", bgcolor: "rgba(255,255,255,0.14)" }} />
            <Box sx={{ position: "absolute", top: 140, right: 70, width: 70, height: 70, borderRadius: "50%", bgcolor: "rgba(255,255,255,0.10)" }} />
            <Box sx={{ position: "absolute", bottom: 90, left: 90, width: 90, height: 90, borderRadius: "50%", bgcolor: "rgba(255,255,255,0.10)" }} />

            <Box
              sx={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: 6,
                textAlign: "center",
              }}
            >
              {!rightActive ? (
                <Box sx={{ maxWidth: 360 }}>
                  <Typography variant="h3" fontWeight={900} sx={{ lineHeight: 1.05 }}>
                    Hello,
                    <br />
                    Friend!
                  </Typography>
                  <Typography sx={{ mt: 2, opacity: 0.9 }}>
                    Enter your personal details and start journey with us
                  </Typography>

                  <Box sx={{ mt: 3, pointerEvents: "auto" }}>
                    <Button
                      onClick={() => setRightActive(true)}
                      variant="outlined"
                      sx={{
                        px: 5,
                        py: 1.2,
                        borderRadius: "999px",
                        color: "white",
                        borderColor: "rgba(255,255,255,0.75)",
                        "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.10)" },
                        fontWeight: 800,
                        letterSpacing: 1,
                      }}
                    >
                      SIGN UP
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ maxWidth: 360 }}>
                  <Typography variant="h3" fontWeight={900} sx={{ lineHeight: 1.05 }}>
                    Welcome
                    <br />
                    Back!
                  </Typography>
                  <Typography sx={{ mt: 2, opacity: 0.9 }}>
                    To keep connected with us please login with your personal info
                  </Typography>

                  <Box sx={{ mt: 3, pointerEvents: "auto" }}>
                    <Button
                      onClick={() => setRightActive(false)}
                      variant="outlined"
                      sx={{
                        px: 5,
                        py: 1.2,
                        borderRadius: "999px",
                        color: "white",
                        borderColor: "rgba(255,255,255,0.75)",
                        "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.10)" },
                        fontWeight: 800,
                        letterSpacing: 1,
                      }}
                    >
                      SIGN IN
                    </Button>
                  </Box>
                </Box>
              )}
            </Box>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
