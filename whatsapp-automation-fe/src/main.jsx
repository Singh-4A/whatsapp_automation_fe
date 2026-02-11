import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";



// MUI Theme (if you are using MUI)
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import { AuthProvider } from "./components/layout/AuthContext";

const theme = createTheme({
  palette: {
    primary: { main: "#2bb3a3" },
    background: { default: "#eef2f3" },
  },
  shape: { borderRadius: 14 },
  typography: { fontFamily: "Inter, Roboto, Arial, sans-serif" },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
