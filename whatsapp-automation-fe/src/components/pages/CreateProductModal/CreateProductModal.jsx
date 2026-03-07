import React, { useEffect, useState, useMemo } from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Typography,
    Avatar,
    Stack,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Snackbar,
    Alert,
    CircularProgress,
    Backdrop,
    Skeleton,
    InputAdornment,
} from "@mui/material";

import {
    Select,
    MenuItem,
    FormControl,
    InputLabel
} from "@mui/material";


import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { fetchCategories } from "../../api/categoryApi";

import {
    fetchProducts,
    createProductApi,
    updateProductApi,
    deleteProductApi,
} from "../../api/productApi";
import { uploadTemplateMediaApi } from "../../api/templates.api";
import convertToJpg from "../../utils/convertToJpg ";

const MAX_IMG_MB = 2;

export default function ProductsPage() {

    const businessId = localStorage.getItem("inbox:selectedBusinessId") || "";
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [avatarPreview_1, setAvatarPreview] = useState(null);
    const [imageUrl, setImageUrl] = useState("");
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [busy, setBusy] = useState(false);
    const [caption, setCaption] = useState("");

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState("");

    const [search, setSearch] = useState("");

    const [name, setName] = useState("");
    const [brand, setBrand] = useState("");
    const [price, setPrice] = useState("");
    const [stock, setStock] = useState("");
    const [imageFile, setImageFile] = useState(null);

    const [snack, setSnack] = useState({
        open: false,
        message: "",
        severity: "success"
    });




    const showToast = (severity, message) =>
        setSnack({ open: true, severity, message });

    const avatarPreview = useMemo(() => {
        if (imageFile) return URL.createObjectURL(imageFile);
        if (editing?.imageUrl) return editing.imageUrl;
        return "";
    }, [imageFile, editing]);

    // -----------------------------
    // LOAD PRODUCTS
    // -----------------------------

    const loadProducts = async () => {

        try {

            setLoading(true);

            const res = await fetchProducts(businessId);

            setProducts(res?.data?.data || []);

        } catch (err) {
            console.error(err);
            showToast("error", "Failed to load products");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProducts();
    }, []);


    const loadCategories = async () => {

        try {

            const res = await fetchCategories(businessId);

            setCategories(res?.data?.data || []);

        } catch (err) {

            console.error("Failed to load categories");

        }

    };

    useEffect(() => {
        loadProducts();
        loadCategories()
    }, []);

    // -----------------------------
    // OPEN CREATE
    // -----------------------------

    const openCreate = () => {

        setEditing(null);

        setName("");
        setBrand("");
        setPrice("");
        setStock("");
        setCaption("");
        setImageFile(null);

        setOpen(true);
    };

    // -----------------------------
    // OPEN EDIT
    // -----------------------------

    const openEdit = (p) => {

        setEditing(p);

        setName(p.name);
        setBrand(p.brand || "");
        setPrice(p.price);
        setStock(p.stock);
        setCaption(p.caption || "");
        setImageFile(null);
        setCategoryId(p.categoryId || "");
        setOpen(true);
    };

    // -----------------------------
    // SAVE PRODUCT
    // -----------------------------

    const saveProduct = async () => {

        if (!name || !price) {
            showToast("error", "Name and price required");
            return;
        }

        try {

            setBusy(true);

            if (editing) {

                await updateProductApi(editing.id, {
                    name,
                    brand,
                    categoryId,
                    price: Number(price),
                    stock: Number(stock),
                    caption,
                    imageUrl
                });

                showToast("success", "Product updated");

            } else {

                await createProductApi({
                    name,
                    brand,
                    categoryId,
                    price: Number(price),
                    stock: Number(stock),
                    caption,
                    imageUrl,
                    businessId
                });

                setImageUrl("")
                setAvatarPreview(null)

                showToast("success", "Product created");

            }

            setOpen(false);
            loadProducts();

        } catch (err) {

            console.error(err);
            showToast("error", "Save failed");

        } finally {

            setBusy(false);

        }

    };

    // -----------------------------
    // DELETE PRODUCT
    // -----------------------------

    const deleteProduct = async (id) => {

        if (!window.confirm("Delete product?")) return;

        try {

            await deleteProductApi(id);

            showToast("success", "Product deleted");

            loadProducts();

        } catch (err) {
            console.error(err);
            showToast("error", "Delete failed");
        }
    };

    // -----------------------------
    // FILTER PRODUCTS
    // -----------------------------

    const filteredProducts = products.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <Box sx={{ p: 2 }}>

            {/* HEADER */}

            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                mb={2}
            >

                <Box>
                    <Typography variant="h5" fontWeight={900}>
                        Products
                    </Typography>

                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                        Manage your store products
                    </Typography>
                </Box>

                <Button
                    startIcon={<AddIcon />}
                    variant="contained"
                    onClick={openCreate}
                >
                    Create Product
                </Button>

            </Stack>

            {/* SEARCH */}

            <TextField
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                fullWidth
                sx={{ mb: 2 }}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon />
                        </InputAdornment>
                    )
                }}
            />

            {/* PRODUCT GRID */}

            {loading ? (

                <ProductsSkeleton />

            ) : (

                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: {
                            xs: "1fr",
                            md: "1fr 1fr",
                            lg: "1fr 1fr 1fr"
                        },
                        gap: 2
                    }}
                >

                    {filteredProducts.map((p) => (

                        <Card key={p.id}>

                            <CardContent>

                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                >

                                    <Stack direction="row" gap={1}>

                                        <Avatar
                                            src={p.imageUrl || ""}
                                            sx={{ width: 50, height: 50 }}
                                        />

                                        <Box>

                                            <Typography fontWeight={700}>
                                                {p.name}
                                            </Typography>

                                            <Typography variant="body2">
                                                ₹{p.price}
                                            </Typography>

                                            <Typography variant="body2" sx={{ opacity: 0.7 }}>
                                                Category: {p.category?.name || "N/A"}
                                            </Typography>

                                            <Typography variant="body2">
                                                Stock: {p.stock}
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    opacity: 0.7,
                                                    mt: 1,
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden"
                                                }}
                                            >
                                                {p.caption}
                                            </Typography>

                                        </Box>

                                    </Stack>

                                    <Stack direction="row">

                                        <IconButton onClick={() => openEdit(p)}>
                                            <EditOutlinedIcon />
                                        </IconButton>

                                        <IconButton
                                            color="error"
                                            onClick={() => deleteProduct(p.id)}
                                        >
                                            <DeleteOutlineIcon />
                                        </IconButton>

                                    </Stack>

                                </Stack>

                            </CardContent>

                        </Card>

                    ))}

                </Box>

            )}

            {/* MODAL */}

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                maxWidth="sm"
                fullWidth
            >

                <DialogTitle fontWeight={900}>
                    {editing ? "Edit Product" : "Create Product"}
                </DialogTitle>

                <DialogContent>

                    <TextField
                        label="Product Name"
                        fullWidth
                        sx={{ mt: 2 }}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <TextField
                        label="Brand"
                        fullWidth
                        sx={{ mt: 2 }}
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                    />

                    <FormControl fullWidth sx={{ mt: 2 }}>
                        <InputLabel>Category</InputLabel>

                        <Select
                            value={categoryId}
                            label="Category"
                            onChange={(e) => setCategoryId(e.target.value)}
                        >

                            {categories.map((c) => (

                                <MenuItem key={c.id} value={c.id}>
                                    {c.name}
                                </MenuItem>

                            ))}

                        </Select>

                    </FormControl>

                    <TextField
                        label="Product Details"
                        multiline
                        rows={4}
                        fullWidth
                        sx={{ mt: 2 }}
                        placeholder="Example:
6GB RAM + 128GB Storage
6000mAh Battery
50MP Camera
5G Support"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                    />

                    <TextField
                        label="Price"
                        type="number"
                        fullWidth
                        sx={{ mt: 2 }}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                    />

                    <TextField
                        label="Stock"
                        type="number"
                        fullWidth
                        sx={{ mt: 2 }}
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                    />

                    {/* IMAGE */}

                    <Box
                        sx={{
                            border: "1px dashed #cbd5e1",
                            borderRadius: 3,
                            p: 2,
                            mt: 2,
                            textAlign: "center"
                        }}
                    >
                        <Avatar
                            src={avatarPreview_1 || imageUrl}
                            sx={{ width: 80, height: 80, mx: "auto", mb: 1 }}
                        />

                        <Button
                            variant="outlined"
                            component="label"
                            startIcon={<UploadFileIcon />}
                        >
                            Upload Image
                            <input
                                hidden
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;

                                    try {

                                        // preview
                                        const preview = URL.createObjectURL(file);
                                        setAvatarPreview(preview);

                                        // convert image to JPG
                                        const jpgFile = await convertToJpg(file);

                                        // upload converted file
                                        const url = await uploadTemplateMediaApi({
                                            file: jpgFile,
                                            mediaType: "image"
                                        });

                                        setImageUrl(url);

                                    } catch (err) {
                                        console.error(err);
                                    }
                                }}
                            />
                        </Button>

                        <Typography variant="body2" sx={{ mt: 1 }}>
                            JPG/PNG max {MAX_IMG_MB}MB
                        </Typography>
                    </Box>

                </DialogContent>

                <DialogActions>

                    <Button onClick={() => setOpen(false)}>
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={saveProduct}
                        disabled={busy}
                    >
                        {busy ? "Saving..." : "Save"}
                    </Button>

                </DialogActions>

            </Dialog>

            {/* LOADING OVERLAY */}

            <Backdrop open={busy} sx={{ zIndex: 9999 }}>
                <CircularProgress />
            </Backdrop>

            {/* SNACKBAR */}

            <Snackbar
                open={snack.open}
                autoHideDuration={3000}
                onClose={() => setSnack({ ...snack, open: false })}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}
            >

                <Alert severity={snack.severity} variant="filled">
                    {snack.message}
                </Alert>

            </Snackbar>

        </Box>
    );
}

// ------------------
// SKELETON
// ------------------

function ProductsSkeleton() {

    return (

        <Box
            sx={{
                display: "grid",
                gridTemplateColumns: {
                    xs: "1fr",
                    md: "1fr 1fr",
                    lg: "1fr 1fr 1fr"
                },
                gap: 2
            }}
        >

            {Array.from({ length: 6 }).map((_, i) => (

                <Card key={i}>

                    <CardContent>

                        <Stack direction="row" gap={1}>

                            <Skeleton variant="circular" width={50} height={50} />

                            <Box sx={{ flex: 1 }}>

                                <Skeleton width="80%" height={25} />

                                <Skeleton width="50%" />

                                <Skeleton width="40%" />

                            </Box>

                        </Stack>

                    </CardContent>

                </Card>

            ))}

        </Box>

    );
}