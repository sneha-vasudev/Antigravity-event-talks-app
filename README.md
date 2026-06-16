# BigQuery Release Notes Hub & Broadcast Tool

A premium, modern web application built with Python Flask, HTML5, Vanilla CSS, and JavaScript that retrieves Google Cloud BigQuery release notes from the official Atom feed, presents them in a beautiful dark-mode interface, and helps you compose and share updates directly to X (Twitter).

---

## ✨ Features

- **Split-Note Parsing**: Automatically splits daily updates by their headers (`<h3>Feature</h3>`, `<h3>Issue</h3>`, `<h3>Deprecation</h3>`, etc.), allowing you to read, filter, or broadcast specific entries rather than entire daily logs.
- **Dynamic Timeline Feed**: An elegant, glassmorphic dark-theme timeline with color-coded badges and border accents for different update types.
- **Instant Search & Categorization**: Type filters (Features, Issues, Deprecations, Breaking Changes) and live search bar text matching.
- **X / Twitter Intent Composer**:
  - Auto-drafts formatted tweets containing hashtags and emojis.
  - Accommodates Twitter's 23-character URL shortening limit for accurate character counting.
  - Automatically truncates descriptions to fit within the 280-character limit while preserving link paths.
  - Live progress bar indicator (green → amber warning → red overflow).
- **Offline Fallback Caching**: Local caching of parsed release notes (10-minute duration) to ensure fast load times and minimize external network requests.
- **Action Helpers**: Buttons to copy specific release links, copy tweet text, or refresh the feed with a clean spinner animation.

---

## 📂 Project Structure

```text
bigquery-release-notes-app/
├── app.py                  # Flask backend & Feed Parser
├── templates/
│   └── index.html          # Frontend HTML5 Template
├── static/
│   ├── css/
│   │   └── style.css       # Custom Glassmorphic CSS Styling
│   └── js/
│       └── app.js          # Controller Script for UI & API Actions
└── .gitignore              # Git ignore configurations
```

---

## 🛠️ Prerequisites

To run this application, you need Python 3.7+ installed. The environment must have the following dependencies:

```bash
pip install Flask beautifulsoup4
```

---

## 🚀 Getting Started

1. Navigate to the project directory:
   ```bash
   cd C:/Users/DELL/bigquery-release-notes-app/
   ```

2. Start the Flask server:
   ```bash
   python app.py
   ```

3. Open your browser and navigate to:
   ```text
   http://127.0.0.1:5000
   ```

---

## 📢 Technologies Used

- **Backend**: Python, Flask, `urllib.request`, `xml.etree.ElementTree`, `BeautifulSoup` (bs4)
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), Vanilla CSS (Custom Design System, backdrop blur filter, ambient keyframe animations)
- **Icons & Fonts**: Font Awesome, Google Fonts (Outfit & Plus Jakarta Sans)
