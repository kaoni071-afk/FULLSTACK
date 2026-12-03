# AGENTS.md

Guidance for AI agents working in this repository.

## Project overview

A single-page personal portfolio for **KAO NY**, a Computer Science & Engineering student and frontend developer based in Phnom Penh. It is a self-contained static site: no framework, no bundler, no dependencies, no build step. All content is editable in the browser through a built-in "Content studio" that persists to `localStorage`.

The repo also contains a second, independent demo app: **`src/admin.html`**, a Ny Mart POS & admin dashboard (vanilla JS, seeded `localStorage` data). It is linked discreetly from the portfolio footer and shares no runtime code with the portfolio.

## Tech stack

- Plain **HTML5**, **CSS3**, and **vanilla JavaScript** (ES6+, classic script, `defer`).
- No `package.json`, no npm dependencies, no compilation step, no tests, no linter config, no git repository.
- Fonts from Google Fonts: **Space Grotesk** (display), **Instrument Serif** (accent italics), **DM Sans** (body).
- All photography is stored locally in `src/assets/images/` (downloaded from Unsplash); no runtime image requests.

## File structure

```
FULLSTACK/
├── AGENTS.md
└── src/                # All application files live here
    ├── index.html      # Portfolio: 7 sections, header/footer, 4 dialogs
    ├── admin.html      # Ny Mart POS demo shell (login + app + modals + print area)
    ├── css/
    │   ├── style.css   # Portfolio styling: tokens, themes, layout, responsive, motion
    │   └── admin.css   # POS app styling: tokens, shell, views, POS, print, responsive
    ├── js/
    │   ├── script.js   # Portfolio content model, rendering, interactions, editor, forms
    │   ├── admin-store.js  # POS data model, seeds, persistence, auth, permissions, helpers
    │   ├── admin-qr.js     # Dependency-free QR encoder for staff attendance badges
    │   ├── admin-views.js  # POS screen renderers (all modules) and HTML fragments
    │   ├── admin-app.js    # POS runtime: shell, routing, modals, POS cart/checkout, receipts
    │   ├── admin-catalog-actions.js  # products, categories, inventory, order actions
    │   ├── admin-people-actions.js   # customers, suppliers, employees, expenses/incomes
    │   └── admin-settings-actions.js # reports, settings, users/permissions, backup/reset
    ├── assets/
    │   ├── images/
    │   │   ├── profile1.jpg
    │   │   ├── cover.jpg
    │   │   ├── favicon.svg
    │   │   ├── projects/project-1.jpg … project-6.jpg
    │   │   └── gallery/gallery-1.jpg … gallery-6.jpg
    │   └── docs/
    │       └── KAO-NY-CV.pdf
    └── shots/          # Project and POS screenshots
```

## How to run

Serve the folder locally so relative paths and fonts behave consistently:

```powershell
# from the project root
python -m http.server 8080
# then visit http://localhost:8080/src/
```

Opening `src/index.html` directly also works. There is nothing to install or compile; reload after editing.

## Page structure (src/index.html)

| Section    | `id`        | Purpose                                                                  |
| ---------- | ----------- | ------------------------------------------------------------------------ |
| Header     | —           | Brand, section nav, theme toggle, "Edit content" button, mobile menu      |
| Home       | `#home`     | Cover, portrait, animated name, typing roles, socials, stats, CV download |
| About      | `#about`    | Bio, career objective, personal facts list (DOB, nationality, address…)   |
| Education  | `#education`| University + high school timeline and certificates                        |
| Skills     | `#skills`   | Grouped skill bars, tool chips, work experience timeline                  |
| Projects   | `#projects` | Filter chips, project cards, detail modal, live/source links               |
| More       | `#more`     | Achievements, services, languages, hobbies, photo gallery + lightbox       |
| Contact    | `#contact`  | Contact form, email/phone cards, socials, location, local time             |
| Footer     | —           | Brand, socials, back-to-top, "Edit content" button                        |

Global dialogs: `#admin-dialog` (content studio), `#item-dialog` (add/edit form), `#project-dialog` (project details), `#lightbox` (gallery viewer). Global toast region: `#toast-region`.

## Content model (js/script.js)

`DEFAULT_DATA` is the single source of truth for demo content. Top-level keys:

`profile` (including `profile.socials`), `stats`, `education`, `certificates`, `skills`, `tools`, `experience`, `projects`, `achievements`, `services`, `languages`, `hobbies`, `gallery`, `messages`.

- Saved data lives in `localStorage` under **`kaony-portfolio-v1`**; the theme lives under **`kaony-theme`**.
- On load, saved data is shallow-merged with `DEFAULT_DATA` so new fields/keys added in code appear without wiping user edits. Legacy asset paths (`assets/projects/…`, `assets/gallery/…`, `assets/profile*.jpg`, `assets/cover.jpg`, `assets/favicon.svg`, `assets/KAO-NY-CV.pdf`) are rewritten to the new folders by `migrateAssetPaths()`.
- Every rendered section is a pure function of `state`; after any change call `renderAll()` (plus `renderAdmin()` while the studio is open).
- `COLLECTIONS` describes the editable list types and their form fields (`text`, `textarea`, `tags`, `number`, `select`, `checkbox`, `image`). Add a section by adding a collection config plus a render function and a container in `index.html`.
- `PROFILE_FIELDS` drives the profile form.
- Images uploaded through the studio are resized to ≤1400 px and stored as JPEG data URLs inside the saved JSON. Warn users that large images can exceed the ~5 MB storage quota.
- "Reset demo content" removes the storage key and re-clones `DEFAULT_DATA`.

## Interactions implemented in js/script.js

- Typing effect for `profile.roles` (static text under `prefers-reduced-motion`).
- Scroll progress bar, sticky header state, hero cover parallax, reveal-on-scroll, count-up stats, animated skill bars.
- Scroll-spy nav highlighting, mobile menu with `aria-expanded` + `inert`, Escape to close.
- Dark/light theme toggle persisted in `localStorage`, updates `meta[theme-color]`.
- Project category filters, project detail modal, gallery lightbox with arrow-key navigation.
- Contact form validation (inline errors, `aria-invalid`), saves a copy to `state.messages`, then opens a prefilled `mailto:` — there is no backend.
- Content studio: profile form, list CRUD with confirm-on-delete, messages inbox, image preview/upload, reset.
- Local Phnom Penh clock (`Asia/Phnom_Penh`) and footer year.

## POS demo app (src/admin.html)

An independent single-page store admin demo. Serve the same folder and open `/src/admin.html`.

- **Demo logins:** `admin / admin123` (all modules), `manager / manager123` (all except Settings), `cashier / cashier123` (dashboard, POS, orders, customers).
- **Modules:** dashboard, POS, products, categories, inventory, orders, payments, income & expenses, customers, suppliers, employees, reports, settings. Theme toggle is global.
- **Attendance scanning:** each employee has a `badge` code (for example `NYM-1003`). The attendance tab accepts a USB/Bluetooth scanner or typed code, and can scan QR badges with the camera via `BarcodeDetector`. A scan checks in, a second scan checks out, and arrivals after 09:00 are marked late.
- **QR badges:** `admin-qr.js` holds a tiny dependency-free QR encoder (version 3-M, byte mode, fixed mask) exposed as `POS.qr.matrix()` / `POS.qr.svg()`. Employees → Team and the attendance roster have a QR button that opens a printable badge; the QR payload is just the `badge` code, so any scanner feeds straight into the attendance form. Keep the encoder before `admin-views.js` since views call it at render time.
- **Storage:** all data under **`kaony-pos-v1`**, session under **`kaony-pos-user`** (`sessionStorage`), theme under **`kaony-pos-theme`**. Missing keys are seeded from `buildSeed()` on first load.
- **Script order matters:** `admin-store.js` → `admin-qr.js` → `admin-views.js` → `admin-app.js` → action modules. Store exposes `window.POS` (`db`, `save`, lookups, `auth`, debts, report helpers). Views export renderers on `POS.views` (also `POS.posProductsHTML`, `receiptHTML`, `customerDetailHTML`, `supplierDetailHTML`). App builds `POS.ui`, `POS.actions`, `POS.forms` and `POS.app`; action modules extend the maps at load time.
- **Data model:** `settings`, `categories`, `suppliers`, `products`, `customers`, `employees`, `users`, `rolePermissions`, `expenses`, `incomes`, `attendance`, `sales`, `purchases`, `moves`. Receivables/payables are derived from unpaid `sales` and `purchases`, not a separate ledger.
- **Rendering:** navigate by hash (`#/products`). Views are pure functions of `POS.db` + `POS.ui`; call `POS.app.refreshView()` after mutations, `POS.app.renderApp()` when shell data changes (store name, nav permissions).
- **POS:** cart in `POS.ui.pos`, totals via `POS.calcTotals`, payment methods `cash | qr | aba | acleda`, status `paid | pending`. Paid cash requires `cashReceived >= total`; pending sales create customer debt. Receipts print through `#print-area` and `body.is-printing` + `@media print`.
- **Permissions:** `db.rolePermissions[role]` lists allowed module keys; Settings renders a checkbox matrix and saves immediately. Admin always has everything.
- **Backups:** Settings can export the full DB as JSON (`ny-mart-backup-YYYY-MM-DD.json`) and import/replace it; reset removes the store key and reloads.
- Escape user data with `esc()` before injecting into templates; keep IDs referenced by `admin-app.js` (`#view-root`, `#sidebar`, `#modal`, `#print-area`, etc.) in `admin.html`.
- Demo data is Cambodia-flavoured: USD, ABA/ACLEDA/QR payments, Phnom Penh address, Khmer names. Keep it illustrative.

## Styling conventions (src/css/style.css)

- **Design tokens** in `:root`: colours (`--bg`, `--panel`, `--line`, `--text`, `--muted`, `--accent` lime, `--accent-2` mint, `--accent-3` coral), fonts, easings, radii. Light theme is a `[data-theme="light"]` token override.
- Dark, near-black editorial-tech look; acid-lime/mint accents; glass panels, bento grids, marquees.
- Layout uses `clamp()`, grid, and flexbox. Responsive breakpoints at **1120px, 900px, 700px, 430px**, plus `prefers-reduced-motion: reduce`.
- Class naming: BEM-ish blocks with `--modifier` (e.g. `.project-link--muted`, `.skill-card-head`). No utility classes.
- JS-generated markup uses the same classes; keep `render*` functions and CSS in sync. `.skill-row` needs no styles (spacing comes from `.skill-list`).
- Section modifiers `.section--about`, `.section--education`, `.section--more` are intentional hooks with no styles yet.

## Accessibility expectations

- Preserve `aria-expanded`, `aria-controls`, `aria-label`, `aria-pressed`, `aria-live`, `role="status"`, `aria-invalid`, and `aria-current` attributes.
- Decorative SVG/icons are `aria-hidden="true"`; interactive controls are real `<button>`/`<a>` elements.
- Dialogs use native `<dialog>` with `showModal()` and a visible close button.
- Keep focus visible, keyboard-navigable, and honour reduced-motion for any new animation.
- Every gallery image needs meaningful alt text; the editor requires it.

## Rules for making changes

1. **No new dependencies, frameworks, or build tooling.** The project is intentionally dependency-free.
2. Keep all three files in sync — new markup needs CSS and, if dynamic, a render function plus data.
3. Do not add remote images or external assets beyond the Google Fonts links; imagery lives in `src/assets/images/`, documents in `src/assets/docs/`.
4. Keep all application files under `src/`; do not create new top-level runtime folders.
5. Keep the page a single `index.html`; do not introduce routing or multiple pages without asking.
6. Keep saved data backward-compatible: merge with `DEFAULT_DATA` and tolerate missing arrays/fields.
7. Match the content voice: confident, concise, sentence case. Project and social URLs are illustrative placeholders — edit them in the Content studio.
8. Escape all user-provided strings with `escapeHTML()`/`escapeAttr()` before injecting into templates.

## Quick checklist after a change

- [ ] `node --check src/js/script.js` passes.
- [ ] `node --check src/js/admin*.js` passes for the POS app.
- [ ] Page loads with no console errors at `localhost:8080/src/` (portfolio and `/src/admin.html`).
- [ ] All sections render their data (skills, projects, gallery, etc.) and reveal animations fire.
- [ ] Theme toggle, mobile menu, project filters/modal, gallery lightbox, and toast all work.
- [ ] Content studio: edit profile, add/edit/delete an item in a few collections, upload an image, reset — then reload and confirm persistence.
- [ ] Contact form shows inline errors when invalid and saves a message when valid.
- [ ] Layout holds at 1120 / 900 / 700 / 430 px; no horizontal scroll.
- [ ] Keyboard focus reaches every link, button, and form field.
