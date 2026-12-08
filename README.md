# GoHoop website

Scroll-story landing page for GoHoop, built from the Figma "Site" page (desktop 1440 × 1024).

Plain HTML, CSS and JavaScript, no build step. Open `index.html`, or serve the folder with any static host:

```bash
python3 -m http.server 8000
```

- `index.html`: page markup
- `styles.css`: styles
- `main.js`: scroll-driven animation between scenes
- `assets/`: images and SVGs exported from Figma

To do: replace the `href` of `#testflight-link` in `index.html` with the public TestFlight link.
