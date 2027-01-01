"""Regenerate the "More stories" list in docs/js/blog-post-data.js from blog.html.

blog.html stays the single source of truth: every post card there (except
links off the site, like podcast episodes) becomes a story. TOPICS groups
stories so each post can suggest related ones; a story missing from TOPICS
still appears, as one of the newest.

Run after adding a post card to blog.html (publish_surfaces.py calls it):
    python3 ~/gis-portfolio/tools/more_stories.py
"""
import html
import json
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"

# Best first within each topic: earlier entries are suggested more often.
TOPICS = {
    "transit": [
        "bike-share-vs-l", "loop-office-towers", "l-station-recovery", "ghost-bus-index", "pace-ghost-buses", "rideshare-after-dark",
        "chicago-speed-cameras", "christmas-transit", "chicagoland-parking",
        "food-pantry-transit-map", "transit-heat-vulnerability",
    ],
    "equity": [
        "chicagoland-childcare-deserts", "measles-schools", "library-branches", "chicago-income-rent",
        "immigrant-chicago", "chicago-heat-1995", "chicago-fireworks-smoke", "data-centers", "chicago-access-equity",
        "chicagoland-third-places", "chicagoland-activity-space-divide", "illinois-mental-health-map",
        "chicago-crime-gwr", "food-desert", "hospitals-accessibility", "nami-storymap",
    ],
    "world": [
        "cuba-blackouts", "hot-mapping-gap", "ice-detention-map", "nepal-flood-response-map",
        "map-projections", "us-disease-surveillance-map", "us-territorial-timelapse",
        "lake-america-rename", "endangered-species-map",
    ],
    "fun": [
        "holiday-plants", "vampire-film-atlas", "illinois-turning-wood-map", "world-religions-dashboard",
        "worldcup-fatigue-dashboard", "illinois-weather-dashboard", "tree-cover-analyzer",
        "wildfire-smoke-dashboard",
    ],
}


def main():
    blog = (DOCS / "blog.html").read_text()
    topic_of, rank_of = {}, {}
    for topic, slugs in TOPICS.items():
        for i, s in enumerate(slugs):
            topic_of[s], rank_of[s] = topic, i

    stories = []
    for card in re.findall(r'<article class="project-card" data-date="([^"]+)">(.*?)</article>', blog, re.S):
        date, body = card
        url = re.search(r'href="([^"]+)"', body).group(1)
        if not url.startswith("work/"):
            continue
        slug = url[len("work/"):-len(".html")]
        img = re.search(r'<img src="([^"]+)"', body)
        title = html.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h3>(.*?)</h3>", body, re.S).group(1))).strip()
        stories.append({
            "url": url, "title": title, "img": img.group(1) if img else "",
            "date": date, "topic": topic_of.get(slug, ""), "rank": rank_of.get(slug, 99),
        })

    p = DOCS / "js" / "blog-post-data.js"
    s = p.read_text()
    block = (
        "// Stories for the \"More stories\" box at the end of each post, newest first.\n"
        "// Generated from blog.html by tools/more_stories.py; don't edit by hand.\n"
        "window.MORE_STORIES = " + json.dumps(stories, indent=1, ensure_ascii=False) + ";"
    )
    if "window.MORE_STORIES" in s:
        s = re.sub(r"// Stories for the \"More stories\".*?window\.MORE_STORIES = \[.*?\];", lambda m: block, s, flags=re.S)
    else:
        s = s.rstrip("\n") + "\n\n" + block + "\n"
    p.write_text(s)
    missing = [x["url"] for x in stories if not x["topic"]]
    print(f"blog-post-data.js: {len(stories)} stories" + (f"; no topic yet: {missing}" if missing else ""))


if __name__ == "__main__":
    main()
