window.addEventListener("DOMContentLoaded", () => {
    const cardsContainer = document.getElementById("cards-container");
    const newsCardTemplate = document.getElementById("template-news-card");
    const searchButton = document.getElementById("search-button");
    const searchText = document.getElementById("search-text");

    const dateTimeEl = document.getElementById("date-time");
    function updateDateTime() {
        if (!dateTimeEl) return;
        const now = new Date();
        dateTimeEl.textContent = now.toLocaleString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });
    }
    updateDateTime();
    setInterval(updateDateTime, 1000);

    const CATEGORY_FEEDS = {
        finance: [
            "https://feeds.bbci.co.uk/news/business/rss.xml",
            "https://www.cnbc.com/id/10001147/device/rss/rss.html"
        ],
        politics: [
            "https://feeds.bbci.co.uk/news/politics/rss.xml",
            "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml"
        ],
        entertainment: [
            "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml",
            "https://variety.com/feed/"
        ],
        technology: [
            "https://feeds.bbci.co.uk/news/technology/rss.xml",
            "https://feeds.feedburner.com/TechCrunch/"
        ],
        weather: [
            "https://feeds.bbci.co.uk/weather/rss.xml",
            "https://rss.nytimes.com/services/xml/rss/nyt/Climate.xml"
        ],
        sports: [
            "https://feeds.bbci.co.uk/sport/rss.xml",
            "https://www.espn.com/espn/rss/news"
        ],
        default: [
            "https://feeds.bbci.co.uk/news/rss.xml"
        ]
    };

    function stripHtml(html) {
        if (!html) return "";
        const doc = new DOMParser().parseFromString(html, "text/html");
        return doc.body.textContent || "";
    }

    function extractImage(item, fallbackIndex) {
        if (item.thumbnail) return item.thumbnail;
        if (item.enclosure && item.enclosure.link) return item.enclosure.link;
        const desc = item.description || item.content || "";
        const imgMatch = desc.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (imgMatch && imgMatch[1]) return imgMatch[1];
        const fallbacks = [
            "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80"
        ];
        return fallbacks[fallbackIndex % fallbacks.length];
    }

    async function fetchWithTimeout(url, timeoutMs = 8000) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timer);
            return res;
        } catch (err) {
            clearTimeout(timer);
            throw err;
        }
    }

    async function loadFeed(feedUrl) {
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&count=30`;
        const res = await fetchWithTimeout(apiUrl, 8000);
        const data = await res.json();
        if (data.status !== "ok" || !data.items || data.items.length === 0) {
            throw new Error("Feed failed");
        }
        return data.items;
    }

    async function loadGoogleNewsViaRss2Json(query) {
        const googleRss = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(googleRss)}&count=30`;
        const res = await fetchWithTimeout(apiUrl, 8000);
        const data = await res.json();
        if (data.status !== "ok" || !data.items || data.items.length === 0) {
            throw new Error("Google RSS via rss2json failed");
        }
        return data.items;
    }

    async function loadBingNews(query) {
        const bingRss = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=RSS`;
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(bingRss)}&count=30`;
        const res = await fetchWithTimeout(apiUrl, 8000);
        const data = await res.json();
        if (data.status !== "ok" || !data.items || data.items.length === 0) {
            throw new Error("Bing RSS failed");
        }
        return data.items;
    }

    function renderCards(articles, queryLabel = "") {
        if (!cardsContainer || !newsCardTemplate) return;
        cardsContainer.innerHTML = "";

        if (!articles || articles.length === 0) {
            cardsContainer.innerHTML = `<h2 class="no-results">No News Found for "${queryLabel}"</h2>`;
            return;
        }

        articles.forEach((article, index) => {
            const cardClone = newsCardTemplate.content.cloneNode(true);
            const cardElement = cardClone.querySelector(".card");
            if (!cardElement) return;

            if (index % 3 === 1) {
                cardElement.classList.add("highlight-card");
            }

            const imgEl = cardClone.querySelector("#news-img");
            const titleEl = cardClone.querySelector("#news-title");
            const sourceEl = cardClone.querySelector("#news-source");
            const descEl = cardClone.querySelector("#news-desc");

            if (imgEl) imgEl.src = article.urlToImage || "https://via.placeholder.com/400x200";
            if (titleEl) titleEl.textContent = article.title;
            const dateStr = article.publishedAt ? new Date(article.publishedAt).toLocaleString() : "";
            if (sourceEl) sourceEl.textContent = `${article.source} - ${dateStr}`;
            if (descEl) descEl.textContent = article.description;

            cardElement.addEventListener("click", () => {
                if (article.url) window.open(article.url, "_blank");
            });

            cardsContainer.appendChild(cardClone);
        });
    }

    async function fetchNews(query) {
        if (!cardsContainer) return;
        const cleanQuery = query.trim();
        if (!cleanQuery) return;

        try {
            cardsContainer.innerHTML = `<h2 class="no-results">Loading news for "${cleanQuery}"...</h2>`;

            let items = [];
            const lower = cleanQuery.toLowerCase();

            if (CATEGORY_FEEDS[lower]) {
                const feeds = CATEGORY_FEEDS[lower];
                const results = await Promise.allSettled(feeds.map((url) => loadFeed(url)));
                const combined = [];
                results.forEach((r) => {
                    if (r.status === "fulfilled" && Array.isArray(r.value)) {
                        combined.push(...r.value);
                    }
                });
                items = combined;
            }

            if (items.length === 0) {
                try {
                    items = await loadGoogleNewsViaRss2Json(cleanQuery);
                } catch {
                    console.warn("Google RSS failed, trying Bing News...");
                }
            }

            if (items.length === 0) {
                try {
                    items = await loadBingNews(cleanQuery);
                } catch {
                    console.warn("Bing RSS failed.");
                }
            }

            const seen = new Set();
            const uniqueItems = items.filter((item) => {
                const key = (item.title || "").toLowerCase().trim();
                if (!key || seen.has(key)) return false;
                seen.add(key);
                return true;
            });

            if (uniqueItems.length === 0) {
                cardsContainer.innerHTML = `<h2 class="no-results">No news found for "${cleanQuery}". Try a different keyword.</h2>`;
                return;
            }

            const articles = uniqueItems.map((item, index) => ({
                title: item.title,
                url: item.link,
                urlToImage: extractImage(item, index),
                source: item.source || "News",
                publishedAt: item.pubDate,
                description: stripHtml(item.description || item.content).slice(0, 180) + "..."
            }));

            renderCards(articles, cleanQuery);
        } catch (error) {
            console.error("Fetch error:", error);
            cardsContainer.innerHTML = `<h2 class="no-results">No news found for "${cleanQuery}". Try another keyword.</h2>`;
        }
    }

    function setActiveNav(categoryId) {
        document.querySelectorAll(".nav-item").forEach((item) => {
            item.classList.remove("active-category");
        });
        const activeEl = document.getElementById(categoryId);
        if (activeEl) activeEl.classList.add("active-category");
    }

    window.onNavItemClick = (category) => {
        setActiveNav(category);
        fetchNews(category);
    };

    window.reload = () => {
        setActiveNav("finance");
        fetchNews("finance");
    };

    if (searchButton && searchText) {
        searchButton.addEventListener("click", () => {
            const query = searchText.value.trim();
            if (!query) return;
            setActiveNav("");
            fetchNews(query);
        });

        searchText.addEventListener("keydown", (e) => {
            if (e.key === "Enter") searchButton.click();
        });
    }

    if (cardsContainer) {
        const params = new URLSearchParams(window.location.search);
        const q = params.get("q");
        if (q) {
            fetchNews(q);
        } else {
            window.reload();
        }
    }
});