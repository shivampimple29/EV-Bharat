<a id="top"></a>
<div align="center">

<img src="./Frontend/public/favicon.svg" alt="EV Bharat Logo" width="84">

# EV Bharat

**Smart EV Charging Station Locator, Route Planner & AI Assistant for India**

<p>
  <a href="https://ev-bharat-mu.vercel.app"><img src="https://img.shields.io/badge/Live_Website-EV_Bharat-14B8A6?style=flat-square&logo=vercel&logoColor=white" alt="Live Website"></a>
  <a href="https://huggingface.co/spaces/shivampimple29/EVAssistant"><img src="https://img.shields.io/badge/AI_Chatbot-EVA_on_HF-0F7A8A?style=flat-square&logo=huggingface&logoColor=white" alt="EVA AI Chatbot"></a>
  <img src="https://img.shields.io/badge/Colloquium_2K26-Winners-0F2557?style=flat-square&logo=trophy&logoColor=FACC15" alt="Colloquium 2K26 Winners">
  <img src="https://img.shields.io/badge/PWA-Installable-0E4E73?style=flat-square&logo=pwa&logoColor=white" alt="Installable PWA">
  <img src="https://img.shields.io/badge/Status-Active-22C55E?style=flat-square" alt="Status Active">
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

<p align="right"><a href="#top">↑ Back to top</a></p>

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

<p align="right"><a href="#top">↑ Back to top</a></p>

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

<p align="right"><a href="#top">↑ Back to top</a></p>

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

<p align="right"><a href="#top">↑ Back to top</a></p>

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

**Frontend**
<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/Vite_7-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 7">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Mapbox_GL_JS-000000?style=flat-square&logo=mapbox&logoColor=white" alt="Mapbox GL JS">
  <img src="https://img.shields.io/badge/React_Router_7-CA4245?style=flat-square&logo=reactrouter&logoColor=white" alt="React Router 7">
  <img src="https://img.shields.io/badge/Font_Awesome-528DD7?style=flat-square&logo=fontawesome&logoColor=white" alt="Font Awesome">
</p>

**Backend & Database**
<p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas">
  <img src="https://img.shields.io/badge/Mongoose_9-880000?style=flat-square&logo=mongoose&logoColor=white" alt="Mongoose 9">
  <img src="https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT">
</p>

**AI Chatbot & Cloud Deployment**
<p>
  <img src="https://img.shields.io/badge/Rasa_NLU-5A17EE?style=flat-square&logo=rasa&logoColor=white" alt="Rasa NLU">
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
  <img src="https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=0F172A" alt="Render">
  <img src="https://img.shields.io/badge/HuggingFace_Spaces-FFD21E?style=flat-square&logo=huggingface&logoColor=0F172A" alt="HuggingFace Spaces">
</p>

<p align="right"><a href="#top">↑ Back to top</a></p>

---

## ⚙️ Local Setup

### Prerequisites
- **Node.js** (v18+) & **npm**
- **MongoDB Atlas** database (with `2dsphere` index on station coordinates)
- **Mapbox** access token
- **Python & Rasa** *(optional, only to run EVA locally)*

### 1. Clone the Repository
```bash
git clone https://github.com/shivampimple29/Project-X.git
cd Project-X
```

### 2. Backend
```bash
cd Backend
npm install
# Configure your local environment variables (MongoDB URI, JWT secret, port)
npm run dev
```

### 3. Frontend
```bash
cd Frontend
npm install
# Configure your local environment variables (API base URL, Mapbox token)
npm run dev
```

### 4. EVA Chatbot *(Optional)*
```bash
cd Chatbot
pip install -r requirements.txt
rasa run actions &
rasa run --enable-api --cors "*"
```

<details>
<summary><b>Repository Structure</b> (click to expand)</summary>

```text
EV-Bharat/
├── Backend/              # Express 5 API, Mongoose models, controllers, routes & auth
├── Chatbot/              # Rasa NLU model, domain, stories, custom actions & Dockerfile
├── Frontend/             # React 19 + Vite 7 + Tailwind 4 PWA & Mapbox GL JS UI
├── docs/
│   └── images/
│       ├── achievement/  # Colloquium 2K26 team photo
│       ├── components/   # Feature & flow captures
│       ├── desktop/      # Wide desktop views
│       └── mobile/       # Phone-width views
└── README.md
```

</details>

<p align="right"><a href="#top">↑ Back to top</a></p>

---

## 🚀 Roadmap

- [x] Full-stack MERN deployment across Vercel, Render & HuggingFace Spaces
- [x] Interactive Mapbox navigation, Virtual EV Garage & digital EV Bharat Pass
- [x] Installable PWA with web manifest & service worker
- [ ] Dedicated React Native mobile app
- [ ] AI-powered battery range prediction & smart charging stop recommendations
- [ ] Automated SMS / push notifications for slot reminders & station availability
- [ ] Integration with national EV charging databases & wider rural coverage
- [ ] Real-time WebSocket updates for live charger port status

---

## 📜 Disclaimer

This project is built strictly for educational and demonstration purposes as part of **Colloquium 2K26** at **St. Francis Institute of Technology, Borivali, Mumbai**. Payment screens simulate checkout flows and are not intended for commercial deployment.

<div align="center">
  <br>
  <sub>⚡ <b>EV Bharat</b> — Geospatial engineering, AI integration, and responsive UI built for India's EV future.</sub>
</div>
