import React, { useEffect, useState } from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Typography,
    Stack,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField
} from "@mui/material";
import { Skeleton } from "@mui/material";
import {
    Snackbar,
    Alert
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { fetchCategories, createCategoryApi, deleteCategoryApi, updateCategoryApi } from "../../api/categoryApi";


export default function CategoriesPage() {

    const businessId = localStorage.getItem("inbox:selectedBusinessId") || "";

    const [categories, setCategories] = useState([]);
    const [open, setOpen] = useState(false);
    
    const [editing, setEditing] = useState(null);
    const [snack, setSnack] = useState({
        open: false,
        message: "",
        severity: "success"
    });

    const [deleteId, setDeleteId] = useState(null);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const [name, setName] = useState("");

    // -----------------------------
    // LOAD
    // -----------------------------

    const loadCategories = async () => {

        const res = await fetchCategories(businessId);

        setCategories(res?.data?.data || []);

    };

    useEffect(() => {
        loadCategories();
    }, []);

    // -----------------------------
    // CREATE
    // -----------------------------

    const openCreate = () => {

        setEditing(null);
        setName("");
        setOpen(true);

    };

    // -----------------------------
    // EDIT
    // -----------------------------

    const openEdit = (c) => {

        setEditing(c);
        setName(c.name);
        setOpen(true);

    };

    // -----------------------------
    // SAVE
    // -----------------------------

    const saveCategory = async () => {

        if (!name) return;

        if (editing) {

            await updateCategoryApi(editing.id, { name });

        } else {

            await createCategoryApi({
                name,
                businessId
            });

        }

        setOpen(false);
        loadCategories();

    };

    // -----------------------------
    // DELETE
    // -----------------------------

 
    const confirmDelete = async () => {

  await deleteCategoryApi(deleteId);

  setDeleteOpen(false);

  setSnack({
    open: true,
    message: "Category deleted successfully",
    severity: "success"
  });

  loadCategories();

};

    return (

        <Box sx={{ p: 2 }}>

            {/* HEADER */}

            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                mb={2}
            >

                <Typography variant="h5" fontWeight={700}>
                    Categories
                </Typography>

                <Button
                    startIcon={<AddIcon />}
                    variant="contained"
                    onClick={openCreate}
                >
                    Create Category
                </Button>

            </Stack>

            {/* LIST */}

            <Stack gap={2}>

                {categories.map((c) => (

                    <Card key={c.id}>

                        <CardContent>

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >

                                <Box>

                                    <Typography fontWeight={600}>
                                        {c.name}
                                    </Typography>

                                    <Typography variant="body2" sx={{ opacity: 0.6 }}>
                                        Created: {new Date(c.createdAt).toLocaleString()}
                                    </Typography>

                                </Box>
                                <Stack direction="row">

                                    <IconButton onClick={() => openEdit(c)}>
                                        <EditIcon />
                                    </IconButton>

                                    <IconButton
                                        color="error"
                                        onClick={() => {
                                            setDeleteId(c.id);
                                            setDeleteOpen(true);
                                        }}
                                    >
                                        <DeleteIcon />
                                    </IconButton>

                                </Stack>

                            </Stack>

                        </CardContent>

                    </Card>

                ))}

            </Stack>

            {/* MODAL */}

            <Dialog open={open} onClose={() => setOpen(false)}>

                <DialogTitle>
                    {editing ? "Edit Category" : "Create Category"}
                </DialogTitle>

                <DialogContent>

                    <TextField
                        label="Category Name"
                        fullWidth
                        sx={{ mt: 2 }}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                </DialogContent>

                <DialogActions>

                    <Button onClick={() => setOpen(false)}>
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={saveCategory}
                    >
                        Save
                    </Button>

                </DialogActions>

            </Dialog>

            <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>

                <DialogTitle>Delete Category</DialogTitle>

                <DialogContent>
                    <Typography>
                        Are you sure you want to delete this category?
                    </Typography>
                </DialogContent>

                <DialogActions>

                    <Button onClick={() => setDeleteOpen(false)}>
                        Cancel
                    </Button>

                    <Button color="error" variant="contained" onClick={confirmDelete}>
                        Delete
                    </Button>

                </DialogActions>

            </Dialog>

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