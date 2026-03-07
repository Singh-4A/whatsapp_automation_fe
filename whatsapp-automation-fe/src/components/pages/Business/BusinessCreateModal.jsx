import React, { useState } from "react";
import debounce from "lodash.debounce";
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
import { MenuItem } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { useFormik } from "formik";
import * as Yup from "yup";
import { createBusinessApi } from "../../api/bussines.api";
const businessTypes = [
  "RESTAURANT",
  "SALON",
  "GYM",
  "CLINIC",
  "ECOMMERCE"
];


const searchAddress = async (query) => {
  if (!query || query.length < 3) return [];

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${query}&format=json&addressdetails=1&limit=5`
  );

  const data = await res.json();
  return data;
};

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

  const [suggestions, setSuggestions] = useState([]);







  const debouncedSearch = React.useMemo(
    () =>
      debounce(async (value) => {
        const results = await searchAddress(value);
        setSuggestions(results);
      }, 800), // 800ms delay
    []
  );







  const formik = useFormik({
    initialValues: {
      name: "",
      phone: "",
      email: "",
      gstNumber: "",
      address: "",
      city: "",
      state: "",
      country: "",
      pincode: "",
      upiId: "",
      businessType: ""
    },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      try {
        helpers.setSubmitting(true);

        const payload = {
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email || null,
          gstNumber: values.gstNumber || null,
          address: values.address || null,
          city: values.city || null,
          state: values.state || null,
          country: values.country || null,
          pincode: values.pincode || null,
          upiId: values.upiId || null,
          businessType: values.businessType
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

  const handleAddressChange = (value) => {
    formik.setFieldValue("address", value);
    debouncedSearch(value);
  };

  const handleSelectAddress = (place) => {

    const addr = place.address;

    formik.setFieldValue("address", place.display_name);
    formik.setFieldValue("city", addr.city || addr.town || addr.village || "");
    formik.setFieldValue("state", addr.state || "");
    formik.setFieldValue("country", addr.country || "");
    formik.setFieldValue("pincode", addr.postcode || "");

    setSuggestions([]);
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
          <TextField
            label="UPI ID (for payments)"
            placeholder="e.g. pizzashop@paytm"
            name="upiId"
            value={formik.values.upiId}
            onChange={formik.handleChange}
            fullWidth
          />
          <TextField
            label="Address"
            value={formik.values.address}
            onChange={(e) => handleAddressChange(e.target.value)}
            name="address"
            fullWidth
          />

          {suggestions.length > 0 && (
            <Stack
              sx={{
                border: "1px solid #ddd",
                borderRadius: 2,
                maxHeight: 200,
                overflow: "auto"
              }}
            >
              {suggestions.map((item) => (
                <Typography
                  key={item.place_id}
                  sx={{
                    p: 1,
                    cursor: "pointer",
                    "&:hover": { background: "#f5f5f5" }
                  }}
                  onClick={() => handleSelectAddress(item)}
                >
                  {item.display_name}
                </Typography>
              ))}
            </Stack>
          )}

          <TextField
            label="City"
            name="city"
            value={formik.values.city}
            onChange={formik.handleChange}
            fullWidth
          />

          <TextField
            label="State"
            name="state"
            value={formik.values.state}
            onChange={formik.handleChange}
            fullWidth
          />

          <TextField
            label="Country"
            name="country"
            value={formik.values.country}
            onChange={formik.handleChange}
            fullWidth
          />

          <TextField
            label="Pincode"
            name="pincode"
            value={formik.values.pincode}
            onChange={formik.handleChange}
            fullWidth
          />
          <TextField
            select
            label="Business Type"
            name="businessType"
            value={formik.values.businessType}
            onChange={formik.handleChange}
            fullWidth
          >
            {businessTypes.map((type) => (
              <MenuItem key={type} value={type}>
                {type}
              </MenuItem>
            ))}
          </TextField>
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
