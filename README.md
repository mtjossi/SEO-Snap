# SEO-Snap

Instant on-page SEO analysis in your Chrome side panel. No signup, no paywall, no API keys required.

## Features

- **Side panel UI** — analyze pages while browsing, persistent and resizable
- **Fix-first prioritization** — top 3 highest-impact issues surfaced immediately
- **10 analysis categories** — title, meta, headings, images, links, OG tags, schema, content quality, and technical SEO
- **PageSpeed Insights** — optional one-click Lighthouse integration
- **Weighted 0-100 scoring** with color-coded pass/warning/fail results
- **Copy report** to clipboard in one click
- **100% client-side** — no data leaves your browser

## Installation (Development)

1. Clone or download this repo
2. Go to `chrome://extensions`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked" and select the project folder
5. Click the extension icon to open the side panel

## Usage

1. Navigate to any web page
2. Click the SEO-Snap icon in your toolbar
3. The side panel opens and analyzes the page automatically
4. Click "Run Lighthouse" in the Technical category for PageSpeed data
5. Click "Copy Report" to export results

## Optional: PageSpeed Insights API Key

1. Get a free key at [developers.google.com/speed](https://developers.google.com/speed)
2. Open Settings in the side panel (gear icon)
3. Paste your key and click Save
4. Removes anonymous request limits

## Project Structure

```
seo-snap/
├── manifest.json              # MV3 manifest
├── background/
│   └── service-worker.js      # fetches robots.txt, sitemap, PageSpeed API
├── sidepanel/
│   ├── sidepanel.html         # Main UI
│   ├── sidepanel.css          # Styling
│   └── sidepanel.js           # Orchestrator
├── lib/
│   ├── analyzer.js            # Pure analysis functions
│   ├── scorer.js              # Weighted scoring algorithm
│   ├── suggestions.js         # Issue → fix text mappings
│   └── export.js              # Clipboard export
└── assets/icons/              # Icon files (for store submission)
```
