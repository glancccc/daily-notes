#!/usr/bin/env python3
"""Fetch 1-3 high-quality English articles daily from curated RSS feeds into daily-articles.json.
Uses only the Python standard library (no external dependencies required).
"""

from __future__ import annotations

import html
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_FILE = ROOT_DIR / "daily-articles.json"
MAX_DAILY_ARTICLES = 3
MAX_HISTORY_ARTICLES = 30
MIN_WORDS = 300
MAX_WORDS = 1600
TIMEOUT_SEC = 15

# Curated high-quality English sources with rich full-text or long-form RSS feeds
FEEDS = [
    {
        "name": "Aeon",
        "category": "Essays & Ideas",
        "url": "https://aeon.co/feed.rss",
    },
    {
        "name": "Quanta Magazine",
        "category": "Science",
        "url": "https://api.quantamagazine.org/feed/",
    },
    {
        "name": "Farnam Street",
        "category": "Mental Models",
        "url": "https://fs.blog/feed/",
    },
    {
        "name": "MIT News",
        "category": "Technology",
        "url": "https://news.mit.edu/rss/topic/artificial-intelligence2",
    },
    {
        "name": "NPR",
        "category": "World & Culture",
        "url": "https://feeds.npr.org/1001/rss.xml",
    },
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; ReadFlowDailyBot/1.0; +https://github.com/)"
}


class ParagraphExtractor(HTMLParser):
    """Extract clean readable paragraphs from HTML fragments."""

    def __init__(self) -> None:
        super().__init__()
        self._in_p = False
        self._skip_depth = 0
        self._current: list[str] = []
        self.paragraphs: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        tag = tag.lower()
        if tag in ("script", "style", "noscript", "figure", "figcaption", "aside"):
            self._skip_depth += 1
        elif tag in ("p", "blockquote") and self._skip_depth == 0:
            self._in_p = True
            self._current = []

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in ("script", "style", "noscript", "figure", "figcaption", "aside"):
            self._skip_depth = max(0, self._skip_depth - 1)
        elif tag in ("p", "blockquote") and self._in_p:
            text = re.sub(r"\s+", " ", "".join(self._current)).strip()
            if len(text) >= 40 and not _is_boilerplate(text):
                self.paragraphs.append(text)
            self._in_p = False
            self._current = []

    def handle_data(self, data: str) -> None:
        if self._in_p and self._skip_depth == 0:
            self._current.append(data)


def _is_boilerplate(text: str) -> bool:
    lower = text.lower()
    noise_prefixes = (
        "read more",
        "subscribe",
        "sign up",
        "follow us",
        "copyright",
        "all rights reserved",
        "advertisement",
        "sponsored",
        "photo by",
        "credit:",
        "illustration by",
    )
    return any(lower.startswith(p) for p in noise_prefixes)


def html_to_paragraphs(raw_html: str) -> list[str]:
    if not raw_html:
        return []
    unescaped = html.unescape(raw_html)
    parser = ParagraphExtractor()
    parser.feed(unescaped)
    parser.close()
    if parser.paragraphs:
        return parser.paragraphs
    # Fallback: strip tags and split on double newlines
    text = re.sub(r"<[^>]+>", "\n", unescaped)
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    return [line for line in lines if len(line) >= 40 and not _is_boilerplate(line)]


def fetch_url(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=TIMEOUT_SEC) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def parse_rss_items(xml_text: str, source_name: str, category: str) -> list[dict]:
    root = ET.fromstring(xml_text)
    ns = {
        "content": "http://purl.org/rss/1.0/modules/content/",
        "atom": "http://www.w3.org/2005/Atom",
    }
    items = []

    for item in root.findall(".//item"):
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub_raw = (item.findtext("pubDate") or "").strip()

        content_el = item.find("content:encoded", ns)
        raw_body = (
            content_el.text
            if content_el is not None and content_el.text
            else (item.findtext("description") or "")
        )
        paragraphs = html_to_paragraphs(raw_body)
        body = "\n\n".join(paragraphs)
        words = len(re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", body))

        if not title or not link or words < MIN_WORDS:
            continue

        # Trim overly long essays to keep daily reading focused (~1200-1500 words)
        if words > MAX_WORDS:
            trimmed = []
            acc = 0
            for p in paragraphs:
                wc = len(re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", p))
                if acc + wc > MAX_WORDS and trimmed:
                    break
                trimmed.append(p)
                acc += wc
            body = "\n\n".join(trimmed)
            words = acc

        pub_date = _format_date(pub_raw)
        items.append(
            {
                "id": link,
                "title": html.unescape(title),
                "source": source_name,
                "category": category,
                "url": link,
                "date": pub_date,
                "wordCount": words,
                "readMinutes": max(2, round(words / 180)),
                "body": body,
            }
        )
    return items


def _format_date(pub_raw: str) -> str:
    if pub_raw:
        try:
            dt = parsedate_to_datetime(pub_raw)
            return dt.astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
        except Exception:
            pass
    return datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")


def load_existing() -> list[dict]:
    if not OUTPUT_FILE.exists():
        return []
    try:
        data = json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))
        return data.get("articles", []) if isinstance(data, dict) else []
    except Exception:
        return []


def main() -> None:
    existing = load_existing()
    seen_ids = {a.get("id") or a.get("url") for a in existing}

    picked: list[dict] = []
    # Pick at most 1 article per source per day for variety
    for feed in FEEDS:
        if len(picked) >= MAX_DAILY_ARTICLES:
            break
        try:
            xml_text = fetch_url(feed["url"])
            candidates = parse_rss_items(xml_text, feed["name"], feed["category"])
            for art in candidates:
                if art["id"] not in seen_ids:
                    picked.append(art)
                    seen_ids.add(art["id"])
                    print(f"[OK] {feed['name']}: {art['title']} ({art['wordCount']} words)")
                    break
        except Exception as exc:
            print(f"[WARN] Failed {feed['name']}: {exc}")

    today_str = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
    merged = (picked + existing)[:MAX_HISTORY_ARTICLES]
    payload = {
        "updatedAt": datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds"),
        "today": today_str,
        "articles": merged,
    }
    OUTPUT_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(picked)} new article(s), total {len(merged)} in {OUTPUT_FILE.name}")


if __name__ == "__main__":
    main()
