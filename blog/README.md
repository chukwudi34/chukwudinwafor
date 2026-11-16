# Blog

A small, dependency-light Markdown blog that sits alongside the main portfolio site. It does not
touch `index.html`'s Framer-generated markup — it's a self-contained set of hand-written pages so
it stays easy to edit and never breaks the main site's build.

## Writing a new post

1. Add a new file to `blog/content/your-post-slug.md` with frontmatter at the top:

   ```markdown
   ---
   title: "Your Post Title"
   date: 2026-11-02
   excerpt: "One or two sentences shown on the blog index and in previews."
   tags: [Laravel, Backend]
   ---

   Your post body in Markdown goes here. Headings, lists, `code`, fenced code blocks,
   links, and tables are all supported.
   ```

2. Run the build script from the project root:

   ```bash
   python3 blog/build.py
   ```

   This regenerates:
   - `blog/posts/<slug>/index.html` — the post's own page
   - `blog/index.html` — the listing page (newest first)
   - `blog/feed.xml` — an RSS feed

3. Commit/deploy as normal — it's all static HTML, no server or database required.

## One-time setup (already done, for reference)

```bash
pip3 install markdown pyyaml
```

## Editing look & feel

All blog styling lives in `blog/assets/blog.css`. It's independent from `styles.css` on purpose —
that file is a Framer export and isn't meant for hand edits.
