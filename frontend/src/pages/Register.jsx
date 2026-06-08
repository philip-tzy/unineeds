import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient.js";
import { saveSellerApprovalRequest } from "../utils/sellerApproval.js";

const initialForm = {
  role: "buyer",
  full_name: "",
  email: "",
  password: "",
  phone: "",
  address: "",
  store_name: "",
  store_description: "",
  payment_instructions: "",
};

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!form.full_name.trim()) {
      return "Nama lengkap wajib diisi.";
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      return "Format email belum valid.";
    }

    if (form.password.length < 8) {
      return "Password minimal 8 karakter.";
    }

    if (!form.phone.trim()) {
      return "Nomor telepon wajib diisi.";
    }

    if (!form.address.trim()) {
      return "Alamat wajib diisi.";
    }

    if (form.role === "seller" && !form.store_name.trim()) {
      return "Nama toko wajib diisi untuk seller.";
    }

    if (form.role === "seller" && !form.payment_instructions.trim()) {
      return "Instruksi pembayaran wajib diisi untuk seller.";
    }

    return "";
  };

  const buildPayload = () => {
    const payload = {
      role: form.role,
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    if (form.role === "seller") {
      payload.store_name = form.store_name.trim();
      payload.store_description = form.store_description.trim();
      payload.payment_instructions = form.payment_instructions.trim();
    }

    return payload;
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
      const payload = buildPayload();
      await axiosClient.post("/auth/register", payload);
      if (form.role === "seller") {
        saveSellerApprovalRequest(payload);
      }
      window.alert("Register berhasil. Silakan login.");
      navigate("/login");
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        caughtError.message ||
        "Register gagal. Coba periksa kembali data akun.";

      setError(message);
      window.alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-panel auth-panel-wide">
        <p className="eyebrow">Akun baru</p>
        <h1>Register</h1>

        <form className="form-stack" onSubmit={handleSubmit}>
          <fieldset className="role-picker">
            <legend>Pilih role</legend>
            <label>
              <input
                checked={form.role === "buyer"}
                name="role"
                type="radio"
                value="buyer"
                onChange={handleChange}
              />
              Buyer
            </label>
            <label>
              <input
                checked={form.role === "seller"}
                name="role"
                type="radio"
                value="seller"
                onChange={handleChange}
              />
              Seller
            </label>
          </fieldset>

          <div className="form-grid">
            <label>
              Nama lengkap
              <input
                autoComplete="name"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                required
              />
            </label>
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
                autoComplete="new-password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                required
              />
            </label>
            <label>
              Nomor telepon
              <input
                autoComplete="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <label>
            Alamat
            <textarea
              name="address"
              rows="3"
              value={form.address}
              onChange={handleChange}
              required
            />
          </label>

          {form.role === "seller" && (
            <div className="seller-fields">
              <label>
                Nama toko
                <input
                  name="store_name"
                  value={form.store_name}
                  onChange={handleChange}
                  required={form.role === "seller"}
                />
              </label>
              <label>
                Deskripsi toko
                <textarea
                  name="store_description"
                  rows="3"
                  value={form.store_description}
                  onChange={handleChange}
                />
              </label>
              <label>
                Instruksi pembayaran
                <textarea
                  name="payment_instructions"
                  rows="3"
                  value={form.payment_instructions}
                  onChange={handleChange}
                  required={form.role === "seller"}
                />
              </label>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}
          <button className="button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Mendaftarkan..." : "Register"}
          </button>
        </form>

        <p className="auth-note">
          Sudah punya akun? <Link to="/login">Login di sini</Link>
        </p>
      </div>
    </section>
  );
}

export default Register;
