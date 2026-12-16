# Nuntii Nest

**Nuntii Nest** is a lightweight, responsive news aggregation portal that collects live headlines from public RSS feeds (BBC, CNBC, NYT, Variety, TechCrunch, ESPN, Google News, Bing News) and displays them in a clean 3-column dark-themed interface.

## Features
- Live category browsing: **Finance, Politics, Entertainment, Technology, Weather, Sports**
- Instant keyword search across global news feeds
- Clickable cards that open the original article on the publisher's website
- Live date/time display
- Responsive layout (3 columns desktop, 2 tablet, 1 mobile)
- No login, no cookies, no personal data stored
- Zero build tools or API keys required

## Tech Stack
- HTML5
- CSS3 (Grid + Flexbox)
- Vanilla JavaScript (Fetch API + AbortController timeouts)
- RSS-to-JSON aggregation (`api.rss2json.com`)

## Project Structure
```text
newsnest/
├── images/NewsNest.png
├── index.html
├── news.html
├── about.html
├── contact.html
├── privacy.html
├── terms.html
├── style.css
└── script.js