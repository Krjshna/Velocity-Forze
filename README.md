# Velocity Forze — Company Website

A single-page static site for Velocity Forze. No build step, no dependencies, no
package manager: plain HTML, CSS and JavaScript.

## Run locally

Serve the folder over HTTP (opening `index.html` directly from disk also works,
but the video and the Google Map behave better over HTTP):

```
python -m http.server 8000
```

Then open <http://localhost:8000/>.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | All page markup: opening screen, About, Team, Problem, Contact |
| `style.css` | Single stylesheet — tokens, layout, and the three breakpoints (1000px, 900px, 650px) |
| `script.js` | Logo "door" transition, wheel section snapping, nav state, reveal animations, Problem form |
| `assets/` | SVG logo, favicon, four team portraits, Problem-section video + poster |
| `CNAME` | `velocityforze.com` — used by GitHub Pages as the custom domain |

## How the page works

- **Opening screen.** `.logo-dock` is fixed at the centre of the viewport. Scrolling
  past 108px (or clicking the logo) moves it into the top-left corner and fades the
  white `.opening` overlay out; the nav fades in just after the logo starts moving.
- **Section snapping.** Wheel input is captured on desktop and moves the page one
  section per gesture (Home, About, Us, Problem, Contact) with a 420ms gesture lock.
  Touch devices scroll normally — there is no snapping on mobile by design.
- **Reveals.** `.reveal` elements fade and slide in via `IntersectionObserver`; the
  same observer marks the active nav link.
- **Problem form.** Each submission is POSTed as JSON to FormSubmit
  (`PROBLEM_FORM_ENDPOINT` at the top of the form section in `script.js`), which
  forwards it by email to `info@velocityforze.com` — no backend or server needed.
  A copy is also kept in `localStorage` under `velocityForzeProblemQueries`, so a
  failed send never loses the message. If the request fails, the visitor sees an
  error and the email address instead of a false confirmation.

## Notes

- The Google Maps embed and the Google Fonts stylesheet need an internet connection.
- The Problem-section video is `assets/video/problem-ho-reca.mp4` (~6.3MB) and is
  muted, looping and autoplaying.
- `prefers-reduced-motion` is respected: transitions and the node pulse are disabled.
- **Activating form delivery:** FormSubmit sends a one-time confirmation email to
  `info@velocityforze.com` on the first submission. Click the link in it once and
  every later submission is delivered to that inbox.
- **Swapping the form service:** to use Formspree instead, replace
  `PROBLEM_FORM_ENDPOINT` with `https://formspree.io/f/<your-id>` (and the `action`
  attribute in `index.html`, which is the no-JavaScript fallback). Both services
  accept the same JSON POST.
- **Map:** the contact map is the Google place embed for `Velocity Forze`
  (CID `14891232222868224005`), and the overlay button links to
  `https://maps.app.goo.gl/rQDvHmcuN2oHbBEx5`.

## Deploying

Push to the default branch of `github.com/Krjshna/Velocity-Forze`. GitHub Pages
serves the repository root for `velocityforze.com` (see `CNAME`).
