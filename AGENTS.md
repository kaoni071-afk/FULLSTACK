# AGENTS.md

Guidance for AI agents working in this repository.

## Project overview

A single-page personal portfolio for **KAO NY**, a Computer Science & Engineering student and frontend developer based in Phnom Penh. It is a self-contained static site: no framework, no bundler, no dependencies, no build step. All content is editable in the browser through a built-in "Content studio" that persists to `localStorage`.

## Tech stack

- Plain **HTML5**, **CSS3**, and **vanilla JavaScript** (ES6+, classic script, `defer`).
- No `package.json`, no npm dependencies, no compilation step, no tests, no linter config, no git repository.
- Fonts from Google Fonts: **Space Grotesk** (display), **Instrument Serif** (accent italics), **DM Sans** (body).
- All photography is stored locally in `assets/images/` (downloaded from Unsplash); no runtime image requests.

## File structure

```
FULLSTACK/
├── index.html          # Full markup: 7 sections, header/footer, 4 dialogs
├── css/
│   └── style.css       # All styling: tokens, themes, layout, responsive, motion
├── js/
│   └── script.js       # Content model, rendering, interactions, editor, forms
├── assets/
│   ├── images/
│   │   ├── profile1.jpg
│   │   ├── cover.jpg
│   │   ├── favicon.svg
│   │   ├── projects/project-1.jpg … project-6.jpg
│   │   └── gallery/gallery-1.jpg … gallery-6.jpg
│   └── docs/
│       └── KAO-NY-CV.pdf
└── src/                # Empty — reserved, currently unused
```

## How to run

Serve the folder locally so relative paths and fonts behave consistently:

```powershell
# from the project root
python -m http.server 8080
# then visit http://localhost:8080
```

Opening `index.html` directly also works. There is nothing to install or compile; reload after editing.

## Page structure (index.html)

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

## Styling conventions (css/style.css)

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
3. Do not add remote images or external assets beyond the Google Fonts links; imagery lives in `assets/images/`, documents in `assets/docs/`.
4. `src/` is empty and unused — don't assume it holds anything; ask before creating a new structure there.
5. Keep the page a single `index.html`; do not introduce routing or multiple pages without asking.
6. Keep saved data backward-compatible: merge with `DEFAULT_DATA` and tolerate missing arrays/fields.
7. Match the content voice: confident, concise, sentence case. Project and social URLs are illustrative placeholders — edit them in the Content studio.
8. Escape all user-provided strings with `escapeHTML()`/`escapeAttr()` before injecting into templates.

## Quick checklist after a change

- [ ] `node --check js/script.js` passes.
- [ ] Page loads with no console errors at `localhost:8080`.
- [ ] All sections render their data (skills, projects, gallery, etc.) and reveal animations fire.
- [ ] Theme toggle, mobile menu, project filters/modal, gallery lightbox, and toast all work.
- [ ] Content studio: edit profile, add/edit/delete an item in a few collections, upload an image, reset — then reload and confirm persistence.
- [ ] Contact form shows inline errors when invalid and saves a message when valid.
- [ ] Layout holds at 1120 / 900 / 700 / 430 px; no horizontal scroll.
- [ ] Keyboard focus reaches every link, button, and form field.
