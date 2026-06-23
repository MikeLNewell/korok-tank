# 🌳 Eddy & Felix's Korok Forest Aquarium Log

A magical, forest-themed website for two children to record and understand the
water-quality results from their freshwater aquarium. It runs entirely in the
browser — no server, no login, no API keys, nothing to pay for. All data is
saved locally in your browser using `localStorage`, and can be exported or
imported as **CSV** or **JSON**.

## ✨ What it does

- **Home dashboard** — a "Forest Health" summary based on the latest test, plus the
  newest reading and status for every parameter (pH, high-range pH, ammonia,
  nitrite, nitrate, temperature, and optional GH, KH, TDS), the test date, who
  tested, the last water change, and a notes preview.
- **Add a water test** — a big, friendly form with plain-English explanations of
  each measurement. (pH and high-range pH are clearly shown as two *scales* of the
  same thing, not two separate water conditions.) Saving plays a gentle
  leaf-and-spirit confirmation animation.
- **Trends** — interactive line charts for each parameter with target bands, markers
  for out-of-range values, parameter toggles, 7 / 30 / 90 / all-time filters, and a
  table of readings under each chart.
- **Journal** — a chronological diary of every test (edit or delete any entry) plus a
  "Forest milestones" tracker (tank filled, filter started, cycled, first fish, etc.).
- **Settings** — fully editable "Your tank targets", starter profiles (cycling /
  set-up, tropical community, custom), °C / °F switch, and export / import / reset
  buttons.

The site opens with realistic demo data so the dashboard and charts look complete
right away. You can replace it with your own readings, or wipe it any time.

> ⚠️ **Target ranges depend on the fish, plants and stage of your aquarium.** Always
> check your test-kit instructions and the needs of your livestock. The built-in
> targets are only a starting point.

## 📁 Files

| File | Purpose |
|------|---------|
| `index.html` | Page structure and all sections |
| `styles.css` | Forest theme, layout, responsive + accessible styling |
| `app.js` | All logic: storage, dashboard, form, charts, journal, settings |
| `README.md` | This file |

No build step. No dependencies (the only external thing is a Google Fonts
stylesheet; the site still works without internet, just with system fonts).

## 🚀 Put it online with GitHub Pages

1. **Create a repository**
   - Sign in at <https://github.com> and click **New** (top-left, or the `+` menu).
   - Name it, e.g. `forest-aquarium-log`, choose **Public**, and click
     **Create repository**.

2. **Upload the files**
   - On the new repo page, click **Add file → Upload files**.
   - Drag in `index.html`, `styles.css`, `app.js` and `README.md`
     (keep the same names, all in the top level).
   - Click **Commit changes**.

3. **Enable GitHub Pages**
   - Go to **Settings → Pages** (left sidebar).
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Pick branch **`main`** and folder **`/ (root)`**, then click **Save**.

4. **Open the live site**
   - Wait about a minute, then refresh the Pages settings screen.
   - Your site appears at
     `https://YOUR-USERNAME.github.io/forest-aquarium-log/`.
   - Bookmark it! It works on phones, tablets and computers.

## 🔄 Replacing or removing the demo data

The site ships with example readings so it looks complete on first open.

- **Keep your own data:** just start adding real tests — they save automatically.
- **Wipe the examples:** go to **Settings → Your data → Reset all my data**
  (it asks for confirmation twice). This clears everything in *this* browser.
- **Restore the examples:** **Settings → Reset demo data**.
- **Back up / move data:** **Export JSON** (full backup) or **Export CSV**
  (spreadsheet-friendly), then **Import file** on another device.

Because data lives in your browser, each device/browser has its own copy — use
Export/Import to move readings between them.

## 🧒 Accessibility & safety notes

- Large touch-friendly buttons and clear, readable text.
- Status is never shown by colour alone — every status has an icon and a word.
- Keyboard-accessible controls and friendly input validation.
- Respects "reduce motion" settings (turns off particles and animations).
- No tracking, no accounts, no data ever leaves the device.

Made with 🌿 for Eddy & Felix. Happy fish-keeping!
