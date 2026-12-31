<div align="center">

<img src="./Frontend/public/favicon.svg" alt="EV Bharat Logo" width="84">

# EV Bharat

**Smart EV Charging Station Locator, Route Planner & AI Assistant for India**

<p align="center">
  <a href="https://ev-bharat-mu.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/badges/live-site-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="./docs/assets/badges/live-site-light.svg">
      <img src="./docs/assets/badges/live-site-dark.svg" alt="Live Site" width="68" height="78">
    </picture>
  </a>
  <a href="https://huggingface.co/spaces/shivampimple29/EVAssistant">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/badges/eva-bot-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="./docs/assets/badges/eva-bot-light.svg">
      <img src="./docs/assets/badges/eva-bot-dark.svg" alt="EVA Bot" width="68" height="78">
    </picture>
  </a>
  <a href="#-achievement--academic-context">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/badges/winners-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="./docs/assets/badges/winners-light.svg">
      <img src="./docs/assets/badges/winners-dark.svg" alt="Colloquium 2K26 Winners" width="68" height="78">
    </picture>
  </a>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/badges/pwa-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/badges/pwa-light.svg">
    <img src="./docs/assets/badges/pwa-dark.svg" alt="Installable PWA" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/badges/active-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/badges/active-light.svg">
    <img src="./docs/assets/badges/active-dark.svg" alt="Active" width="68" height="78">
  </picture>
</p>

<img src="./docs/images/desktop/hero.png" alt="EV Bharat Desktop Hero Landing Page" width="100%">

<sub><b>Landing Page</b> — Full-screen dark hero with city quick-filters, live search bar, and floating EVA assistant trigger.</sub>

</div>

---

## 🏆 Achievement & Academic Context

<div align="center">
<table>
  <tr>
    <td width="40%" align="center" valign="middle">
      <img src="./docs/images/achievement/colloquium-2k26-winners.jpeg" alt="EV Bharat Team winning Colloquium 2K26 at St. Francis Institute of Technology" width="270"><br>
      <sub><b>Team EV Bharat</b> receiving the prize at Colloquium 2K26</sub>
    </td>
    <td width="60%" valign="top">

**🥇 Colloquium 2K26 Winners**

EV Bharat was built and presented at **Colloquium 2K26**, **St. Francis Institute of Technology (SFIT), Borivali, Mumbai**, winning top honors for combining full-stack engineering, geospatial databases, AI/NLU integration, and live multi-cloud deployment.

| Detail | Information |
|---|---|
| **Event** | Colloquium 2K26 |
| **Result** | Winners |
| **Institution** | St. Francis Institute of Technology, Borivali, Mumbai |
| **Mentor** | Prof. Dhanashri Lamane |

**Team Members**

| Name | Roll No |
|---|---|
| Aryan Patil | 26 |
| Shivam Pimple | 28 |
| Tanish Sawant | 35 |
| Sayed Shahroz | 46 |

</td>
  </tr>
</table>
</div>

---

## 🧭 Overview

India's EV adoption is accelerating rapidly, yet charging infrastructure remains fragmented across operators with limited support for route-aware planning, live slot booking, and intelligent discovery.

**EV Bharat** brings discovery, trip math, turn-by-turn navigation, slot booking, digital passes, operator onboarding, admin moderation, and an AI chatbot together into one responsive, installable **Progressive Web App (PWA)**.

**Core Capabilities**
- **Geospatial Station Discovery** — GPS-based `$near` lookup, smart filters (charger type, power, availability, verification, rating, city), and route-corridor queries via `$geoWithin` + `$centerSphere`.
- **Personalized Virtual EV Garage** — Indian EV presets (cars, scooters, bikes) or a custom EV silhouette & gradient paint that reflects as your live Mapbox tracking avatar.
- **Route Planning & Live Navigation** — Interactive Mapbox GL JS maps with battery-arrival estimates and turn-by-turn direction banners.
- **Slot Booking, Checkout & Digital EV Pass** — Reserve hourly slots, complete UPI QR or animated card checkout, and receive a scannable **EV Bharat Pass**.
- **EVA AI Assistant** — Domain-trained **Rasa NLU** chatbot connected to live backend APIs for conversational station discovery.
- **Three-Tier Role System** — Dedicated workflows for **Users**, **Station Owners** (real-time verification tracking), and **Admins** (live moderation dashboard).

---

## 🖥️ Desktop View

### Station Discovery & Filtering
<img src="./docs/images/desktop/station-list.png" alt="EV Bharat Desktop Station List" width="100%">

- **Multi-Filter Search:** Filter by availability, verification badge, charger type, power output, minimum rating, or one-tap **Near You** GPS lookup.
- **Structured Cards:** Operator name, location, connector specs (CCS2, CHAdeMO, Type 2), kW rating, and available port counts.

### Interactive Map & Station Detail
<img src="./docs/images/desktop/map-detail.png" alt="EV Bharat Desktop Map and Station Detail Panel" width="100%">

- **Split Workspace:** Collapsible station detail drawer beside a full-bleed Mapbox GL JS canvas with custom EV markers and your live vehicle avatar.
- **Quick Actions:** Instant **Directions**, **Book Slot**, connector/port counts, ratings, **Ports** availability tab, **Reviews** tab, and map style switcher (`Streets`).

---

## 📱 Mobile View

Designed mobile-first with responsive touch targets, a slide-out navigation drawer, compact pill filters, and a native-feeling bottom sheet on map views.

<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/hero.jpeg" alt="EV Bharat Mobile Landing Page" width="211"><br>
      <sub><b>Landing Hero</b><br>Stacked search, city pills, menu &amp; EVA trigger</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/station-list.jpeg" alt="EV Bharat Mobile Station List" width="210"><br>
      <sub><b>Station Discovery</b><br>Compact Filters + Near You toggles</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/mobile/map-detail.jpeg" alt="EV Bharat Mobile Map and Bottom Sheet" width="212"><br>
      <sub><b>Map &amp; Bottom Sheet</b><br>Directions, Plan Route &amp; Book Slot pills</sub>
    </td>
  </tr>
</table>
</div>

---

## ✨ Feature Journey

### 🧭 Route Preview & Live Turn-by-Turn Navigation
<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/navigation-route-preview.jpeg" alt="Route Preview with Battery Arrival Estimate" width="221"><br>
      <sub><b>Route Preview</b><br>Distance, ETA, GPS origin &amp; arrival battery (~79%)</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/navigation-turn-by-turn.jpeg" alt="Live Turn-by-Turn Navigation Banner" width="222"><br>
      <sub><b>Live Turn Banner</b><br>Next maneuver distance &amp; follow-up turn preview</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Vehicle-aware arrival SoC calculation, inline **Garage** switcher, floating recenter & map-style controls, and clean **Exit** bar during active navigation.

---

### 🚗 Virtual EV Garage
An interactive showroom replacing plain dropdowns with **Cars, Scooters, Bikes, and Custom EVs**. Your chosen specs drive route battery math and customize your live Mapbox tracking avatar.

<div align="center">
<table>
  <tr>
    <td align="center" width="42%" valign="top">
      <img src="./docs/images/components/ev-garage-car.jpeg" alt="Virtual EV Garage - Car Selection" width="229"><br>
      <sub><b>Vehicle Showroom</b><br>Tata Nexon EV 45 · 45 kWh · ~325 km · CCS2</sub>
    </td>
    <td align="center" width="58%" valign="top">
      <img src="./docs/images/components/ev-garage-color-picker.jpeg" alt="Virtual EV Garage - Gradient Color Ring Picker" width="313"><br>
      <sub><b>Color Ring Picker</b><br>Solid or dual-stop gradient paint with brightness slider</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Live starting battery slider, Arrow/Vehicle marker toggle, preset kWh/range/connector specs, and instant real-time paint sync to the map.

<details>
<summary><b>Explore 3 more garage categories</b> — Scooter, Bike &amp; Custom EV Builder</summary>

<br>

<div align="center">
<table>
  <tr>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/ev-garage-scooter.jpeg" alt="Virtual EV Garage - Scooter Selection" width="219"><br>
      <sub><b>Scooters</b><br>Ather 450X · 3.7 kWh · ~105 km · LECCS</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/ev-garage-bike.jpeg" alt="Virtual EV Garage - Bike Selection" width="219"><br>
      <sub><b>Bikes</b><br>Ultraviolette F77 · 10.3 kWh · ~230 km</sub>
    </td>
    <td align="center" width="33%" valign="top">
      <img src="./docs/images/components/ev-garage-custom.jpeg" alt="Virtual EV Garage - Custom EV Builder" width="219"><br>
      <sub><b>Custom EV Builder</b><br>SUV, Coupe, or Hatch silhouettes</sub>
    </td>
  </tr>
</table>
</div>

</details>

---

### 💳 Slot Booking, Checkout & Digital EV Pass
End-to-end reservation flow—from choosing an hourly window and paying via UPI or card to receiving a scannable **EV Bharat Pass**.

**1. Pick a Slot &amp; Pay via UPI**
<div align="center">
<table>
  <tr>
    <td align="center" width="45%" valign="top">
      <img src="./docs/images/components/booking-date-slots.jpeg" alt="Slot Booking Date and Time Grid" width="226"><br>
      <sub><b>Date &amp; Time Grid</b><br>Live slot availability across 24 hourly windows</sub>
    </td>
    <td align="center" width="55%" valign="top">
      <img src="./docs/images/components/payment-upi-qr.jpeg" alt="UPI QR Checkout" width="274"><br>
      <sub><b>UPI QR Checkout</b><br>Scannable QR, copyable UPI ID &amp; confirm action</sub>
    </td>
  </tr>
</table>
</div>

**2. Interactive Card Checkout (Front &amp; Back CVV Flip)**
<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/payment-card-front.jpeg" alt="Credit/Debit Card Checkout Front View" width="254"><br>
      <sub><b>Card Front</b><br>Live cardholder &amp; expiry preview (Visa · Mastercard · RuPay)</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/payment-card-cvv.jpeg" alt="Credit/Debit Card Checkout Back CVV Flip" width="253"><br>
      <sub><b>Card Back (CVV Focus)</b><br>Smooth card flip highlighting the CVV strip</sub>
    </td>
  </tr>
</table>
</div>

**3. EV Bharat Pass — Before &amp; After Payment**
<div align="center">
<table>
  <tr>
    <td align="center" width="62%" valign="top">
      <img src="./docs/images/components/ev-pass-pending.jpeg" alt="Pending EV Bharat Pass" width="359"><br>
      <sub><b>Pending Pass</b><br>Generated ticket ID awaiting checkout with Pay Now CTA</sub>
    </td>
    <td align="center" width="38%" valign="top">
      <img src="./docs/images/components/ev-pass-confirmed.jpeg" alt="Confirmed EV Bharat Pass with Barcode" width="218"><br>
      <sub><b>Confirmed Pass</b><br>Paid status, Entry QR tab, barcode &amp; Directions</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Live `PENDING` → `CONFIRMED` pass transition, copyable Ticket ID, dual **Pass Details / Entry QR** tabs, barcode strip, and one-tap **Directions** or **+ Book Another**.

<details>
<summary><b>See additional checkout screens</b> — Duration Estimate &amp; Payment Methods</summary>

<br>

<div align="center">
<table>
  <tr>
    <td align="center" width="49%" valign="top">
      <img src="./docs/images/components/booking-duration-summary.jpeg" alt="Slot Booking Duration and Estimate" width="211"><br>
      <sub><b>Duration &amp; Estimate</b><br>Charger selection, 1–4h duration &amp; dynamic fare</sub>
    </td>
    <td align="center" width="51%" valign="top">
      <img src="./docs/images/components/payment-methods.jpeg" alt="Payment Method Selection" width="223"><br>
      <sub><b>Payment Methods</b><br>GPay, PhonePe, Paytm, BHIM, Amazon Pay &amp; Cards</sub>
    </td>
  </tr>
</table>
</div>

</details>

---

### 🤖 EVA — AI Charging Assistant
A domain-trained **Rasa NLU** chatbot deployed on **HuggingFace Spaces** that queries the live EV Bharat backend to answer natural-language station questions.

<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/eva-chatbot-welcome.jpeg" alt="EVA AI Assistant Welcome Screen" width="260"><br>
      <sub><b>Welcome &amp; Quick Prompts</b><br>One-tap chips: Mumbai, Top Rated, CCS, Verified, Near Me</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/eva-chatbot-results.jpeg" alt="EVA AI Assistant Live Station Results" width="258"><br>
      <sub><b>Live Database Results</b><br>Operator names, verification badges, ratings &amp; plug types</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** Custom Python Rasa actions hitting live REST APIs, session reset control, online status indicator, and floating widget available across every page.

---

### 🏢 Station Owner Verification Lifecycle
Station owners submit new chargers and watch their verification status update **in real time** as admins review the request.

<div align="center">
<table>
  <tr>
    <td align="center" width="35%" valign="top">
      <img src="./docs/images/components/station-status-pending.jpeg" alt="Station Under Review Status" width="243"><br>
      <sub><b>Under Review</b><br>Live stepper tracking admin review</sub>
    </td>
    <td align="center" width="35%" valign="top">
      <img src="./docs/images/components/station-status-approved.jpeg" alt="Station Approved Live Status" width="244"><br>
      <sub><b>Approved &amp; Live</b><br>Direct link to view station on map</sub>
    </td>
    <td align="center" width="30%" valign="top">
      <img src="./docs/images/components/station-status-rejected.jpeg" alt="Station Rejected Revision Status" width="208"><br>
      <sub><b>Needs Revision</b><br>Common reasons &amp; Resubmit CTA</sub>
    </td>
  </tr>
</table>
</div>

---

### 👮 Admin Dashboard & 🔐 Role-Based Auth
<div align="center">
<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/admin-dashboard.jpeg" alt="EV Bharat Admin Dashboard" width="220"><br>
      <sub><b>Admin Dashboard</b><br>Live sync metrics &amp; quick moderation tools</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="./docs/images/components/auth-login.jpeg" alt="EV Bharat Login and Register Page" width="222"><br>
      <sub><b>Login &amp; Register</b><br>Tabbed auth with role selector &amp; Google sign-in</sub>
    </td>
  </tr>
</table>
</div>

- **Attributes:** JWT-protected routes with three-tier RBAC (`user`, `station_owner`, `admin`), live station approval/rejection queue, user role management, and instant sync across discovery & maps.

---

## 🏗️ Architecture & Tech Stack

```mermaid
flowchart LR
    U["User / Owner / Admin\n(Browser or PWA)"] --> FE["Frontend\nReact 19 · Vite 7 · Tailwind 4\nMapbox GL JS (Vercel)"]
    FE --> BE["Backend API\nNode.js · Express 5 · JWT\n(Render)"]
    FE --> BOT["EVA AI Assistant\nRasa NLU · Custom Actions\n(HuggingFace Spaces)"]
    BOT --> BE
    BE --> DB[("MongoDB Atlas\n2dsphere Geospatial Index\n$near · $geoWithin")]
```

### Frontend

<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/react-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/react-light.svg">
    <img src="./docs/assets/tech/react-dark.svg" alt="React" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/vite-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/vite-light.svg">
    <img src="./docs/assets/tech/vite-dark.svg" alt="Vite" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/reactrouter-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/reactrouter-light.svg">
    <img src="./docs/assets/tech/reactrouter-dark.svg" alt="React Router" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/tailwindcss-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/tailwindcss-light.svg">
    <img src="./docs/assets/tech/tailwindcss-dark.svg" alt="Tailwind CSS" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/postcss-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/postcss-light.svg">
    <img src="./docs/assets/tech/postcss-dark.svg" alt="PostCSS" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/mapbox-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/mapbox-light.svg">
    <img src="./docs/assets/tech/mapbox-dark.svg" alt="Mapbox" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/fontawesome-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/fontawesome-light.svg">
    <img src="./docs/assets/tech/fontawesome-dark.svg" alt="Font Awesome" width="68" height="78">
  </picture>
</p>

### Backend & Database

<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/nodejs-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/nodejs-light.svg">
    <img src="./docs/assets/tech/nodejs-dark.svg" alt="Node.js" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/express-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/express-light.svg">
    <img src="./docs/assets/tech/express-dark.svg" alt="Express" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/mongodb-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/mongodb-light.svg">
    <img src="./docs/assets/tech/mongodb-dark.svg" alt="MongoDB" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/mongoose-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/mongoose-light.svg">
    <img src="./docs/assets/tech/mongoose-dark.svg" alt="Mongoose" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/jwt-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/jwt-light.svg">
    <img src="./docs/assets/tech/jwt-dark.svg" alt="JWT" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/passport-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/passport-light.svg">
    <img src="./docs/assets/tech/passport-dark.svg" alt="Passport" width="68" height="78">
  </picture>
</p>

### AI Chatbot

<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/rasa-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/rasa-light.svg">
    <img src="./docs/assets/tech/rasa-dark.svg" alt="Rasa" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/python-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/python-light.svg">
    <img src="./docs/assets/tech/python-dark.svg" alt="Python" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/huggingface-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/huggingface-light.svg">
    <img src="./docs/assets/tech/huggingface-dark.svg" alt="HuggingFace" width="68" height="78">
  </picture>
</p>

### Cloud Deployment

<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/vercel-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/vercel-light.svg">
    <img src="./docs/assets/tech/vercel-dark.svg" alt="Vercel" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/render-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/render-light.svg">
    <img src="./docs/assets/tech/render-dark.svg" alt="Render" width="68" height="78">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/tech/docker-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/tech/docker-light.svg">
    <img src="./docs/assets/tech/docker-dark.svg" alt="Docker" width="68" height="78">
  </picture>
</p>

---

## 📜 Disclaimer

This project is built strictly for educational and demonstration purposes as part of **Colloquium 2K26** at **St. Francis Institute of Technology, Borivali, Mumbai**. Payment screens simulate checkout flows and are not intended for commercial deployment.

<div align="center">
  <br>
  <sub>⚡ <b>EV Bharat</b> — Geospatial engineering, AI integration, and responsive UI built for India's EV future.</sub>
</div>
