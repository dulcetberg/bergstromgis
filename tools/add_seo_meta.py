"""Add Google Discover / search metadata to the site's pages. Safe to rerun.

Every top-level page and every work/ page gets
    <meta name="robots" content="max-image-preview:large">
which lets Google show the large preview image (required for Discover).
Every work/ page also gets Article structured data (JSON-LD) built from
its own title, description, og:image and canonical URL, with the date
from its blog.html card (or DATES below for pages not on the blog).

The block sits between <!-- seo:start --> and <!-- seo:end --> and is
replaced on each run, so a rebuilt page just needs this run again
(publish_surfaces.py does it).
    python3 ~/gis-portfolio/tools/add_seo_meta.py
"""
import html
import json
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
SKIP = {"googlec62028e60e36e8d3.html"}
# Pages that aren't blog posts, so blog.html has no date for them.
DATES = {
    "work/cta-elevators.html": "2026-12-29",
    "work/metra-trains.html": "2026-12-30",
}
AUTHOR = {"@type": "Person", "name": "Brian Bergstrom", "url": "https://bergstromgis.com/about.html"}
BLOCK = re.compile(r"\n?<!-- seo:start -->.*?<!-- seo:end -->", re.S)


def meta(s, attr, name):
    m = re.search(rf'<meta {attr}="{re.escape(name)}" content="([^"]*)"', s)
    return html.unescape(m.group(1)) if m else None


def main():
    blog = (DOCS / "blog.html").read_text()
    dates = dict(DATES)
    for d, href in re.findall(r'<article class="project-card" data-date="([^"]+)">.*?href="([^"]+)"', blog, re.S):
        dates.setdefault(href, d)

    pages = sorted(p for p in DOCS.glob("*.html") if p.name not in SKIP) + sorted((DOCS / "work").glob("*.html"))
    n_art, no_date = 0, []
    for p in pages:
        rel = p.relative_to(DOCS).as_posix()
        s = BLOCK.sub("", p.read_text())
        if "</head>" not in s:
            continue
        lines = ['<meta name="robots" content="max-image-preview:large">']
        if rel.startswith("work/"):
            date = dates.get(rel)
            title = meta(s, "property", "og:title") or re.search(r"<title>(.*?)</title>", s, re.S).group(1)
            title = re.sub(r"\s+[—-]\s+Brian Bergstrom$", "", html.unescape(title).strip())
            canon = re.search(r'<link rel="canonical" href="([^"]+)"', s)
            data = {
                "@context": "https://schema.org",
                "@type": "Article",
                "headline": title,
                "description": meta(s, "name", "description"),
                "image": [meta(s, "property", "og:image")],
                "author": AUTHOR,
                "publisher": AUTHOR,
                "mainEntityOfPage": canon.group(1) if canon else f"https://bergstromgis.com/{rel}",
            }
            if date:
                data["datePublished"] = data["dateModified"] = date
            else:
                no_date.append(rel)
            data = {k: v for k, v in data.items() if v and v != [None]}
            js = json.dumps(data, ensure_ascii=False, indent=1).replace("</", "<\\/")
            lines.append(f'<script type="application/ld+json">\n{js}\n</script>')
            n_art += 1
        block = "<!-- seo:start -->\n" + "\n".join(lines) + "\n<!-- seo:end -->\n"
        s = s.replace("</head>", block + "</head>", 1)
        p.write_text(s)
    print(f"seo meta: {len(pages)} pages, {n_art} with Article data" + (f"; no date: {no_date}" if no_date else ""))


if __name__ == "__main__":
    main()
