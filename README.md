# 🎓 StudentOS (India Edition)

> The modern, all-in-one cockpit for Indian college students — 100% Free Forever, Local-First, & PWA-Ready.

---

## 📁 Clean Project Structure (GitHub Pages Ready)

```text
student-os/
├── index.html          # UI layout, views, and modals (edit layout/UI here)
├── app.js              # All app logic: attendance engine, OCR, budget, portfolio
├── manifest.json       # PWA config ("Add to Home Screen" on Android / iOS)
├── sw.js               # Offline cache & automatic update handler
├── icon.svg            # App icon
├── .nojekyll           # Ensures GitHub Pages serves files directly without Jekyll
└── _nextjs_template/   # Optional Next.js starter (for future backend/cloud sync)
```

---

## 🌐 How to Publish Publicly on GitHub Pages (₹0, Takes 2 Minutes)

You **do not** need Git, Node.js, or a credit card.

1. **Create a free repository on GitHub**:
   - Sign in to [github.com](https://github.com) and click **New repository** (`+` icon at top right).
   - Name it **`student-os`** (keep it **Public** so GitHub Pages is free) and click **Create repository**.

2. **Upload your files**:
   - On the new repository page, click **"uploading an existing file"**.
   - Open `C:\Users\Arunabha\.gemini\antigravity\scratch\student-os` and drag **these files** into GitHub:
     - `index.html`
     - `app.js`
     - `manifest.json`
     - `sw.js`
     - `icon.svg`
     - `.nojekyll`
     - `README.md`
   - *(You don't need to upload `_nextjs_template` unless you want a backup of it.)*
   - Click **Commit changes**.

3. **Turn on GitHub Pages**:
   - In your repository, go to **Settings → Pages** (in the left sidebar).
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Under **Branch**, select **`main`** and **`/ (root)`**, then click **Save**.
   - Wait ~30–60 seconds and refresh the Settings → Pages screen. You will see your live public link:
     `https://<your-github-username>.github.io/student-os/`

4. **Install on Mobile (PWA)**:
   - Open that `github.io` link on Android Chrome or iPhone Safari and tap **Add to Home Screen** — it installs like an app!
   - Each student who opens the link gets their **own private data** stored in their own browser/device.

---

## 🛠️ How to Edit or Add New Features Anytime

You have two easy ways to update your live site whenever you want:

### Option A: Edit via Antigravity (Recommended for big features)
1. Open `C:\Users\Arunabha\.gemini\antigravity\scratch\student-os` as your workspace and ask Antigravity to add a feature or edit `index.html` / `app.js`.
2. Test locally by opening `index.html` in your browser.
3. On GitHub.com, open your `student-os` repo → **Add file → Upload files**, drop the updated `index.html` and/or `app.js`, and click **Commit changes**.
4. GitHub Pages automatically rebuilds and updates your live link in ~30 seconds! *(Note: `sw.js` uses network-first caching, so users get your updates automatically on refresh.)*

### Option B: Quick Edit Directly on GitHub.com
1. Open `index.html` or `app.js` in your GitHub repo and click the **pencil (Edit)** icon.
2. Make your change and click **Commit changes** — your live website updates automatically.

*(Optional later: If you install [Git for Windows](https://git-scm.com/), you can update in one command with `git add . && git commit -m "update" && git push` instead of uploading files manually.)*
