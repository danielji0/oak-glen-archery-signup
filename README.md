# Oak Glen Archery — Camper Sign-Up

A mobile-friendly sign-up website themed to match [oakglen.org](https://www.oakglen.org/).
Campers scan a QR code, land on the page, fill out **4 fields**, and their
answer is recorded in a Google Sheet (first/last name split into separate
columns). Each device locks after one signup and can only **edit** or **cancel**.

```
Archery Signup/
├── index.html        ← the camper sign-up page
├── admin.html        ← staff roster, sortable by every column
├── styles.css        ← Oak Glen theme (forest green / gold / cream)
├── app.js            ← form logic, device-lock, edit/cancel
├── config.js         ← ⚙️  paste your backend URL + edit dropdown options here
├── backend/Code.gs   ← Google Apps Script (the "database")
├── generate_qr.py    ← makes the themed QR code
└── qr/oak-glen-archery-qr.png
```

---

## The 4 fields
1. **Activity** — dropdown (just "Archery" for now; add more in `config.js`)
2. **Full name** — text box (auto-split into First / Last on save)
3. **Grade** — dropdown 6–12
4. **Locality** — dropdown: Irvine, San Juan Capistrano, Huntington Beach, San Diego

---

## Why Google Sheets (the recommended "form")
- **Free**, nothing to host or maintain.
- Staff get a **real spreadsheet** they already know how to use. Sorting
  *First Name A–Z*, *Grade numeric*, *Locality A–Z* is built in — click the
  column ▸ **Data ▸ Sort range**, or use the bundled `admin.html` page.
- Splits the name into **First Name / Last Name** columns automatically.
- Supports the **edit / cancel** feature with a private per-device token.

(Alternatives considered: Airtable — nicer UI, extra account; Supabase —
more "app-like" but overkill and needs database setup. Sheets is the simplest
fit for camp staff.)

---

## Setup — Part 1: the backend (Google Sheet) · ~5 min
1. Go to <https://sheets.new> to create a new Google Sheet. Name it
   *"Oak Glen Archery"*.
2. **Extensions ▸ Apps Script**. Delete the placeholder `myFunction` code.
3. Open `backend/Code.gs` from this project, copy **all** of it, paste into the
   editor, and **save** (💾).
4. In the function dropdown choose **`setup`** and click **Run**. Approve the
   Google permission prompt (it's your own sheet). This creates the header row.
5. Click **Deploy ▸ New deployment**.
   - Gear ▸ **Web app**
   - **Execute as:** Me
   - **Who has access:** **Anyone**
   - **Deploy**, then **copy the Web app URL** (ends in `/exec`).
6. Paste that URL into **`config.js`** → `ENDPOINT`.

> Changed `Code.gs` later? Re-deploy with **Deploy ▸ Manage deployments ▸
> ✏️ Edit ▸ Version: New version**, so the URL stays the same.

## Setup — Part 2: deploy the website (free domain) · ~3 min
Easiest option — **Netlify Drop** (no account-fuss, instant URL):
1. Go to <https://app.netlify.com/drop>.
2. Drag the **whole `Archery Signup` folder** onto the page.
3. You get a live URL. **Important:** open **Site configuration ▸ Change site
   name** and set it to exactly **`oakglenarchery`** so the live site becomes
   `https://oakglenarchery.netlify.app` — the URL the QR code points at.

Other free hosts that work identically (it's just static files):
**Vercel**, **GitHub Pages**, **Cloudflare Pages**.

## Setup — Part 3: the QR code · ~1 min
Regenerate the QR so it points at your real URL:
```bash
python3 generate_qr.py https://oakglenarchery.netlify.app
```
Output: `qr/oak-glen-archery-qr.png` (forest-green, print-ready).
Print it large and post it at the range.

---

## How the device-lock works
- On first submit, the device creates a private **ID + edit-token**, saved in
  the browser's `localStorage`, and the page switches to a locked confirmation
  showing only **Edit my response** / **Cancel my signup**.
- **Edit** re-opens the form pre-filled and updates the same row.
- **Cancel** deletes the row. Only the device holding the matching token can
  change or delete its entry.
- Re-opening the page on that device always shows the locked view — never a
  second blank form.

> Note: the lock is per-device/per-browser (no logins). Clearing the browser's
> site data, or switching to a different phone, would let someone sign up
> again — the right trade-off for a camp where you don't want to make kids log in.

## Staff roster (sorting)
Open **`admin.html`** (e.g. `https://your-site.netlify.app/admin.html`).
Click any column header to sort — toggles ascending/descending — and there's a
search box. Grade sorts numerically; names and locality sort alphabetically.
You can also just open the Google Sheet directly to sort, filter, or export.

## Customizing
- **Dropdown options / add activities:** edit the arrays in `config.js`.
- **Theme colors:** the `:root` variables at the top of `styles.css`.
- **Title / tagline:** the `<header>` in `index.html`.
