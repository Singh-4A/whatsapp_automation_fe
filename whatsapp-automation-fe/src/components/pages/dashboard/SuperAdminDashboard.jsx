import { useEffect, useState, useCallback } from "react";
import {
  Box, Card, CardContent, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Switch, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, FormControlLabel, Checkbox, TextField, Alert,
} from "@mui/material";

// Apne project ke hisaab se badlein (API URL aur token ka naam)
const API = "http://localhost:5000/api/super-admin"; // live server par apna URL

async function api(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request fail ho gayi");
  return data;
}

export default function SuperAdminDashboard() {
  const [data, setData] = useState({ stats: {}, clients: [] });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [perms, setPerms] = useState([]);
  const [error, setError] = useState("");

  const run = async (fn) => {
    try { setError(""); await fn(); } catch (e) { setError(e.message); }
  };

  const load = useCallback(() => run(async () => setData(await api("/clients"))), []);
  useEffect(() => { load(); }, [load]);

  const toggleStatus = (c) => run(async () => {
    await api(`/clients/${c.id}/status`, {
      method: "PATCH", body: JSON.stringify({ isActive: !c.isActive }),
    });
    await load();
  });

  const openPerms = (c) => run(async () => {
    setPerms(await api(`/clients/${c.id}/permissions`));
    setSelected(c);
  });

  const savePerms = () => run(async () => {
    await api(`/clients/${selected.id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissionIds: perms.filter((p) => p.allowed).map((p) => p.id) }),
    });
    setSelected(null);
  });

  const q = search.toLowerCase();
  const rows = data.clients.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(q));

  const cards = [
    ["Total Clients", data.stats.total],
    ["Active", data.stats.active],
    ["Blocked", data.stats.blocked],
    ["Businesses", data.stats.businesses],
  ];

  return (
    <Box p={3}>
      <Typography variant="h5" fontWeight={800} mb={2}>Super Admin Dashboard</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={2} mb={3}>
        {cards.map(([label, value]) => (
          <Card key={label} sx={{ borderRadius: 6 }}>
            <CardContent>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="h4" fontWeight={800}>{value ?? "-"}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <TextField size="small" label="Client search" value={search}
        onChange={(e) => setSearch(e.target.value)} sx={{ mb: 2 }} />

      <TableContainer component={Card} sx={{ borderRadius: 4 }}>
        <Table>
          <TableHead>
            <TableRow>
              {["Client", "Business", "Contacts", "Campaigns", "Active", "Permission"].map((h) => (
                <TableCell key={h}><b>{h}</b></TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>
                  <b>{c.name}</b>
                  <Typography variant="caption" display="block">{c.email}</Typography>
                </TableCell>
                <TableCell>{c.businesses.map((b) => b.name).join(", ") || "-"}</TableCell>
                <TableCell>{c.contacts}</TableCell>
                <TableCell>{c.campaigns}</TableCell>
                <TableCell>
                  <Switch checked={c.isActive} onChange={() => toggleStatus(c)} />
                </TableCell>
                <TableCell>
                  <Button size="small" variant="outlined" onClick={() => openPerms(c)}>Manage</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!selected} onClose={() => setSelected(null)} fullWidth maxWidth="xs">
        <DialogTitle>Permissions: {selected?.name}</DialogTitle>
        <DialogContent>
          {perms.map((p) => (
            <FormControlLabel key={p.id} sx={{ display: "flex" }} label={p.name}
              control={
                <Checkbox checked={p.allowed} onChange={(e) =>
                  setPerms((list) => list.map((x) =>
                    x.id === p.id ? { ...x, allowed: e.target.checked } : x))} />
              } />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Cancel</Button>
          <Button variant="contained" onClick={savePerms}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}