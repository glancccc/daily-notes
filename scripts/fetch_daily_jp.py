#!/usr/bin/env python3
"""Fetch 2-3 Japanese articles daily from curated RSS/Atom feeds into daily-jp.json.
Uses only the Python standard library (no external dependencies required).
"""

from __future__ import annotations

import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
JLPT_DIR = ROOT_DIR / "jlpt"
OUTPUT_FILE = ROOT_DIR / "daily-jp.json"
MAX_DAILY_ARTICLES = 3
MAX_HISTORY_ARTICLES = 30
MIN_CHARS = 180
MAX_CHARS = 1800
TIMEOUT_SEC = 15

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; ReadFlowJPBot/1.0; +https://github.com/)"
}

JP_CHAR_RE = re.compile(r"[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]")

FEEDS = [
    {
        "name": "Publickey",
        "category": "IT・技術",
        "type": "atom_full",
        "url": "https://www.publickey1.jp/atom.xml",
    },
    {
        "name": "GIGAZINE",
        "category": "カルチャー・IT",
        "type": "rss_full",
        "url": "https://gigazine.net/news/rss_2.0/",
    },
    {
        "name": "NHK ニュース",
        "category": "総合・社会",
        "type": "nhk_digest",
        "url": "https://www3.nhk.or.jp/rss/news/cat0.xml",
    },
    {
        "name": "NHK 科学・文化",
        "category": "科学・技術",
        "type": "nhk_digest",
        "url": "https://www3.nhk.or.jp/rss/news/cat5.xml",
    },
]

SEED_ARTICLES = [
    {
        "id": "seed-jp-n2-reading-habit",
        "title": "「毎日少しずつ読む」ことが日本語N2への最短ルートである理由",
        "source": "ReadFlow JP 精选",
        "category": "学習法・N2対策",
        "url": "",
        "date": "2026-12-22",
        "charCount": 412,
        "readMinutes": 2,
        "jlptStats": {"N5": 18, "N4": 14, "N3": 22, "N2": 16, "N1": 3},
        "body": (
            "日本語能力試験（JLPT）のN2レベルに合格するためには、およそ6000語の語彙力と1000字程度の漢字、そして中上級レベルの文法知識が求められます。しかし、単語帳を最初から最後まで丸暗記するだけでは、実際の文章の中で言葉を素早く正確に理解する力はなかなか身につきません。\n\n"
            "大切なのは、文脈の中で言葉に出会い直すことです。例えば「にもかかわらず」や「〜ざるを得ない」といったN2特有の表現も、ニュースやエッセイの一節として読むことで、前後の論理関係やニュアンスが自然につかめるようになります。\n\n"
            "最初は知らない漢字が多くて時間がかかるかもしれませんが、一日一本の短い記事を声に出したり、気になった語彙だけを保存したりしながら読み進めることで、読むスピードは確実に上がっていきます。焦らず、毎日十分から二十分の精読を続けることが、結果としてN2合格への一番の近道になるのです。"
        ),
    },
    {
        "id": "seed-jp-n2-remote-work",
        "title": "リモートワークの普及とオフィス空間の変化について",
        "source": "ReadFlow JP 精选",
        "category": "社会・ビジネス",
        "url": "",
        "date": "2026-12-22",
        "charCount": 398,
        "readMinutes": 2,
        "jlptStats": {"N5": 15, "N4": 12, "N3": 19, "N2": 18, "N1": 4},
        "body": (
            "近年、インターネット環境の整備やクラウドツールの進化に伴い、自宅やカフェなどで働くリモートワークが広く普及しつつあります。通勤にかかる時間や体力を節約できる一方で、同僚との気軽な雑談が減り、コミュニケーションの取り方に工夫が必要だという声も少なくありません。\n\n"
            "こうした状況に応じて、多くの企業ではオフィスの役割そのものを見直す動きが広がっています。単なる作業場所としてではなく、チームが集まってアイデアを出し合ったり、新しい企画を議論したりするための交流拠点へと改装するケースが増えているのです。\n\n"
            "働き方が多様化する中で、効率性だけでなく、働く人々の心のつながりをどう保っていくかが、今後の組織運営における重要な課題となっています。"
        ),
    },
]


class ParagraphExtractor(HTMLParser):
    """Extract clean readable Japanese paragraphs from HTML."""

    def __init__(self) -> None:
        super().__init__()
        self._p_depth = 0
        self._skip_depth = 0
        self._current: list[str] = []
        self.paragraphs: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        tag = tag.lower()
        if tag in ("script", "style", "noscript", "figure", "figcaption", "aside", "nav", "footer", "header"):
            self._skip_depth += 1
        elif tag in ("p", "blockquote") and self._skip_depth == 0:
            if self._p_depth == 0:
                self._current = []
            self._p_depth += 1

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in ("script", "style", "noscript", "figure", "figcaption", "aside", "nav", "footer", "header"):
            self._skip_depth = max(0, self._skip_depth - 1)
        elif tag in ("p", "blockquote") and self._p_depth > 0:
            self._p_depth -= 1
            if self._p_depth == 0:
                text = re.sub(r"\s+", " ", "".join(self._current)).strip()
                if _is_good_jp_paragraph(text):
                    self.paragraphs.append(text)
                self._current = []

    def handle_data(self, data: str) -> None:
        if self._p_depth > 0 and self._skip_depth == 0:
            self._current.append(data)


def _is_good_jp_paragraph(text: str) -> bool:
    if len(text) < 35:
        return False
    # Reject CSS/JS fragments or UI boilerplate
    if "{" in text and "}" in text:
        return False
    if text.count(" / ") >= 3:
        return False
    noise = (
        "サーバー運営を助ける",
        "親愛なる読者の皆さまへ",
        "支援してもらえれば",
        "お邪魔して申し訳ない",
        "サーバー代として",
        "ご寄付",
        "喜んでメールでリマインド",
        "引き続き記事をお読みください",
        "All rights reserved",
        "Copyright",
        "関連記事",
        "スポンサード",
        "広告",
        "ログイン",
        "会員登録",
        "Cookie",
        "フォローする",
        "シェアする",
        "続きを読む",
        "詳しいプロフィール",
        "クラウド AWS / Azure",
        "▼",
        "▲",
    )
    if any(n in text for n in noise):
        return False
    jp_count = len(JP_CHAR_RE.findall(text))
    return jp_count >= max(15, int(len(text) * 0.35))


def _sanitize_xml(xml_text: str) -> str:
    cleaned = xml_text.lstrip("\ufeff")
    return re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", cleaned)


def fetch_url(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=TIMEOUT_SEC) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


def extract_paragraphs_from_page(url: str) -> list[str]:
    raw_html = fetch_url(url)
    parser = ParagraphExtractor()
    parser.feed(raw_html)
    parser.close()
    return parser.paragraphs


def load_jlpt_dict() -> dict[str, str]:
    vocab_lvl: dict[str, str] = {}
    for lvl in ("N5", "N4", "N3", "N2", "N1"):
        p = JLPT_DIR / f"{lvl.lower()}.json"
        if not p.exists():
            continue
        try:
            rows = json.loads(p.read_text(encoding="utf-8"))
            for r in rows:
                w = (r[0] or "").strip()
                if w and w not in vocab_lvl:
                    vocab_lvl[w] = lvl
        except Exception:
            pass
    return vocab_lvl


def estimate_jlpt_stats(text: str, vocab_lvl: dict[str, str]) -> dict[str, int]:
    counts = {"N5": 0, "N4": 0, "N3": 0, "N2": 0, "N1": 0}
    seen: set[str] = set()
    max_len = 8
    i = 0
    n = len(text)
    while i < n:
        matched = None
        for L in range(min(max_len, n - i), 1, -1):
            sub = text[i : i + L]
            if sub in vocab_lvl:
                matched = sub
                break
        if matched:
            if matched not in seen:
                seen.add(matched)
                counts[vocab_lvl[matched]] += 1
            i += len(matched)
        else:
            i += 1
    return counts


def _format_date(pub_raw: str) -> str:
    if pub_raw:
        try:
            dt = parsedate_to_datetime(pub_raw)
            return dt.astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
        except Exception:
            m = re.match(r"(\d{4}-\d{2}-\d{2})", pub_raw)
            if m:
                return m.group(1)
    return datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")


def trim_paragraphs(paragraphs: list[str]) -> str:
    kept: list[str] = []
    acc = 0
    for p in paragraphs:
        if acc + len(p) > MAX_CHARS and kept:
            break
        kept.append(p)
        acc += len(p)
    return "\n\n".join(kept)


def parse_feed(feed: dict, seen_ids: set[str], vocab_lvl: dict[str, str]) -> dict | None:
    xml_text = fetch_url(feed["url"])
    root = ET.fromstring(_sanitize_xml(xml_text))
    ftype = feed["type"]

    if ftype == "nhk_digest":
        items = root.findall(".//item")[:6]
        if not items:
            return None
        today_str = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
        digest_id = f"nhk-digest-{feed['url'].split('/')[-1]}-{today_str}"
        if digest_id in seen_ids:
            return None
        paras = []
        for it in items:
            title = html.unescape((it.findtext("title") or "").strip())
            desc = html.unescape((it.findtext("description") or "").strip())
            if title and desc:
                paras.append(f"【{title}】\n{desc}")
        body = "\n\n".join(paras)
        if len(body) < MIN_CHARS:
            return None
        return {
            "id": digest_id,
            "title": f"{feed['name']}・本日のハイライト ({today_str})",
            "source": feed["name"],
            "category": feed["category"],
            "url": "https://www3.nhk.or.jp/news/",
            "date": today_str,
            "charCount": len(body),
            "readMinutes": max(2, round(len(body) / 380)),
            "jlptStats": estimate_jlpt_stats(body, vocab_lvl),
            "body": body,
        }

    ns_atom = {"atom": "http://www.w3.org/2005/Atom"}
    candidates: list[tuple[str, str, str]] = []
    if ftype == "atom_full":
        for ent in root.findall(".//atom:entry", ns_atom)[:8]:
            t = html.unescape((ent.findtext("atom:title", "", ns_atom) or "").strip())
            l_el = ent.find("atom:link", ns_atom)
            link = l_el.attrib.get("href", "") if l_el is not None else ""
            pub = (ent.findtext("atom:updated", "", ns_atom) or ent.findtext("atom:published", "", ns_atom) or "").strip()
            if t and link:
                candidates.append((t, link, pub))
    else:
        for it in root.findall(".//item")[:8]:
            t = html.unescape((it.findtext("title") or "").strip())
            link = (it.findtext("link") or "").strip()
            pub = (it.findtext("pubDate") or "").strip()
            if t and link:
                candidates.append((t, link, pub))

    for title, link, pub_raw in candidates:
        if link in seen_ids:
            continue
        try:
            paragraphs = extract_paragraphs_from_page(link)
            body = trim_paragraphs(paragraphs)
            if len(body) < MIN_CHARS:
                continue
            return {
                "id": link,
                "title": title,
                "source": feed["name"],
                "category": feed["category"],
                "url": link,
                "date": _format_date(pub_raw),
                "charCount": len(body),
                "readMinutes": max(2, round(len(body) / 380)),
                "jlptStats": estimate_jlpt_stats(body, vocab_lvl),
                "body": body,
            }
        except Exception:
            continue
    return None


def load_existing() -> list[dict]:
    if not OUTPUT_FILE.exists():
        return []
    try:
        data = json.loads(OUTPUT_FILE.read_text(encoding="utf-8"))
        return data.get("articles", []) if isinstance(data, dict) else []
    except Exception:
        return []


def main() -> None:
    vocab_lvl = load_jlpt_dict()
    existing = load_existing()
    seen_ids = {a.get("id") or a.get("url") for a in existing}

    picked: list[dict] = []
    for feed in FEEDS:
        if len(picked) >= MAX_DAILY_ARTICLES:
            break
        try:
            art = parse_feed(feed, seen_ids, vocab_lvl)
            if art:
                picked.append(art)
                seen_ids.add(art["id"])
                print(f"[OK] {feed['name']}: {art['title']} ({art['charCount']} chars)")
        except Exception as exc:
            print(f"[WARN] Failed {feed['name']}: {exc}")

    if not picked and OUTPUT_FILE.exists():
        print("No new JP articles fetched; keeping existing daily-jp.json unchanged.")
        return

    merged = (picked + existing)[:MAX_HISTORY_ARTICLES]
    if not merged:
        merged = SEED_ARTICLES

    today_str = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
    payload = {
        "updatedAt": datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds"),
        "today": today_str,
        "articles": merged,
    }
    OUTPUT_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(picked)} new JP article(s), total {len(merged)} in {OUTPUT_FILE.name}")


if __name__ == "__main__":
    main()
