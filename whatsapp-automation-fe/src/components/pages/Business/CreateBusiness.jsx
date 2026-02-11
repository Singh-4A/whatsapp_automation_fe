import React from "react";
import { useNavigate } from "react-router-dom";

export default function CreateBusiness() {
  const navigate = useNavigate();

  return (
    <div>
      <h2>Create Business</h2>

      {/* Your form here */}

      <button onClick={() => navigate("/business")}>
        Back
      </button>
    </div>
  );
}
