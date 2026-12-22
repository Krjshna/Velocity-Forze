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
| `style.css` | Theme, responsive layout, and interaction styles |
| `script.js` | Logo transition, section scrolling, navigation, video playback, and Problem form |
| `assets/` | SVG logo, favicon, team portraits, Problem-section video + poster |
| `CNAME` | `velocityforze.com` — used by GitHub Pages as the custom domain |

## How the page works

- **Opening screen.** A small scroll gesture or a click on the centered logo moves
  the logo into the header and opens About.
- **Section snapping.** Wheel gestures and vertical swipes advance one section at
  a time. Sections taller than the viewport can still be scrolled.
- **Reveals.** `.reveal` elements fade and slide in via `IntersectionObserver`.
  The navigation highlights the current section as the page scrolls.
- **Problem form.** An HTTPS form submission goes to FormSubmit, which handles
  verification and forwards the visitor's email and message to
  `info@velocityforze.com`. FormSubmit redirects accepted inquiries to
  `thank-you.html`. The website removes obsolete locally stored inquiry copies.

## Notes

- The Google Maps embed and the Google Fonts stylesheet need an internet connection.
- The Problem-section video is `assets/video/problem-ho-reca.mp4` (~6.3MB). It plays
  muted and loops while in view. The playback button can pause or resume it.
- The form prompt types itself when Problem opens. Reduced-motion mode uses a
  shorter transition between sections.
- **Activating form delivery:** FormSubmit sends a one-time confirmation email to
  `info@velocityforze.com` on the first submission. Click the link in it once and
  every later submission is delivered to that inbox.
- Review the privacy notice when changing form providers or website services.
  Keep the form destination aligned with its Content Security Policy in
  `index.html`.
- **Map:** the contact map is the Google place embed for `Velocity Forze`
  (CID `14891232222868224005`), and the overlay button links to
  `https://maps.app.goo.gl/rQDvHmcuN2oHbBEx5`.

## Deploying

Push to the default branch of `github.com/Krjshna/Velocity-Forze`. GitHub Pages
serves the repository root for `velocityforze.com` (see `CNAME`).
