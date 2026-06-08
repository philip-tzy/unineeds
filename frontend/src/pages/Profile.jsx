import { useEffect, useMemo, useState } from "react";
import axiosClient from "../api/axiosClient.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { toBackendFileUrl } from "../utils/fileUrl.js";

const emptyAddress = {
  label: "",
  recipient_name: "",
  phone: "",
  address: "",
  is_default: false,
};

function getProfileStorageKey(user, role) {
  return `unineeds_profile_${role}_${user?.id || user?.email || "current"}`;
}

function getInitialProfile(user, role) {
  return {
    full_name: user?.full_name || user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    store_name: user?.store_name || "",
    store_description: user?.store_description || "",
    payment_instructions: user?.payment_instructions || "",
    qris_image_url: user?.qris_image_url || "",
    addresses: [
      {
        ...emptyAddress,
        label: role === "seller" ? "Alamat Toko" : "Alamat Utama",
        recipient_name: user?.full_name || user?.name || "",
        phone: user?.phone || "",
        address: user?.address || "",
        is_default: true,
      },
    ],
  };
}

function readLocalProfile(user, role) {
  const key = getProfileStorageKey(user, role);
  const raw = localStorage.getItem(key);

  if (!raw) {
    return getInitialProfile(user, role);
  }

  try {
    return { ...getInitialProfile(user, role), ...JSON.parse(raw) };
  } catch {
    localStorage.removeItem(key);
    return getInitialProfile(user, role);
  }
}

function normalizeProfile(payload, fallbackProfile) {
  const data = payload?.data || payload;
  const profile = data?.profile || data?.user || data?.seller || data || {};

  return {
    ...fallbackProfile,
    ...profile,
    addresses: Array.isArray(profile.addresses)
      ? profile.addresses
      : fallbackProfile.addresses,
  };
}

function Profile() {
  const { user, role } = useAuth();
  const [profile, setProfile] = useState(() => readLocalProfile(user, role));
  const [qrisFile, setQrisFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const storageKey = useMemo(() => getProfileStorageKey(user, role), [user, role]);
  const qrisPreviewUrl = useMemo(() => {
    if (qrisFile) {
      return URL.createObjectURL(qrisFile);
    }

    return toBackendFileUrl(profile.qris_image_url || profile.qris_url || "");
  }, [qrisFile, profile.qris_image_url, profile.qris_url]);

  useEffect(() => {
    return () => {
      if (qrisFile && qrisPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(qrisPreviewUrl);
      }
    };
  }, [qrisFile, qrisPreviewUrl]);

  useEffect(() => {
    let isMounted = true;

    async function fetchProfile() {
      setIsLoading(true);
      setError("");

      try {
        const response = await axiosClient.get("/profile");

        if (isMounted) {
          const nextProfile = normalizeProfile(response.data, readLocalProfile(user, role));
          setProfile(nextProfile);
          localStorage.setItem(storageKey, JSON.stringify(nextProfile));
        }
      } catch {
        if (isMounted) {
          setProfile(readLocalProfile(user, role));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [role, storageKey, user]);

  const updateField = (name, value) => {
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const updateAddress = (index, field, value) => {
    setProfile((current) => ({
      ...current,
      addresses: current.addresses.map((address, addressIndex) =>
        addressIndex === index ? { ...address, [field]: value } : address
      ),
    }));
  };

  const addAddress = () => {
    setProfile((current) => ({
      ...current,
      addresses: [...current.addresses, { ...emptyAddress, label: `Alamat ${current.addresses.length + 1}` }],
    }));
  };

  const removeAddress = (index) => {
    setProfile((current) => ({
      ...current,
      addresses: current.addresses.filter((_, addressIndex) => addressIndex !== index),
    }));
  };

  const setDefaultAddress = (index) => {
    setProfile((current) => ({
      ...current,
      addresses: current.addresses.map((address, addressIndex) => ({
        ...address,
        is_default: addressIndex === index,
      })),
    }));
  };

  const handleQrisChange = (event) => {
    const file = event.target.files?.[0] || null;

    if (file && !["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setError("QRIS must be a jpg, jpeg, png, or webp image.");
      window.alert("QRIS must be a jpg, jpeg, png, or webp image.");
      event.target.value = "";
      return;
    }

    if (file && file.size > 2 * 1024 * 1024) {
      setError("QRIS file size must be 2MB or less.");
      window.alert("QRIS file size must be 2MB or less.");
      event.target.value = "";
      return;
    }

    setError("");
    setQrisFile(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    if (!profile.full_name.trim()) {
      setError("Name is required.");
      window.alert("Name is required.");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const payload = {
        ...profile,
        addresses: profile.addresses.filter((address) => address.address.trim()),
      };

      localStorage.setItem(storageKey, JSON.stringify(payload));

      try {
        await axiosClient.put("/profile", payload);
      } catch {
        if (role === "seller") {
          await axiosClient.put("/seller/profile", payload);
        }
      }

      if (role === "seller" && qrisFile) {
        const formData = new FormData();
        formData.append("file", qrisFile);
        formData.append("qris", qrisFile);
        formData.append("qris_image", qrisFile);

        try {
          await axiosClient.post("/seller/profile/qris", formData);
        } catch {
          localStorage.setItem(
            storageKey,
            JSON.stringify({ ...payload, qris_image_url: qrisPreviewUrl })
          );
        }
      }

      window.alert("Profile saved successfully.");
    } catch (caughtError) {
      const message =
        caughtError.response?.data?.message ||
        caughtError.response?.data?.detail ||
        "Profile failed to save.";

      setError(message);
      window.alert(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="state-box">Loading profile...</div>;
  }

  return (
    <section className="profile-page">
      <div className="catalog-header">
        <div>
          <p className="eyebrow">{role === "seller" ? "Seller Profile" : "Customer Profile"}</p>
          <h1>Profile</h1>
          <p className="muted-text">Complete your information so buyers and sellers can know each other.</p>
        </div>
      </div>

      <form className="profile-layout" onSubmit={saveProfile}>
        <div className="profile-main">
          <div className="profile-card">
            <h2>Account Information</h2>
            <div className="form-grid">
              <label>
                Full name
                <input
                  value={profile.full_name}
                  onChange={(event) => updateField("full_name", event.target.value)}
                  required
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={profile.email}
                  onChange={(event) => updateField("email", event.target.value)}
                />
              </label>
              <label>
                Phone number
                <input
                  value={profile.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                />
              </label>
            </div>
          </div>

          {role === "seller" && (
            <div className="profile-card">
              <h2>Store Information</h2>
              <div className="form-grid">
                <label>
                  Store name
                  <input
                    value={profile.store_name}
                    onChange={(event) => updateField("store_name", event.target.value)}
                  />
                </label>
                <label>
                  Store description
                  <textarea
                    rows="3"
                    value={profile.store_description}
                    onChange={(event) => updateField("store_description", event.target.value)}
                  />
                </label>
              </div>
              <label>
                Payment steps
                <textarea
                  rows="5"
                  value={profile.payment_instructions}
                  onChange={(event) => updateField("payment_instructions", event.target.value)}
                  placeholder="Example: Transfer to this account..., then upload payment proof."
                />
              </label>
              <label>
                Upload QRIS optional
                <input accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" type="file" onChange={handleQrisChange} />
              </label>
              {qrisPreviewUrl && (
                <div className="qris-preview">
                  <img src={qrisPreviewUrl} alt="QRIS pembayaran seller" />
                </div>
              )}
            </div>
          )}

          <div className="profile-card">
            <div className="address-header">
              <h2>Addresses</h2>
              <button className="button-secondary" type="button" onClick={addAddress}>
                Add Address
              </button>
            </div>
            <div className="address-list">
              {profile.addresses.map((address, index) => (
                <article className="address-card" key={`${address.label}-${index}`}>
                  <div className="form-grid">
                    <label>
                      Label
                      <input
                        value={address.label}
                        onChange={(event) => updateAddress(index, "label", event.target.value)}
                      />
                    </label>
                    <label>
                      Recipient name
                      <input
                        value={address.recipient_name}
                        onChange={(event) =>
                          updateAddress(index, "recipient_name", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Telepon
                      <input
                        value={address.phone}
                        onChange={(event) => updateAddress(index, "phone", event.target.value)}
                      />
                    </label>
                  </div>
                  <label>
                    Address details
                    <textarea
                      rows="3"
                      value={address.address}
                      onChange={(event) => updateAddress(index, "address", event.target.value)}
                    />
                  </label>
                  <div className="address-actions">
                    <button
                      className={address.is_default ? "button-danger" : "button-secondary"}
                      type="button"
                      onClick={() => setDefaultAddress(index)}
                    >
                      {address.is_default ? "Default Address" : "Set as Default"}
                    </button>
                    {profile.addresses.length > 1 && (
                      <button className="text-button" type="button" onClick={() => removeAddress(index)}>
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>

        <aside className="profile-summary">
          <p className="eyebrow">Preview</p>
          <h2>{role === "seller" ? profile.store_name || profile.full_name : profile.full_name}</h2>
          <p>{role === "seller" ? profile.store_description || "Seller UniNeeds" : profile.email}</p>
          <strong>
            {profile.addresses.find((address) => address.is_default)?.label || "Belum ada default"}
          </strong>
          {error && <p className="form-error">{error}</p>}
          <button className="button-danger" type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Profile"}
          </button>
        </aside>
      </form>
    </section>
  );
}

export default Profile;
