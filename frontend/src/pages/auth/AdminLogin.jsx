
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
} from "lucide-react";

import logo from "../../assets/images/tokyo-travel-bureau-logo.png";

function AdminLogin() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // Handle Input Changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
  };

  // Admin Login API
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { data } = await axios.post(
        "http://localhost:5000/api/users/login",
        formData
      );

      // Validate API Response
      if (!data.success || !data.token || !data.user) {
        throw new Error("Invalid server response.");
      }

      // Check Admin Role
      if (data.user.role !== "ADMIN") {
        throw new Error("Access denied. Admin account required.");
      }

      // Get Admin ID
      const adminId = data.user.id || data.user._id;

      if (!adminId) {
        throw new Error("Admin ID not found in server response.");
      }

      // Save Admin Details
      const adminData = {
        ...data.user,
        id: adminId,
      };

      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(adminData));

      // Redirect to Dashboard
      navigate("/admin/dashboard");

    } catch (err) {
      console.error("Admin Login Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClassName =
    "h-13 w-full rounded-xl border border-slate-300 bg-slate-50 ps-4! text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-[#063d54] focus:bg-white focus:ring-4 focus:ring-[#063d54]/15";

  return (
    <main className="p-[clamp(0.875rem,4vw,3rem)]! grid min-h-dvh place-items-center bg-[#E9F6F9]">
      <div className="grid w-full max-w-[34rem] overflow-hidden rounded-3xl border border-[#063d54]/10 bg-white shadow-xl shadow-[#063d54]/10 lg:max-w-6xl lg:grid-cols-[1.1fr_1fr]">
        <div className="relative hidden overflow-hidden bg-[#063d54] lg:flex lg:items-end">
          <img
            src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1400"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#03283a] via-[#03283a]/60 to-[#03283a]/10" />

          <div className="p-[clamp(2.25rem,4.5vw,3.75rem)]! relative max-w-lg">
            <div className="mb-5! h-1 w-12 rounded-full bg-[#FFB539]" />
            <p className="text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
              Your Japan travel<br />workspace.
            </p>
            <p className="mt-4! max-w-xs text-sm leading-6 text-white/90">
              Manage travellers, bookings, and itineraries from one place.
            </p>
          </div>
        </div>

        <section aria-labelledby="admin-login-heading" className="p-[clamp(1.25rem,5vw,3.25rem)]! flex min-w-0 items-center justify-center">
          <div className="w-full max-w-sm">
            <img
              src={logo}
              alt="Tokyo Travel Bureau"
              width={1000}
              height={186}
              className="mb-[clamp(1.5rem,4vw,2.5rem)]! block h-auto w-52 max-w-full object-contain sm:w-60"
            />

            <div className="mb-[clamp(1.25rem,3vw,1.75rem)]!">
              <h1 id="admin-login-heading" className="text-3xl font-bold tracking-tight text-[#063d54] sm:text-4xl">
                Admin sign in
              </h1>
              <p className="mt-2! text-sm leading-6 text-slate-600">
                Sign in to manage Tokyo Travel Bureau operations.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-4 sm:gap-5">
              <div>
                <label htmlFor="admin-email" className="mb-2! block text-sm font-semibold text-slate-800">
                  Email address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                  autoComplete="username"
                  required
                  className={inputClassName + " pe-4!"}
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="mb-2! block text-sm font-semibold text-slate-800">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className={inputClassName + " pe-14!"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-1 right-1 grid w-11 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-[#E9F6F9] hover:text-[#063d54] focus-visible:outline-2 focus-visible:outline-[#063d54]"
                  >
                    {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="wrap-anywhere rounded-xl border border-red-200 bg-red-50 px-4! py-3! text-sm text-red-800">
                  {error}
                </div>
              )}

              <label className="flex min-h-8 w-fit cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                <input type="checkbox" className="size-4 accent-[#063d54]" />
                Remember me
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#063d54] px-4! py-3! text-center text-sm font-semibold text-white shadow-md shadow-[#063d54]/15 transition-colors hover:bg-[#0d546a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#063d54] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing In..." : "Sign In to Dashboard"}
                {!loading && <ArrowRight size={18} className="shrink-0" aria-hidden="true" />}
              </button>
            </form>

            <footer className="mt-6! pt-4! flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-200 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <LockKeyhole size={14} aria-hidden="true" />
                Secure admin access
              </span>
              <span>&copy; 2026 Tokyo Travel Bureau</span>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminLogin;
