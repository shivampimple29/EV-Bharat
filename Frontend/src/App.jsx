import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useMatch } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Chatbot from "./components/Chatbot";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/ProtectedRoute";
import Analytics from "./components/Analytics";
import EVToastContainer from "./components/EVToast";
import EVLoader from "./components/EVLoader";

/* Landing (eager — critical first paint) */
import Hero from "./components/landing_page/Hero";
import About from "./components/landing_page/About";
import FAQ from "./components/landing_page/FAQ";

/* Lazy-loaded routes (keeps mapbox-gl and secondary pages out of the initial / bundle!) */
const Auth = lazy(() => import("./components/Auth"));
const Login = lazy(() => import("./components/Login"));
const ResetPassword = lazy(() => import("./components/ResetPassword"));
const StationList = lazy(() => import("./components/Stationlist/StationList"));
const StationDetail = lazy(() => import("./components/Stationlist/StationDetail"));
const UserProfile = lazy(() => import("./components/After login/User/UserProfile"));
const BookSlotPage = lazy(() => import("./components/After login/User/BookSlotPage"));
const MyTickets = lazy(() => import("./components/After login/User/MyTickets"));
const AddStation = lazy(() => import("./components/After login/Charging Station/AddStation"));
const Verification = lazy(() => import("./components/After login/Charging Station/Verification"));
const RejectedStation = lazy(() => import("./components/After login/Charging Station/RejectedStation"));
const StationApproved = lazy(() => import("./components/After login/Charging Station/StationApproved"));
const AdminDashboard = lazy(() => import("./components/After login/Admin/AdminDashboard"));
const ManageStations = lazy(() => import("./components/After login/Admin/ManageStations"));
const ManageUsers = lazy(() => import("./components/After login/Admin/ManageUsers"));
const Guide = lazy(() => import("./components/Footer link/Guide"));
const ChargingTips = lazy(() => import("./components/Footer link/ChargingTips"));
const Contact = lazy(() => import("./components/Footer link/Contact"));
const TermsOfService = lazy(() => import("./components/Footer link/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./components/Footer link/PrivacyPolicy"));
const NotFound = lazy(() => import("./components/NotFound"));

function useAuthPage() {
  const isAuthRoute = Boolean(useMatch("/auth"));
  const isLoginRoute = Boolean(useMatch("/login"));
  const isResetRoute = Boolean(useMatch("/reset-password"));
  return isAuthRoute || isLoginRoute || isResetRoute;
}

function useHideChrome() {
  const isStationMapPage = Boolean(useMatch("/stations/:id"));
  const isAuthPage = useAuthPage();
  return isStationMapPage || isAuthPage;
}

function ConditionalNavbar() {
  if (useHideChrome()) return null;
  return <Navbar />;
}

function ConditionalFooter() {
  if (useHideChrome()) return null;
  return <Footer />;
}

function ConditionalChatbot() {
  if (useAuthPage()) return null;
  return <Chatbot />;
}

function App() {
  return (
    <BrowserRouter>
      {/* Global zero-size SVG gradient used by .ev-icon-gradient (<FontAwesomeIcon />) */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="ev-brand-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="20%" stopColor="#2dd4a8" />
            <stop offset="40%" stopColor="#18a59b" />
            <stop offset="60%" stopColor="#0f7a8a" />
            <stop offset="80%" stopColor="#0e4e73" />
            <stop offset="100%" stopColor="#0f2557" />
          </linearGradient>
        </defs>
      </svg>
      <Analytics />
      <EVToastContainer />
      <ScrollToTop />
      <ConditionalNavbar />
      <ConditionalChatbot />

      <Suspense fallback={<EVLoader fullScreen label="Loading..." className="bg-[#f8fafc]" />}>
        <Routes>
        {/* ── Landing ── */}
        <Route path="/" element={<><Hero /><About /><FAQ /></>} />

        {/* ── Auth (public) ── */}
        <Route path="/auth" element={<Auth />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* ── Stations (logged in only) ── */}
        <Route path="/stations" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin", "user"]}>
            <StationList />
          </ProtectedRoute>
        } />
        <Route path="/stations/:id" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin", "user"]}>
            <StationDetail />
          </ProtectedRoute>
        } />
        <Route path="/stations/:id/book" element={
          <ProtectedRoute allowedRoles={["user","station_owner"]}>
            <BookSlotPage />
          </ProtectedRoute>
        } />

        {/* ── User (logged in only) ── */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <UserProfile />
          </ProtectedRoute>
        } />
        <Route path="/my-tickets" element={
          <ProtectedRoute>
            <MyTickets />
          </ProtectedRoute>
        } />

        {/* ── Station Management (station_owner + admin) ── */}
        <Route path="/add-station" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin"]}>
            <AddStation />
          </ProtectedRoute>
        } />
        <Route path="/verification" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin"]}>
            <Verification />
          </ProtectedRoute>
        } />
        <Route path="/station-rejected" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin"]}>
            <RejectedStation />
          </ProtectedRoute>
        } />
        <Route path="/station-approved" element={
          <ProtectedRoute allowedRoles={["station_owner", "admin"]}>
            <StationApproved />
          </ProtectedRoute>
        } />

        {/* ── Admin only ── */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/manage-stations" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ManageStations />
          </ProtectedRoute>
        } />
        <Route path="/manage-users" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ManageUsers />
          </ProtectedRoute>
        } />
        
        {/* ── Footer Pages (public) ── */}
        <Route path="/guide" element={<Guide />} />
        <Route path="/charging-tips" element={<ChargingTips />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/help" element={<Navigate to="/#faq" replace />} />

        {/* ── 404 ── */}
        <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      <ConditionalFooter />
    </BrowserRouter>
  );
}

export default App;
