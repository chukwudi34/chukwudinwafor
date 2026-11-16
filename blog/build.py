#!/usr/bin/env python3
"""
Blog build script.

Reads Markdown posts from blog/content/*.md (each file starts with YAML
frontmatter: title, date, excerpt, tags), converts them to HTML, and writes:

  - blog/posts/<slug>/index.html   (one page per post, clean URL)
  - blog/index.html                (listing page, newest first)
  - blog/feed.xml                  (RSS feed)

Usage:
  python3 blog/build.py

Requires: pip3 install markdown pyyaml
"""
import datetime
import html
import re
import sys
from pathlib import Path

try:
    import markdown
    import yaml
except ImportError:
    sys.exit("Missing dependencies. Run: pip3 install markdown pyyaml")

ROOT = Path(__file__).resolve().parent
CONTENT_DIR = ROOT / "content"
POSTS_DIR = ROOT / "posts"
SITE_NAME = "Chukwudi Nwafor"
SITE_URL = "https://chukwudi.design"
BLOG_TITLE = "Dev Notes"
BLOG_DESCRIPTION = "Backend-leaning notes on PHP, Laravel, databases, and shipping full-stack products."

NAV = """
  <nav class="blog-nav">
    <div class="blog-nav-inner">
      <a class="blog-brand" href="{home}"><span class="dot"></span>Chukwudi Nwafor</a>
      <div class="blog-nav-links">
        <a href="{home}">Home</a>
        <a href="{blog_dir}index.html">Blog</a>
        <a class="cta" href="{home}#experience">Work with me</a>
      </div>
    </div>
  </nav>
"""

FOOTER = """
  <footer class="blog-footer">
    <div class="wrap">
      Written by <a href="{home}">Chukwudi Nwafor</a> &middot;
      <a href="{home}">chukwudi.design</a> &middot;
      <a href="{blog_dir}feed.xml">RSS</a>
    </div>
  </footer>
"""

PAGE_SHELL = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:type" content="{og_type}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{canonical}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="{root}../assets/images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{root}assets/blog.css">
</head>
<body>
{nav}
{body}
{footer}
</body>
</html>
"""


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def load_posts():
    posts = []
    for md_file in sorted(CONTENT_DIR.glob("*.md")):
        raw = md_file.read_text(encoding="utf-8")
        if not raw.startswith("---"):
            print(f"Skipping {md_file.name}: missing frontmatter")
            continue
        _, fm_raw, body_raw = raw.split("---", 2)
        meta = yaml.safe_load(fm_raw) or {}
        title = meta.get("title", md_file.stem)
        slug = meta.get("slug") or slugify(title)
        date_val = meta.get("date")
        if isinstance(date_val, (datetime.date, datetime.datetime)):
            date = date_val if isinstance(date_val, datetime.date) else date_val.date()
        else:
            date = datetime.date.fromisoformat(str(date_val))
        excerpt = meta.get("excerpt", "")
        tags = meta.get("tags", []) or []
        body_html = markdown.markdown(
            body_raw.strip(),
            extensions=["fenced_code", "tables", "sane_lists", "smarty"],
        )
        words = len(re.findall(r"\w+", body_raw))
        read_mins = max(1, round(words / 200))
        posts.append({
            "title": title,
            "slug": slug,
            "date": date,
            "excerpt": excerpt,
            "tags": tags,
            "body_html": body_html,
            "read_mins": read_mins,
            "source": md_file.name,
        })
    posts.sort(key=lambda p: p["date"], reverse=True)
    return posts


def render_tags(tags):
    return "".join(f'<span class="post-tag">{html.escape(t)}</span>' for t in tags)


def write_post(post):
    out_dir = POSTS_DIR / post["slug"]
    out_dir.mkdir(parents=True, exist_ok=True)
    canonical = f"{SITE_URL}/blog/posts/{post['slug']}/"
    meta_line = (
        f'<span>{post["date"].strftime("%B %-d, %Y") if sys.platform != "win32" else post["date"].strftime("%B %#d, %Y")}</span>'
        f'<span>&middot;</span><span>{post["read_mins"]} min read</span>'
        + render_tags(post["tags"])
    )
    body = f"""
  <article class="wrap post-article">
    <a class="post-nav-back" href="../../index.html">&larr; All posts</a>
    <div class="post-meta">{meta_line}</div>
    <h1>{html.escape(post['title'])}</h1>
    <div class="post-body">
      {post['body_html']}
    </div>
  </article>
"""
    page = PAGE_SHELL.format(
        title=f"{post['title']} — {BLOG_TITLE}",
        description=html.escape(post["excerpt"]),
        canonical=canonical,
        og_type="article",
        root="../../",
        nav=NAV.format(home="../../../index.html", blog_dir="../../"),
        body=body,
        footer=FOOTER.format(home="../../../index.html", blog_dir="../../"),
    )
    (out_dir / "index.html").write_text(page, encoding="utf-8")


def write_index(posts):
    if posts:
        cards = []
        for p in posts:
            meta_line = (
                f'<span>{p["date"].strftime("%B %-d, %Y")}</span>'
                f'<span>&middot;</span><span>{p["read_mins"]} min read</span>'
                + render_tags(p["tags"])
            )
            cards.append(f"""
      <a class="post-card" href="posts/{p['slug']}/index.html">
        <div class="post-meta">{meta_line}</div>
        <h2>{html.escape(p['title'])}</h2>
        <p>{html.escape(p['excerpt'])}</p>
      </a>""")
        list_html = f'<div class="post-list">{"".join(cards)}</div>'
    else:
        list_html = '<div class="post-empty">No posts yet — add a Markdown file to blog/content/ and run the build script.</div>'

    body = f"""
  <header class="blog-header wrap">
    <span class="blog-kicker">Dev Notes</span>
    <h1>{BLOG_TITLE}</h1>
    <p>{BLOG_DESCRIPTION}</p>
  </header>
  <div class="wrap">
    {list_html}
  </div>
"""
    page = PAGE_SHELL.format(
        title=f"{BLOG_TITLE} — {SITE_NAME}",
        description=BLOG_DESCRIPTION,
        canonical=f"{SITE_URL}/blog/",
        og_type="website",
        root="",
        nav=NAV.format(home="../index.html", blog_dir="./"),
        body=body,
        footer=FOOTER.format(home="../index.html", blog_dir="./"),
    )
    (ROOT / "index.html").write_text(page, encoding="utf-8")


def write_feed(posts):
    items = []
    for p in posts:
        link = f"{SITE_URL}/blog/posts/{p['slug']}/"
        pub_date = p["date"].strftime("%a, %d %b %Y 00:00:00 +0000")
        items.append(f"""
    <item>
      <title>{html.escape(p['title'])}</title>
      <link>{link}</link>
      <guid>{link}</guid>
      <pubDate>{pub_date}</pubDate>
      <description>{html.escape(p['excerpt'])}</description>
    </item>""")
    feed = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>{BLOG_TITLE} — {SITE_NAME}</title>
    <link>{SITE_URL}/blog/</link>
    <description>{BLOG_DESCRIPTION}</description>
    {''.join(items)}
  </channel>
</rss>
"""
    (ROOT / "feed.xml").write_text(feed, encoding="utf-8")


def main():
    posts = load_posts()
    for post in posts:
        write_post(post)
    write_index(posts)
    write_feed(posts)
    print(f"Built {len(posts)} post(s).")
    for p in posts:
        print(f"  - {p['title']}  ->  blog/posts/{p['slug']}/index.html")


if __name__ == "__main__":
    main()
