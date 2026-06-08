import { Route, Routes } from "react-router-dom";

import AppShell from "../components/AppShell.jsx";
import { AuthProvider } from "../context/AuthContext.jsx";
import HomePage from "../pages/HomePage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import SellerDashboardPage from "../pages/SellerDashboardPage.jsx";

export default function AppRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="seller" element={<SellerDashboardPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}

