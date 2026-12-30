import { useForm } from "react-hook-form";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useEffect, useState, useContext } from "react";
import { evToast } from "./EVToast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faEnvelope,
  faLock,
  faUser,
  faChevronDown,
  faArrowRight,
  faArrowLeft,
  faPhone,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";

import { AuthContext } from "../context/AuthContext";

// Official Google 4-color "G" mark (inline SVG — crisp at every zoom, never depends on external CDN)
function GoogleIcon({ className = "w-[18px] h-[18px]" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

// Dynamically load official Google Identity Services SDK only when user clicks Google button
function loadGoogleGsiScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google);
      return;
    }
    const existing = document.getElementById("google-gsi-sdk");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", () => reject(new Error("Could not load Google Sign-In.")));
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gsi-sdk";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Could not load Google Sign-In."));
    document.head.appendChild(script);
  });
}

function Auth() {

  useEffect(() => {
    window.scrollTo(0, 0);
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const {
    register,
    handleSubmit,
    getValues,
  } = useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useContext(AuthContext);

  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const redirectAfterAuth = (user) => {
    setTimeout(() => {
      const from = location.state?.from?.pathname;
      if (from) return navigate(from, { replace: true });
      if (user.role === "user") navigate("/stations");
      if (user.role === "admin") navigate("/admin");
      if (user.role === "station_owner") navigate("/add-station");
    }, 1000);
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const targetEmail = forgotEmail.trim();
    if (!targetEmail) {
      evToast.error("Please enter your email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        "https://ev-bharat-backend-j5s4.onrender.com/api/auth/forgot-password",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: targetEmail }),
        }
      );
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        evToast.error(result.error || "Could not send reset email. Please try again.");
        return;
      }
      setForgotSent(true);
      evToast.success("If that email is registered, a reset link has been sent.");
    } catch {
      evToast.error("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      evToast.error("Google Sign-In is not configured yet. Please add VITE_GOOGLE_CLIENT_ID.");
      return;
    }

    setGoogleLoading(true);
    try {
      const google = await loadGoogleGsiScript();
      if (!google?.accounts?.oauth2) {
        throw new Error("Google Sign-In is unavailable right now.");
      }

      const selectedRole = getValues("role");
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setGoogleLoading(false);
            if (tokenResponse?.error !== "popup_closed_by_user") {
              evToast.error("Google sign-in was cancelled.");
            }
            return;
          }
          try {
            const res = await fetch(
              "https://ev-bharat-backend-j5s4.onrender.com/api/auth/google",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  accessToken: tokenResponse.access_token,
                  role: selectedRole === "station_owner" ? "station_owner" : "user",
                }),
              }
            );
            const result = await res.json().catch(() => ({}));
            if (!res.ok) {
              evToast.error(result.error || "Google sign-in failed.");
              return;
            }
            login(result.user, result.token);
            evToast.success("Signed in with Google!");
            redirectAfterAuth(result.user);
          } catch {
            evToast.error("Server error. Please try again.");
          } finally {
            setGoogleLoading(false);
          }
        },
        error_callback: () => {
          setGoogleLoading(false);
        },
      });

      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err) {
      setGoogleLoading(false);
      evToast.error(err.message || "Could not start Google Sign-In.");
    }
  };

  const onSubmit = async (data) => {
    if (!data.email || !data.password || !data.role) {
      evToast.error("Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(`https://ev-bharat-backend-j5s4.onrender.com${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          phoneNumber: data.phoneNumber,
          role: data.role,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        evToast.error(result.error || "Something went wrong");
        return;
      }

      login(result.user, result.token);
      evToast.success(isLogin ? "Login Successful!" : "Registration Successful!");
      redirectAfterAuth(result.user);

    } catch (err) {
      evToast.error("Server error. Please try again.");
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // const guestLogin = () => {
  //   login({ name: "Guest", role: "user" }, null);
  //   toast.info("Logged in as Guest");
  //   navigate("/stations");
  // };

  const inputBase = `w-full bg-gray-50 border border-gray-200 rounded-xl
                     px-4 py-3 pl-11 text-sm text-gray-800
                     placeholder-gray-400 outline-none
                     focus:border-emerald-400 focus:bg-white
                     focus:ring-2 focus:ring-emerald-100
                     transition-all duration-200`;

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
        className="absolute top-10 left-10 w-72 h-72
                      bg-emerald-500/5 rounded-full blur-3xl
                      animate-[pulse_6s_ease-in-out_infinite] pointer-events-none"
      />
      <div
        className="absolute bottom-10 right-10 w-80 h-80
                      bg-teal-500/5 rounded-full blur-3xl
                      animate-[pulse_8s_ease-in-out_infinite] pointer-events-none"
      />

      {/* Spark particles */}
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="absolute w-0.5 h-0.5 rounded-full bg-emerald-400
                     animate-[ping_3s_ease-in-out_infinite] pointer-events-none"
          style={{
            top: `${15 + i * 15}%`,
            left: `${8 + i * 18}%`,
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${2 + i * 0.4}s`,
            opacity: 0.4,
          }}
        />
      ))}

      {/* ── Card ── */}
      <div
        className={`relative w-full max-w-md
                       transition-all duration-700 ease-out
                       ${visible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-8 scale-95"
          }`}
      >
        {/* Card glow */}
        <div
          className="absolute -inset-1 rounded-3xl
                        bg-gradient-to-r from-emerald-500/20 to-teal-500/20
                        blur-lg opacity-60 pointer-events-none"
        />

        <div
          className="relative bg-white rounded-3xl shadow-2xl
                        border border-gray-100 overflow-hidden"
        >
          {/* Top accent bar */}
          <div className="h-1 w-full ev-bg-gradient" />

          <div className="p-8">
            {/* Logo + title */}
            <div className="flex flex-col items-center mb-8">
              <Link
                to="/"
                title="Back to EV Bharat Home"
                aria-label="Back to EV Bharat Home"
                className="relative mb-4 group cursor-pointer"
              >
                <div
                  className="absolute inset-0 rounded-full
                                bg-emerald-300/20 blur-md group-hover:bg-emerald-300/35 transition-colors"
                />
                <div
                  className="relative w-14 h-14 rounded-full
                                ev-bg-gradient
                                flex items-center justify-center
                                shadow-lg shadow-emerald-200
                                group-hover:scale-105 transition-transform duration-200"
                >
                  <FontAwesomeIcon
                    icon={faBolt}
                    className="text-white text-xl"
                  />
                </div>
              </Link>
              <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
                {isForgot
                  ? "Forgot Password"
                  : isLogin
                    ? "Welcome Back"
                    : "Create Account"}
              </h2>
              <p className="text-gray-400 text-sm mt-1 text-center">
                {isForgot
                  ? "Enter your email to receive a reset link"
                  : isLogin
                    ? "Sign in to your EV Bharat account"
                    : "Join India's EV charging network"}
              </p>
            </div>

            {isForgot ? (
              <div className="space-y-4">
                {forgotSent ? (
                  <div className="text-center space-y-4 py-2">
                    <div className="w-12 h-12 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center mx-auto">
                      <FontAwesomeIcon icon={faCircleCheck} className="ev-icon-gradient text-xl" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-gray-900">Check your inbox</p>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        If an account exists for <span className="font-semibold text-gray-700">{forgotEmail}</span>, we sent a password reset link (valid for 15 minutes).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgot(false);
                        setForgotSent(false);
                        setIsLogin(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 ev-bg-gradient text-white py-3 rounded-xl text-sm font-semibold shadow-md shadow-emerald-200 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
                      Back to Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    <div className="relative">
                      <FontAwesomeIcon
                        icon={faEnvelope}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none"
                      />
                      <input
                        type="email"
                        placeholder="Registered Email Address"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className={inputBase}
                        autoComplete="email"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 ev-bg-gradient text-white py-3 rounded-xl text-sm font-semibold shadow-md shadow-emerald-200 hover:brightness-110 active:scale-95 disabled:opacity-60 transition-all cursor-pointer mt-2"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          Send Reset Link
                          <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                        </>
                      )}
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgot(false);
                          setForgotSent(false);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors cursor-pointer"
                      >
                        <FontAwesomeIcon icon={faArrowLeft} className="text-[10px]" />
                        Back to Login
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
            <>
            {/* Toggle tabs */}
            <div
              className="flex bg-gray-50 border border-gray-200
                            rounded-xl p-1 mb-7 gap-1"
            >
              {["Login", "Register"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setIsLogin(tab === "Login")}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold
                              transition-all duration-200
                              ${(tab === "Login") === isLogin
                      ? "bg-white text-teal-500 shadow-sm border border-gray-200"
                      : "text-gray-400 hover:text-gray-600"
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Full Name — register only */}
              <div
                className={`overflow-hidden transition-all duration-400
                               ${!isLogin ? "max-h-24 opacity-100" : "max-h-0 opacity-0"}`}
              >
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faUser}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2
                               text-gray-400 text-xs pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="Full Name"
                    className={inputBase}
                    {...register("name")}
                  />
                </div>
              </div>

              {/* Phone Number — register only */}
              <div
                className={`overflow-hidden transition-all duration-400
               ${!isLogin ? "max-h-24 opacity-100" : "max-h-0 opacity-0"}`}
              >
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faPhone}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2
                 text-gray-400 text-xs pointer-events-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    className={inputBase}
                    {...register("phoneNumber")}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="relative">
                <FontAwesomeIcon
                  icon={faEnvelope}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2
                             text-gray-400 text-xs pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="Email or Username"
                  className={inputBase}
                  {...register("email")}
                />
              </div>

              {/* Password */}
              <div className="relative">
                <FontAwesomeIcon
                  icon={faLock}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2
                             text-gray-400 text-xs pointer-events-none"
                />
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Password"
                  className={`${inputBase} pr-11`}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2
                             text-gray-400 hover:text-teal-500
                             transition-colors duration-200"
                >
                  <i
                    className={`fa-solid text-xs
                                 ${showPass ? "fa-eye-slash" : "fa-eye"}`}
                  />
                </button>
              </div>

              {/* Forgot Password — login mode only */}
              {isLogin && (
                <div className="flex justify-end -mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const typed = getValues("email") || "";
                      if (typed.includes("@")) setForgotEmail(typed);
                      setForgotSent(false);
                      setIsForgot(true);
                    }}
                    className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Role */}
              <div className="relative">
                <FontAwesomeIcon
                  icon={faBolt}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2
                             text-gray-400 text-xs pointer-events-none z-10"
                />
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2
                             text-gray-400 text-xs pointer-events-none z-10"
                />
                <select
                  className={`${inputBase} pr-9 appearance-none cursor-pointer`}
                  {...register("role")}
                >
                  <option value="">Select Role</option>
                  <option value="user">User</option>
                  {isLogin && <option value="admin">Admin</option>}
                  <option value="station_owner">Station Owner</option>
                </select>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2
                           ev-bg-gradient
                           text-white py-3 rounded-xl text-sm font-semibold
                           shadow-md shadow-emerald-200
                           hover:shadow-lg hover:shadow-emerald-200
                           hover:scale-[1.02] hover:brightness-110
                           active:scale-95 disabled:opacity-60
                           disabled:cursor-not-allowed disabled:hover:scale-100
                           transition-all duration-200 mt-2"
              >
                {loading ? (
                  <>
                    <div
                      className="w-4 h-4 rounded-full border-2 border-white/30
                                    border-t-white animate-spin"
                    />
                    Processing...
                  </>
                ) : (
                  <>
                    {isLogin ? "Login" : "Register"}
                    <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-gray-400 text-xs font-medium">
                or continue with
              </span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* Official Google Sign-In button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="w-full flex items-center justify-center gap-3
                         border border-gray-200 bg-white
                         text-[#1f1f1f] py-3 rounded-xl text-sm font-medium
                         hover:bg-gray-50 hover:border-gray-300
                         hover:shadow-md active:scale-[0.99]
                         disabled:opacity-60 disabled:cursor-not-allowed
                         transition-all duration-200 shadow-sm cursor-pointer"
              style={{ fontFamily: "'Roboto', 'Poppins', sans-serif" }}
            >
              {googleLoading ? (
                <div className="w-4 h-4 rounded-full border-2 border-gray-200 border-t-[#4285F4] animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              <span>{isLogin ? "Sign in with Google" : "Sign up with Google"}</span>
            </button>
            </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Auth;
