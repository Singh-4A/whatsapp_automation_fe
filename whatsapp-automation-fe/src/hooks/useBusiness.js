import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export default function useBusiness(businessId) {
  const [name, setName] = useState(localStorage.getItem("businessName") || "");

  useEffect(() => {
    if (!businessId) return;
    fetch(`${API_URL}/public/menu/${businessId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ business }) => {
        localStorage.setItem("businessName", business.name);
        localStorage.setItem("businessType", business.businessType || "");
        setName(business.name);
      })
      .catch(() => {});
  }, [businessId]);

  return name;
}