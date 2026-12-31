<div align="center">

<img src="./Frontend/public/favicon.svg" alt="EV Bharat Logo" width="84">

# EV Bharat

**Smart EV Charging Station Locator, Route Planner & AI Assistant for India**

<p align="center">
  <img src="./docs/assets/badges/live-site-dark.png#gh-dark-mode-only" alt="Live Site" width="68" height="78"><img src="./docs/assets/badges/live-site-light.png#gh-light-mode-only" alt="Live Site" width="68" height="78">&#32;<img src="./docs/assets/badges/eva-bot-dark.png#gh-dark-mode-only" alt="EVA Bot" width="68" height="78"><img src="./docs/assets/badges/eva-bot-light.png#gh-light-mode-only" alt="EVA Bot" width="68" height="78">&#32;<img src="./docs/assets/badges/winners-dark.png#gh-dark-mode-only" alt="Colloquium 2K26 Winners" width="68" height="78"><img src="./docs/assets/badges/winners-light.png#gh-light-mode-only" alt="Colloquium 2K26 Winners" width="68" height="78">&#32;<img src="./docs/assets/badges/pwa-dark.png#gh-dark-mode-only" alt="Installable PWA" width="68" height="78"><img src="./docs/assets/badges/pwa-light.png#gh-light-mode-only" alt="Installable PWA" width="68" height="78">
</p>

<img src="./docs/images/desktop/hero.png" alt="EV Bharat Desktop Hero Landing Page" width="100%">

<sub><b>Landing Page</b> — Full-screen dark hero with city quick-filters, live search bar, and floating EVA assistant trigger.</sub>

</div>

---

## Achievement & Academic Context

<div align="center">
<table>
  <tr>
    <td width="37%" align="center" valign="middle">
      <img src="./docs/images/achievement/colloquium-2k26-winners.jpeg" alt="EV Bharat Team winning Colloquium 2K26 at St. Francis Institute of Technology" width="285">
    </td>
    <td width="63%" align="center" valign="middle">
      <img src="./docs/assets/achievement-card-dark.svg#gh-dark-mode-only" alt="Colloquium 2K26 Winners — Team EV Bharat, Mentor Prof. Dhanashri Lamane, St. Francis Institute of Technology" width="500"><img src="./docs/assets/achievement-card-light.svg#gh-light-mode-only" alt="Colloquium 2K26 Winners — Team EV Bharat, Mentor Prof. Dhanashri Lamane, St. Francis Institute of Technology" width="500">
    </td>
  </tr>
</table>
</div>

---

## Overview

<p align="center">
  <img src="./docs/assets/overview-dark.svg#gh-dark-mode-only" alt="EV Bharat Platform Overview — Geospatial Discovery, Virtual EV Garage, Live Navigation, Booking & EV Pass, EVA AI Assistant, Three-Tier Roles" width="100%"><img src="./docs/assets/overview-light.svg#gh-light-mode-only" alt="EV Bharat Platform Overview — Geospatial Discovery, Virtual EV Garage, Live Navigation, Booking & EV Pass, EVA AI Assistant, Three-Tier Roles" width="100%">
</p>

---

## Desktop View

### Station Discovery & Filtering
<img src="./docs/images/desktop/station-list.png" alt="EV Bharat Desktop Station List" width="100%">

- **Multi-Filter Search:** Filter by availability, verification badge, charger type, power output, minimum rating, or one-tap **Near You** GPS lookup.
- **Structured Cards:** Operator name, location, connector specs (CCS2, CHAdeMO, Type 2), kW rating, and available port counts.

### Interactive Map & Station Detail
<img src="./docs/images/desktop/map-detail.png" alt="EV Bharat Desktop Map and Station Detail Panel" width="100%">

- **Split Workspace:** Collapsible station detail drawer beside a full-bleed Mapbox GL JS canvas with custom EV markers and your live vehicle avatar.
- **Quick Actions:** Instant **Directions**, **Book Slot**, connector/port counts, ratings, **Ports** availability tab, **Reviews** tab, and map style switcher (`Streets`).

---

## Mobile View

Designed mobile-first with responsive touch targets, a slide-out navigation drawer, compact pill filters, and a native-feeling bottom sheet on map views.

<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/hero.png" alt="EV Bharat Mobile Landing Page" width="211"><br>
      <sub><b>Landing Hero</b><br>Stacked search, city pills, menu &amp; EVA trigger</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/station-list.png" alt="EV Bharat Mobile Station List" width="210"><br>
      <sub><b>Station Discovery</b><br>Compact Filters + Near You toggles</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/map-detail.png" alt="EV Bharat Mobile Map and Bottom Sheet" width="212"><br>
      <sub><b>Map &amp; Bottom Sheet</b><br>Directions, Plan Route &amp; Book Slot pills</sub>
    </td>
  </tr>
</table>
</div>

---

## Feature Journey

### Route Planning & Live Turn-by-Turn Navigation
<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/01-direction-preview.png" alt="Direction Preview with Battery Arrival Estimate" width="220"><br>
      <sub><b>Direction Preview</b><br>GPS route, ETA &amp; arrival battery estimate</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/02-trip-planner.png" alt="EV Trip Planner with Charging Stops" width="220"><br>
      <sub><b>EV Trip Planner</b><br>141.9 km, 72 stops, ~36% arr. &amp; Plan/Stops/Steps tabs</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/03-turn-by-turn.png" alt="Live Turn-by-Turn Navigation Banner" width="220"><br>
      <sub><b>Turn-by-Turn Navigation</b><br>Live maneuver banner &amp; follow-up turn preview</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Vehicle-aware arrival SoC calculation, multi-stop corridor trip planning, inline **Garage** switcher, floating recenter controls, and live navigation HUD.

---

### Interactive Map Styles & Station Reviews
<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/09-map-streets.png" alt="Mapbox Streets Map Style" width="230"><br>
      <sub><b>Streets Map</b><br>Detailed road network, highways &amp; charger pins</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/08-map-light.png" alt="Mapbox Light Map Style" width="230"><br>
      <sub><b>Light Map</b><br>Minimal low-contrast canvas highlighting EV stations</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/11-map-globe.png" alt="Mapbox 3D Globe View" width="230"><br>
      <sub><b>3D Globe View</b><br>Full-planet Mapbox projection with live vehicle marker</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/10-station-reviews.png" alt="Station Reviews and Star Ratings" width="230"><br>
      <sub><b>Station Reviews &amp; Ratings</b><br>Community feedback &amp; auto-recalculating averages</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Instant switching between **Streets**, **Light**, and **3D Globe** projections, plus tabbed **Ports** &amp; **Reviews** right inside the station drawer.

---

### Virtual EV Garage & Color Studio
An interactive showroom replacing plain dropdowns with **Cars, Scooters, Bikes, and Custom EVs**. Chosen specs drive route battery math and customize both your vehicle avatar and navigation arrow marker.

<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/05-garage-scooter.png" alt="Virtual EV Garage - Scooter Selection" width="230"><br>
      <sub><b>EV Showroom (Scooters)</b><br>Preset specs, range, plug type &amp; battery slider</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/04-garage-custom-ev.png" alt="Virtual EV Garage - Custom EV Builder" width="230"><br>
      <sub><b>Custom EV Builder</b><br>Configure silhouette &amp; personalized vehicle specs</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/06-color-ring-solid.png" alt="Solid Color Picker for Navigation Arrow Marker" width="230"><br>
      <sub><b>Solid Marker Color Picker</b><br>Custom hue &amp; brightness for the navigation arrow</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/07-color-ring-gradient.png" alt="Dual-Stop Gradient Paint Picker for EV Avatar" width="230"><br>
      <sub><b>Gradient EV Paint Picker</b><br>Dual-stop color ring syncing live to the map avatar</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Live starting battery slider, Arrow/Vehicle marker toggle, preset kWh/range/connector specs, and real-time color ring customization.

---

### Slot Booking, Checkout & Digital EV Pass
End-to-end reservation flow—from picking an hourly window and paying securely to presenting a scannable **EV Bharat Pass** on arrival.

<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/23-book-a-charging-slot.png" alt="Book a Charging Slot Date and Time Grid" width="220"><br>
      <sub><b>1. Pick Date &amp; Slot</b><br>Live availability across 24 hourly windows</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/21-booking-slots-and-duration.png" alt="Slot Booking Charger Type and Duration Summary" width="220"><br>
      <sub><b>2. Charger &amp; Duration</b><br>Select CCS2, 1–4h duration &amp; dynamic estimate</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/13-card-checkout.png" alt="Credit and Debit Card Checkout" width="220"><br>
      <sub><b>3. Card Checkout</b><br>Live preview supporting Visa, Mastercard &amp; RuPay</sub>
    </td>
  </tr>
</table>
</div>

<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/22-pending-ev-pass.png" alt="Pending EV Bharat Pass" width="230"><br>
      <sub><b>4. Pending EV Pass</b><br>Generated ticket awaiting checkout with Pay Now CTA</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/12-booking-entry-qr.png" alt="Confirmed EV Bharat Pass with Entry QR" width="230"><br>
      <sub><b>5. Confirmed Pass &amp; Entry QR</b><br>Scannable arrival QR, My Tickets &amp; Directions</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Live `PENDING` → `CONFIRMED` pass transition, dual **Pass Details / Entry QR** tabs, dynamic fare calculation, and one-tap **View My Tickets**, **Directions**, or **+ Book Another**.

---

### EVA — AI Charging Assistant
A domain-trained **Rasa NLU** chatbot deployed on **HuggingFace Spaces** that queries the live EV Bharat backend to answer natural-language station questions.

<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/16-eva-welcome.png" alt="EVA AI Assistant Welcome Screen" width="235"><br>
      <sub><b>Welcome &amp; Quick Prompts</b><br>One-tap chips for city, top-rated, CCS, verified &amp; nearby</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/14-eva-results.png" alt="EVA AI Assistant Live Station Results" width="235"><br>
      <sub><b>Live Database Results</b><br>Real operators, verification badges, ratings &amp; plug types</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Custom Python Rasa actions hitting live REST APIs, session reset control, online indicator, and floating widget available across every page.

---

### Station Owner Verification Lifecycle
Station owners submit new chargers and watch their verification status update **in real time** as admins review the submission.

<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/15-station-under-review.png" alt="Station Under Review Status" width="220"><br>
      <sub><b>Under Review</b><br>Live stepper tracking admin review</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/18-station-approved.png" alt="Station Approved Live Status" width="220"><br>
      <sub><b>Approved &amp; Live</b><br>Direct link to view station on map</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/17-station-rejected.png" alt="Station Rejected Revision Status" width="220"><br>
      <sub><b>Needs Revision</b><br>Common reasons &amp; Resubmit CTA</sub>
    </td>
  </tr>
</table>
</div>

---

### Authentication (Login & Register)
<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/20-login.png" alt="EV Bharat Login Screen" width="235"><br>
      <sub><b>Login</b><br>Role selector, password toggle &amp; Google sign-in</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/19-register.png" alt="EV Bharat Create Account Screen" width="235"><br>
      <sub><b>Create Account</b><br>Full name, phone, email, role &amp; Google sign-up</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** JWT-protected routes with three-tier RBAC (`user`, `station_owner`, `admin`), tabbed Login/Register experience, and procedural email-verified password resets.

---

### Admin Command Center (Desktop)
Full-width desktop moderation suite keeping station listings, verification status, and user roles synchronized in real time.

#### Admin Dashboard
<img src="./docs/images/components/admin-dashboard-laptop.png" alt="EV Bharat Admin Dashboard Laptop Mockup" width="100%">

- **Attributes:** Live sync counters (`1,298` total stations, `1,295` verified, `0` pending, `46` users), pending approvals queue, and quick links to **Manage Stations** and **Manage Users**.

#### Manage Stations
<img src="./docs/images/components/manage-stations-laptop.png" alt="EV Bharat Manage Stations Laptop Mockup" width="100%">

- **Attributes:** Search by name, city, or operator, status filter tabs (`All`, `Pending`, `Approved`, `Rejected`), and one-click **Approve / Reject** moderation actions.

#### Manage Users
<img src="./docs/images/components/manage-users-laptop.png" alt="EV Bharat Manage Users Laptop Mockup" width="100%">

- **Attributes:** Search by name or email, filter by role (`All Roles`) or account state (`Active`), inline role dropdown switcher, **Suspend** toggle, and delete controls.

---

## Architecture & Tech Stack

<p align="center">
  <img src="./docs/assets/architecture-dark.svg#gh-dark-mode-only" alt="EV Bharat System Architecture" width="100%"><img src="./docs/assets/architecture-light.svg#gh-light-mode-only" alt="EV Bharat System Architecture" width="100%">
</p>

### Frontend

<p align="left">
  <img src="./docs/assets/tech/react-dark.svg#gh-dark-mode-only" alt="React" width="68" height="78"><img src="./docs/assets/tech/react-light.svg#gh-light-mode-only" alt="React" width="68" height="78">
  <img src="./docs/assets/tech/vite-dark.svg#gh-dark-mode-only" alt="Vite" width="68" height="78"><img src="./docs/assets/tech/vite-light.svg#gh-light-mode-only" alt="Vite" width="68" height="78">
  <img src="./docs/assets/tech/reactrouter-dark.svg#gh-dark-mode-only" alt="React Router" width="68" height="78"><img src="./docs/assets/tech/reactrouter-light.svg#gh-light-mode-only" alt="React Router" width="68" height="78">
  <img src="./docs/assets/tech/tailwindcss-dark.svg#gh-dark-mode-only" alt="Tailwind CSS" width="68" height="78"><img src="./docs/assets/tech/tailwindcss-light.svg#gh-light-mode-only" alt="Tailwind CSS" width="68" height="78">
  <img src="./docs/assets/tech/postcss-dark.svg#gh-dark-mode-only" alt="PostCSS" width="68" height="78"><img src="./docs/assets/tech/postcss-light.svg#gh-light-mode-only" alt="PostCSS" width="68" height="78">
  <img src="./docs/assets/tech/mapbox-dark.svg#gh-dark-mode-only" alt="Mapbox" width="68" height="78"><img src="./docs/assets/tech/mapbox-light.svg#gh-light-mode-only" alt="Mapbox" width="68" height="78">
  <img src="./docs/assets/tech/fontawesome-dark.svg#gh-dark-mode-only" alt="Font Awesome" width="68" height="78"><img src="./docs/assets/tech/fontawesome-light.svg#gh-light-mode-only" alt="Font Awesome" width="68" height="78">
</p>

### Backend & Database

<p align="left">
  <img src="./docs/assets/tech/nodejs-dark.svg#gh-dark-mode-only" alt="Node.js" width="68" height="78"><img src="./docs/assets/tech/nodejs-light.svg#gh-light-mode-only" alt="Node.js" width="68" height="78">
  <img src="./docs/assets/tech/express-dark.svg#gh-dark-mode-only" alt="Express" width="68" height="78"><img src="./docs/assets/tech/express-light.svg#gh-light-mode-only" alt="Express" width="68" height="78">
  <img src="./docs/assets/tech/mongodb-dark.svg#gh-dark-mode-only" alt="MongoDB" width="68" height="78"><img src="./docs/assets/tech/mongodb-light.svg#gh-light-mode-only" alt="MongoDB" width="68" height="78">
  <img src="./docs/assets/tech/mongoose-dark.svg#gh-dark-mode-only" alt="Mongoose" width="68" height="78"><img src="./docs/assets/tech/mongoose-light.svg#gh-light-mode-only" alt="Mongoose" width="68" height="78">
  <img src="./docs/assets/tech/jwt-dark.svg#gh-dark-mode-only" alt="JWT" width="68" height="78"><img src="./docs/assets/tech/jwt-light.svg#gh-light-mode-only" alt="JWT" width="68" height="78">
  <img src="./docs/assets/tech/passport-dark.svg#gh-dark-mode-only" alt="Passport" width="68" height="78"><img src="./docs/assets/tech/passport-light.svg#gh-light-mode-only" alt="Passport" width="68" height="78">
</p>

### AI Chatbot

<p align="left">
  <img src="./docs/assets/tech/rasa-dark.svg#gh-dark-mode-only" alt="Rasa" width="68" height="78"><img src="./docs/assets/tech/rasa-light.svg#gh-light-mode-only" alt="Rasa" width="68" height="78">
  <img src="./docs/assets/tech/python-dark.svg#gh-dark-mode-only" alt="Python" width="68" height="78"><img src="./docs/assets/tech/python-light.svg#gh-light-mode-only" alt="Python" width="68" height="78">
  <img src="./docs/assets/tech/huggingface-dark.svg#gh-dark-mode-only" alt="HuggingFace" width="68" height="78"><img src="./docs/assets/tech/huggingface-light.svg#gh-light-mode-only" alt="HuggingFace" width="68" height="78">
</p>

### Cloud Deployment

<p align="left">
  <img src="./docs/assets/tech/vercel-dark.svg#gh-dark-mode-only" alt="Vercel" width="68" height="78"><img src="./docs/assets/tech/vercel-light.svg#gh-light-mode-only" alt="Vercel" width="68" height="78">
  <img src="./docs/assets/tech/render-dark.svg#gh-dark-mode-only" alt="Render" width="68" height="78"><img src="./docs/assets/tech/render-light.svg#gh-light-mode-only" alt="Render" width="68" height="78">
  <img src="./docs/assets/tech/docker-dark.svg#gh-dark-mode-only" alt="Docker" width="68" height="78"><img src="./docs/assets/tech/docker-light.svg#gh-light-mode-only" alt="Docker" width="68" height="78">
</p>

---

## Disclaimer

This project is built strictly for educational and demonstration purposes as part of **Colloquium 2K26** at **St. Francis Institute of Technology, Borivali, Mumbai**. Payment screens simulate checkout flows and are not intended for commercial deployment.

<div align="center">
  <br>
  <img src="./docs/assets/footer-dark.svg#gh-dark-mode-only" alt="EV Bharat — Geospatial engineering, AI integration, and responsive UI for India's EV future." width="640"><img src="./docs/assets/footer-light.svg#gh-light-mode-only" alt="EV Bharat — Geospatial engineering, AI integration, and responsive UI for India's EV future." width="640">
</div>
