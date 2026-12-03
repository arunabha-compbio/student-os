# 🎓 StudentOS (India Edition)

> An all-in-one, privacy-first web cockpit built for Indian college students — track attendance & internal marks, scan ERP screenshots, manage daily expenses, plan exams, and build a 1-link student portfolio. **100% Free Forever.**

---

## ✨ Features

### 📊 Attendance & Internal Marks Engine
- **Bunk Safety Calculator**: Instantly see how many lectures you can safely miss above your minimum cutoff, or how many consecutive classes you need to attend to recover.
- **Internal Assessment (IA) Marks Predictor**: Supports Indian college attendance-to-marks grading schemes:
  - **5-Mark Scheme** (e.g., `90%+ → 5`, `85%+ → 4`, `80%+ → 3`, `75%+ → 2`)
  - **3-Mark Lab/Paper Scheme** (`90%+ → 3`, `80%+ → 2`, `75%+ → 1`)
  - **Strict Cutoff Mode** (pure detention safety)
  - **Custom College Rule Builder**: Define your own college's minimum cutoff percentage and exact mark brackets.
- **Next-Mark Milestone Alerts**: Know exactly how many classes stand between your current score and the next internal mark.

### 📷 ERP Screenshot & Exam Routine Scanner
- **100% Client-Side OCR**: Powered by [Tesseract.js](https://tesseract.projectnaptha.com/) directly in your browser — screenshots never leave your device.
- **Attendance Table Sync**: Upload, drag-and-drop, or paste (`Ctrl+V`) a screenshot from college portals (TCS iON, CollPoll, Moodle, etc.) or paste copied table text to import subjects and counts.
- **Exam Routine Scanner**: Extract exam dates from noticeboard photos and automatically detect tight gaps between consecutive exams.
- **Editable Review**: Verify and adjust any detected subject, count, or mark weightage before saving.

### 💸 Micro-Budget & Roommate Split Pad (₹ INR)
- Set your monthly pocket money or allowance and get a live **daily safe spend cap**.
- Log daily expenses (canteen, chai, commute, printouts, flat costs) and track remaining balance.
- **Roommate / Friend Split Ledger**: Keep track of who owes whom for Wi-Fi, mess bills, or shared orders and settle with one click.

### 🚀 Career Pipeline & 1-Link Student Portfolio
- **Placement & Internship Kanban**: Track opportunities across `Wishlist`, `Applied`, `Interviewing`, and `Offer` stages.
- **Exam Countdown & Gap Analyzer**: View days remaining for upcoming exams with automatic warnings for back-to-back papers.
- **Editable Student Portfolio**: Customize your bio, college, branch, skills, and featured projects, export as PDF, or download a standalone HTML page ready to host anywhere for free.

---

## 🔒 Privacy & Local-First Design

- **Zero Mandatory Sign-Up**: Start using every tool immediately with no account required.
- **Your Data Stays on Your Device**: All subjects, expenses, exams, and portfolio details are stored locally in your browser's `localStorage`, with one-click **JSON Export / Import** backups.
- **Installable PWA**: Works on desktop and mobile browsers and can be added to your phone's home screen for offline access.

---

## 🛠️ Built With

- **HTML5 & Vanilla JavaScript** (zero build step required)
- **Tailwind CSS** (UI styling)
- **Tesseract.js v5** (in-browser optical character recognition)
- **Web App Manifest & Service Worker** (PWA installability & offline support)

---

## 🚀 Running Locally or Self-Hosting

Since StudentOS runs entirely on the client side with no backend required:

1. Clone or download the repository.
2. Open `index.html` in any modern browser, or serve the folder using any static host (GitHub Pages, Cloudflare Pages, Netlify, or Vercel).

---

## 📄 License

Open for personal and educational use.



