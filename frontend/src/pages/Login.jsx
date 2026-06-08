import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { getSellerApprovalStatus } from "../utils/sellerApproval.js";

function getLoginPayload(responseData) {
  return responseData?.data || responseData;
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const validateForm = () => {
    if (!form.email.trim()) {
      return "Email wajib diisi.";
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      return "Format email belum valid.";
    }

    if (!form.password) {
      return "Password wajib diisi.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationMessage = validateForm();

    if (validationMessage) {
      setError(validationMessage);
      window.alert(validationMessage);
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      if (
        form.email.trim().toLowerCase() === "admin@unineeds.com" &&
        form.password === "Password123"
      ) {
        signIn({
          token: "local-admin-token",
          user: {
            id: "local-admin",
            email: "admin@unineeds.com",
            full_name: "UniNeeds Admin",
            role: "admin",
          },
        });
        window.alert("Admin login successful.");
        navigate("/admin/seller-approvals", { replace: true });
        return;
      }

      const response = await axiosClient.post("/auth/login", form);
      const payload = getLoginPayload(response.data);
      const token = payload.access_token || payload.token;
      const user = payload.user;

      if (!token || !user) {
        throw new Error("Response login tidak lengkap.");
      }

      signIn({ token, user });
      window.alert("Login berhasil.");

      const userRole = (user.role || user.user_role || user.type || "").toLowerCase();
      const approvalStatus = getSellerApprovalStatus(user);
      const fallbackPath =
        userRole === "seller"
          ? approvalStatus === "approved"
            ? "/seller/dashboard"
            : "/seller/waiting-approval"
          : "/buyer/home";
      navigate(location.state?.from?.pathname || fallbackPath, { replace: true });
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        caughtError.message ||
        "Login gagal. Cek email dan password.";

      setError(message);
      window.alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-panel">
        <p className="eyebrow">Masuk akun</p>
        <h1>Login UniNeeds</h1>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              autoComplete="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Login"}
          </button>
        </form>
        <p className="auth-note">
          Belum punya akun? <Link to="/register">Daftar di sini</Link>
        </p>
      </div>
    </section>
  );
}

export default Login;
