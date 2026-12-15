# SkillSwap — Peer Skill Exchange & Time-Credit Platform

SkillSwap is a responsive React + Vite + Tailwind CSS web application for peer-to-peer skill mentoring powered by time-credits and persisted completely in `localStorage`.

> **College Roll Number:** `2201456` (configurable in [`src/config/studentConfig.js`](src/config/studentConfig.js))

---

## Core Modules

1. **Skill Marketplace**
   - Browse **14 pre-seeded peer skill offers** across Programming, Design, Data & AI, Career & Prep, Music & Arts, and Languages & Writing.
   - Search by title, description, tags, or mentor name; filter by category and difficulty level; sort by rating or credit cost.
   - Switch between **4 demo members** (Aarav Sharma, Priya Nair, Kabir Mehta, Ananya Verma) from the header to test learner and mentor flows.

2. **Session Booking**
   - Pick an offer and inspect open vs booked time slots.
   - Live validation checklist enforcing all platform guards before booking:
     - **No self-booking** (mentors cannot book their own offers)
     - **No more than 3 active bookings per learner**
     - **No overlapping bookings** across a learner's active schedule
     - **No double booking of slots** (slots lock on booking; mentors cannot be double-booked)
     - **No negative wallet balance** (credits must cover the offer cost)

3. **My Sessions**
   - View active, completed, and cancelled learner bookings with live countdowns.
   - **2-Hour Cancellation Rule & Rounding Down**:
     - Cancel **≥ 2 hours** before start: **100% credit refund**.
     - Cancel **< 2 hours** before start: **50% credit refund rounded down** (`Math.floor(creditCost * 0.5)`).
     - Cancellation is blocked once a session has started.
   - **Session Completion**: Locked until the session's scheduled start time (`now >= startTime`). Completing a session releases escrowed credits to the mentor.
   - **One-Time Ratings**: Learners can rate completed sessions (1–5 stars + optional review) exactly once; duplicate ratings are blocked.

4. **Credit Wallet**
   - Real-time spendable balance, active learner escrow, mentor earnings, and spent/refunded totals.
   - Filterable **Transaction History** ledger (`SIGNUP_BONUS`, `BOOKING_DEBIT`, `CANCELLATION_REFUND`, `MENTOR_EARNING`) with signed credit deltas and running balance.

5. **Mentor Desk**
   - View released mentor earnings vs pending escrow (**no mentor earnings before session completion**).
   - Inspect incoming learner bookings and mark started sessions as completed.
   - Publish new skill offers, pause/activate offers, and add new time slots.

---

## Tech Stack

- **Frontend:** React 19, JavaScript (ES Modules)
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (`skillswap_app_state_v1`)
- **Deployment:** Vercel (`vercel.json` SPA rewrite configuration included)

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview production build
npm run preview
```

### Customizing Roll Number

Update `rollNumber` in `src/config/studentConfig.js`:

```js
export const STUDENT_CONFIG = {
  rollNumber: '2201456',
  courseTitle: 'Peer Skill Exchange & Time-Credit Platform',
  semesterLabel: 'College Practical Examination',
};
```

---

## Deploying to Vercel

1. Push this repository to a public GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial SkillSwap application"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel auto-detects **Vite**:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. `vercel.json` is already configured with SPA fallback rewrites.
