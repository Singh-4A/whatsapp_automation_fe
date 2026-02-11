import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  TextField,
  Typography,
  IconButton,
  Divider,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { useFormik } from "formik";
import * as Yup from "yup";
import { createBusinessApi } from "../../api/bussines.api";


const schema = Yup.object({
  name: Yup.string().trim().min(2, "Min 2 characters").required("Business name required"),
  phone: Yup.string()
    .trim()
    .matches(/^[0-9]{8,15}$/, "Phone must be 8 to 15 digits")
    .required("Phone required"),
  email: Yup.string().trim().email("Invalid email").nullable(),
  gstNumber: Yup.string().trim().nullable(),
});

export default function BusinessCreateModal({ open, onClose, onCreated }) {
  const formik = useFormik({
    initialValues: {
      name: "",
      phone: "",
      email: "",
      gstNumber: "",
    },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      try {
        helpers.setSubmitting(true);

        const payload = {
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email.trim() ? values.email.trim() : null,
          gstNumber: values.gstNumber.trim() ? values.gstNumber.trim() : null,
        };

        const res = await createBusinessApi(payload);

        // ✅ notify parent to refresh list
        onCreated?.(res);

        // ✅ reset + close
        helpers.resetForm();
        onClose?.();
      } catch (e) {
        helpers.setStatus(e?.response?.data?.message || "Failed to create business");
      } finally {
        helpers.setSubmitting(false);
      }
    },
  });

  const handleClose = () => {
    if (formik.isSubmitting) return;
    formik.resetForm();
    formik.setStatus(null);
    onClose?.();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography sx={{ fontWeight: 900, fontSize: 18 }}>Create Business</Typography>
          <IconButton onClick={handleClose}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2 }}>
        <Stack spacing={2}>
          <TextField
            label="Business Name"
            placeholder="e.g. Manu Technologies"
            value={formik.values.name}
            onChange={formik.handleChange}
            name="name"
            error={Boolean(formik.touched.name && formik.errors.name)}
            helperText={formik.touched.name && formik.errors.name}
            fullWidth
          />

          <TextField
            label="Phone"
            placeholder="e.g. 9720343752"
            value={formik.values.phone}
            onChange={formik.handleChange}
            name="phone"
            error={Boolean(formik.touched.phone && formik.errors.phone)}
            helperText={formik.touched.phone && formik.errors.phone}
            fullWidth
          />

          <TextField
            label="Email (optional)"
            placeholder="e.g. singh1code@gmail.com"
            value={formik.values.email}
            onChange={formik.handleChange}
            name="email"
            error={Boolean(formik.touched.email && formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
            fullWidth
          />

          <TextField
            label="GST Number (optional)"
            placeholder="e.g. 22AAAAA0000A1Z5"
            value={formik.values.gstNumber}
            onChange={formik.handleChange}
            name="gstNumber"
            error={Boolean(formik.touched.gstNumber && formik.errors.gstNumber)}
            helperText={formik.touched.gstNumber && formik.errors.gstNumber}
            fullWidth
          />

          {formik.status ? (
            <Typography sx={{ color: "error.main", fontWeight: 700, fontSize: 13 }}>
              {formik.status}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button
          onClick={handleClose}
          variant="outlined"
          sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 900 }}
          disabled={formik.isSubmitting}
        >
          Cancel
        </Button>

        <Button
          onClick={formik.handleSubmit}
          variant="contained"
          sx={{ borderRadius: "14px", textTransform: "none", fontWeight: 900 }}
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? "Creating..." : "Create"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
