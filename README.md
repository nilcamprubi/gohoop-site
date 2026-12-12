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

Beta buttons link to the public TestFlight: https://testflight.apple.com/join/Axr9cp3w

Run the scroll behavior checks with `node tests/scroll.test.cjs`.
