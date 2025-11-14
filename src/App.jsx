import React from "react";
import { Routes, Route } from "react-router-dom";
import AnalyticsDashboard from "./components/AnalyticsDashboard";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AnalyticsDashboard />} />
    </Routes>
  );
}
