import React, { useEffect, useState } from "react";
import {
    Box, Button, Card, CardContent, Typography, Avatar, Stack, IconButton, Dialog,
    DialogTitle, DialogContent, DialogActions, TextField, Snackbar, Alert,
    CircularProgress, Skeleton, InputAdornment, MenuItem,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { fetchCategories } from "../../api/categoryApi";
import { fetchProducts, createProductApi, updateProductApi, deleteProductApi } from "../../api/productApi";
import { uploadTemplateMediaApi } from "../../api/templates.api";
import convertToJpg from "../../utils/convertToJpg ";

const MAX_IMG_MB = 2;
const EMPTY = { name: "", brand: "", categoryId: "", caption: "", price: "", stock: "", imageUrl: "" };
const GRID = { display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 2 };
const errorText = (err, fallback) => err?.response?.data?.message || fallback;
// Business type nikalne ke liye. Agar aapki koi business API pehle se hai to loadBusinessType usse badal do.
const PUBLIC_API = import.meta.env.VITE_API_URL || "https://whatsapp-automation-be-fcij.onrender.com/api";

export default function ProductsPage() {
    const businessId = localStorage.getItem("inbox:selectedBusinessId") || "";

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);
    const [businessType, setBusinessType] = useState("");
    const [uploading, setUploading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [search, setSearch] = useState("");
    const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });

    const showToast = (severity, message) => setSnack({ open: true, severity, message });

    const loadProducts = async () => {
        if (!businessId) return;
        try {
            setLoading(true);
            const res = await fetchProducts(businessId);
            setProducts(res?.data?.data || []);
        } catch (err) {
            showToast("error", errorText(err, "Failed to load products"));
        } finally {
            setLoading(false);
        }
    };

    const loadBusinessType = async () => {
        if (!businessId) return;
        try {
            const res = await fetch(`${PUBLIC_API}/public/menu/${businessId}`);
            const json = await res.json();
            setBusinessType(json?.business?.businessType || "");
        } catch {
            setBusinessType("");
        }
    };

    const loadCategories = async () => {
        if (!businessId) return;
        try {
            const res = await fetchCategories(businessId);
            setCategories(res?.data?.data || []);
        } catch (err) {
            showToast("error", errorText(err, "Failed to load categories"));
        }
    };

    useEffect(() => {
        loadProducts();
        loadCategories();
        loadBusinessType();
    }, [businessId]);

    const openForm = (p = null) => {
        setEditing(p);
        setForm(p ? {
            name: p.name,
            brand: p.brand || "",
            categoryId: p.categoryId || "",
            caption: p.caption || "",
            price: p.price,
            stock: p.stock ?? "",
            imageUrl: p.imageUrl || "",
        } : EMPTY);
        setOpen(true);
    };

    // Upload ke dauran dialog band nahi hoga, taaki photo galat product par na lage
    const closeForm = () => {
        if (!uploading && !busy) setOpen(false);
    };

    const field = (key, label, props = {}) => (
        <TextField label={label} fullWidth sx={{ mt: 2 }} value={form[key]}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} {...props} />
    );

    const uploadImage = async (e) => {
        const input = e.target;
        const file = input.files?.[0];
        input.value = ""; // same file dobara select ho sake
        if (!file) return;
        if (file.size > MAX_IMG_MB * 1024 * 1024) {
            showToast("error", `Image ${MAX_IMG_MB}MB se chhoti honi chahiye`);
            return;
        }
        try {
            setUploading(true);
            const jpgFile = await convertToJpg(file);
            const url = await uploadTemplateMediaApi({ file: jpgFile, mediaType: "image" });
            setForm((f) => ({ ...f, imageUrl: url }));
        } catch (err) {
            showToast("error", errorText(err, "Image upload fail hui"));
        } finally {
            setUploading(false);
        }
    };

    const saveProduct = async () => {
        const name = form.name.trim();
        const price = Number(form.price);
        if (!name || !(price > 0)) {
            showToast("error", "Name aur sahi price daalo");
            return;
        }
        const payload = {
            ...form,
            name,
            price,
            stock: Number(form.stock) || 0,
            categoryId: form.categoryId || null,
        };
        try {
            setBusy(true);
            if (editing) await updateProductApi(editing.id, payload);
            else await createProductApi({ ...payload, businessId });
            setOpen(false);
            showToast("success", editing ? "Product updated" : "Product created");
            loadProducts();
        } catch (err) {
            showToast("error", errorText(err, "Save failed"));
        } finally {
            setBusy(false);
        }
    };

    const deleteProduct = async (id) => {
        if (!window.confirm("Delete product?")) return;
        try {
            await deleteProductApi(id);
            showToast("success", "Product deleted");
            loadProducts();
        } catch (err) {
            showToast("error", errorText(err, "Delete failed. Is product ke orders ho sakte hain."));
        }
    };

    const isFood = businessType === "RESTAURANT";
    const itemWord = isFood ? "Item" : "Product";

    const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

    return (
        <Box sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                    <Typography variant="h5" fontWeight={900}>{isFood ? "Menu Items" : "Products"}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                        {isFood ? "Manage your restaurant menu" : "Manage your store products"}
                    </Typography>
                </Box>
                <Button startIcon={<AddIcon />} variant="contained" onClick={() => openForm()} disabled={!businessId}>
                    Create {itemWord}
                </Button>
            </Stack>

            {!businessId && <Alert severity="info" sx={{ mb: 2 }}>Pehle business select karo.</Alert>}

            <TextField placeholder="Search products..." value={search} fullWidth sx={{ mb: 2 }}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} />

            <Box sx={GRID}>
                {loading ? (
                    [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} variant="rounded" height={140} />)
                ) : filtered.map((p) => (
                    <Card key={p.id}>
                        <CardContent>
                            <Stack direction="row" justifyContent="space-between">
                                <Stack direction="row" gap={1}>
                                    <Avatar src={p.imageUrl || ""} sx={{ width: 50, height: 50 }} />
                                    <Box>
                                        <Typography fontWeight={700}>{p.name}</Typography>
                                        <Typography variant="body2">₹{p.price}</Typography>
                                        <Typography variant="body2" sx={{ opacity: 0.7 }}>
                                            Category: {p.category?.name || "N/A"}
                                        </Typography>
                                        {!isFood && <Typography variant="body2">Stock: {p.stock}</Typography>}
                                        <Typography variant="body2" sx={{
                                            opacity: 0.7, mt: 1, display: "-webkit-box", overflow: "hidden",
                                            WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
                                        }}>
                                            {p.caption}
                                        </Typography>
                                    </Box>
                                </Stack>
                                <Stack direction="row" alignItems="flex-start">
                                    <IconButton aria-label="Edit product" onClick={() => openForm(p)}>
                                        <EditOutlinedIcon />
                                    </IconButton>
                                    <IconButton aria-label="Delete product" color="error" onClick={() => deleteProduct(p.id)}>
                                        <DeleteOutlineIcon />
                                    </IconButton>
                                </Stack>
                            </Stack>
                        </CardContent>
                    </Card>
                ))}
            </Box>

            <Dialog open={open} onClose={closeForm} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={900}>{editing ? `Edit ${itemWord}` : `Create ${itemWord}`}</DialogTitle>
                <DialogContent>
                    {field("name", isFood ? "Item Name" : "Product Name")}
                    {!isFood && field("brand", "Brand")}
                    {field("categoryId", "Category", {
                        select: true,
                        children: [
                            <MenuItem key="none" value="">No category</MenuItem>,
                            ...categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>),
                        ],
                    })}
                    {field("caption", isFood ? "Description" : "Product Details", {
                        multiline: true,
                        rows: isFood ? 3 : 4,
                        placeholder: isFood
                            ? "Example: Crispy fries tossed in peri peri masala"
                            : "Example: 6GB RAM, 128GB storage, 5000mAh battery",
                    })}
                    {field("price", "Price", { type: "number" })}
                    {!isFood && field("stock", "Stock", { type: "number" })}

                    <Box sx={{ border: "1px dashed #cbd5e1", borderRadius: 3, p: 2, mt: 2, textAlign: "center" }}>
                        <Avatar src={form.imageUrl} sx={{ width: 80, height: 80, mx: "auto", mb: 1 }} />
                        <Button variant="outlined" component="label" disabled={uploading}
                            startIcon={uploading ? <CircularProgress size={18} /> : <UploadFileIcon />}>
                            {uploading ? "Uploading..." : "Upload Image"}
                            <input hidden type="file" accept="image/*" onChange={uploadImage} />
                        </Button>
                        <Typography variant="body2" sx={{ mt: 1 }}>JPG/PNG max {MAX_IMG_MB}MB</Typography>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeForm} disabled={busy || uploading}>Cancel</Button>
                    <Button variant="contained" onClick={saveProduct} disabled={busy || uploading}>
                        {busy ? "Saving..." : "Save"}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={snack.open} autoHideDuration={3000}
                onClose={() => setSnack({ ...snack, open: false })}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}>
                <Alert severity={snack.severity} variant="filled">{snack.message}</Alert>
            </Snackbar>
        </Box>
    );
}