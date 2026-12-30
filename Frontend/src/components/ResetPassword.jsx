import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faLock, faArrowRight, faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { evToast } from "./EVToast";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token] = useState(() => searchParams.get("token") || "");
  const [email] = useState(() => searchParams.get("email") || "");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Scrub sensitive reset token and email from URL bar / browser history
    if (window.location.search) {
      window.history.replaceState({}, "", "/reset-password");
    }
    const t = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  const inputBase = `w-full bg-gray-50 border border-gray-200 rounded-xl
                     px-4 py-3 pl-11 pr-11 text-sm text-gray-800
                     placeholder-gray-400 outline-none
                     focus:border-emerald-400 focus:bg-white
                     focus:ring-2 focus:ring-emerald-100
                     transition-all duration-200`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token || !email) {
      evToast.error("Invalid or missing reset link. Please request a new one.");
      return;
    }
    if (password.length < 6) {
      evToast.error("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      evToast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        "https://ev-bharat-backend-j5s4.onrender.com/api/auth/reset-password",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, email, password }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        evToast.error(data.error || "Unable to reset password. Link may have expired.");
        return;
      }
      evToast.success("Password updated! Please log in with your new password.");
      setTimeout(() => navigate("/auth", { replace: true }), 1200);
    } catch {
      evToast.error("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center
                 bg-slate-950 px-4 py-8 relative overflow-hidden
                 [background-image:linear-gradient(to_right,rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.06)_1px,transparent_1px)]
                 [background-size:72px_72px]"
    >
      <div
        className="absolute inset-0
                   bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.12),transparent_60%)]
                   pointer-events-none"
      />
      <div
        className={`relative w-full max-w-md transition-all duration-700 ease-out
                    ${visible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-8 scale-95"}`}
      >
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 blur-lg opacity-60 pointer-events-none" />
        <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
          <div className="h-1 w-full ev-bg-gradient" />
          <div className="p-8">
            <div className="flex flex-col items-center mb-7">
              <Link
                to="/"
                title="Back to EV Bharat Home"
                aria-label="Back to EV Bharat Home"
                className="relative mb-4 group cursor-pointer"
              >
                <div className="absolute inset-0 rounded-full bg-emerald-300/20 blur-md group-hover:bg-emerald-300/35 transition-colors" />
                <div className="relative w-14 h-14 rounded-full ev-bg-gradient flex items-center justify-center shadow-lg shadow-emerald-200 group-hover:scale-105 transition-transform duration-200">
                  <FontAwesomeIcon icon={faBolt} className="text-white text-xl" />
                </div>
              </Link>
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                Set New Password
              </h2>
              <p className="text-gray-400 text-sm mt-1 text-center truncate max-w-full">
                {email ? `For ${email}` : "Enter a new password for your account"}
              </p>
            </div>

            {!token || !email ? (
              <div className="text-center space-y-4">
                <p className="text-sm text-gray-600 leading-relaxed">
                  This password reset link is incomplete or invalid. Please request a fresh reset link from the login page.
                </p>
                <Link
                  to="/auth"
                  className="w-full inline-flex items-center justify-center gap-2 ev-bg-gradient text-white py-3 rounded-xl text-sm font-semibold shadow-md shadow-emerald-200 hover:brightness-110 transition-all"
                >
                  <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
                  Back to Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faLock}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none"
                  />
                  <input
                    type={showPass ? "text" : "password"}
                    placeholder="New Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputBase}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-teal-500 transition-colors"
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    <i className={`fa-solid text-xs ${showPass ? "fa-eye-slash" : "fa-eye"}`} />
                  </button>
                </div>

                <div className="relative">
                  <FontAwesomeIcon
                    icon={faLock}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none"
                  />
                  <input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputBase}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-teal-500 transition-colors"
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    <i className={`fa-solid text-xs ${showConfirm ? "fa-eye-slash" : "fa-eye"}`} />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 ev-bg-gradient text-white py-3 rounded-xl text-sm font-semibold shadow-md shadow-emerald-200 hover:brightness-110 active:scale-95 disabled:opacity-60 transition-all cursor-pointer mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      Update Password
                      <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                    </>
                  )}
                </button>

                <div className="text-center pt-1">
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="text-[10px]" />
                    Back to Login
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
