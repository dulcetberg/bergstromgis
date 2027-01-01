"""Build docs/start-here.html from the work-personal.html shell.

The page for social profiles: the two live tools and six stories to start
with. Story titles, images and alt text come from blog.html, so they stay in
step with the blog. Edit TOOLS / STORIES / the text below, then rerun:
    python3 ~/gis-portfolio/tools/build_start_here.py
"""
import html
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
URL = "https://bergstromgis.com/start-here.html"
TITLE = "Start Here"
DESC = ("New here? Two live tools for CTA and Metra riders, and six maps and data stories about "
        "how Chicago gets around and who gets left out, all built from public data.")

TOOLS = [
    ("work/cta-elevators.html", "images/start-cta-elevators.jpg",
     "The CTA elevator status page: 6 stations with an elevator out now, 106 stations watched, and cards for each outage.",
     "Is the CTA Elevator Working?",
     "Live status for every accessible 'L' station, checked every 5 minutes, plus something CTA doesn't show: "
     "how often each station's elevators break down.",
     "Check the elevators"),
    ("work/metra-trains.html", "images/start-metra-trains.jpg",
     "The Metra train page: pickers for line, station, direction and schedule above a timetable of trains with their on-time record.",
     "Is My Metra Train Usually Late?",
     "Pick your line, station and train to see how often it reaches your station on time. "
     "Train history starts January 4, 2027, and grows every day.",
     "Find your train"),
]

# (slug, one-line hook)
STORIES = [
    ("ghost-bus-index", "Across sixteen US transit systems, 5.8% of scheduled bus trips left no trace in the agency's own realtime data."),
    ("l-station-recovery", "Weekend 'L' ridership is back to 91% of 2019. Weekdays are at 64%, and Mondays and Fridays are lowest."),
    ("chicagoland-childcare-deserts", "About 1 in 4 kids under 5 in Chicagoland lives in a childcare desert, mostly in the suburbs."),
    ("chicago-speed-cameras", "1,157 people have been killed in Chicago crashes since 2018. The deadliest streets have the fewest cameras."),
    ("chicagoland-parking", "I trained a model on aerial photos to find every parking lot in the region: at least 57 square miles."),
    ("cuba-blackouts", "A NASA satellite photographs Cuba every night. Since early 2024 the island has lost about half its night light."),
]


def card(href, img, alt, title, text, link):
    return f"""      <article class="project-card">
        <div class="card-media">
          <a href="{href}" tabindex="-1" aria-hidden="true"><img src="{img}" alt="{html.escape(alt, quote=True)}" loading="lazy"></a>
        </div>
        <div class="card-body">
          <h3><a class="card-title-link" href="{href}">{html.escape(title, quote=False)}</a></h3>
          <p>{html.escape(text, quote=False)}</p>
          <a class="card-link" href="{href}">
            {link} <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      </article>
"""


def main():
    shell = (DOCS / "work-personal.html").read_text()
    blog = (DOCS / "blog.html").read_text()
    cards = {}
    for c in re.findall(r'<article class="project-card"[^>]*>(.*?)</article>', blog, re.S):
        href = re.search(r'href="([^"]+)"', c).group(1)
        img = re.search(r'<img src="([^"]+)" alt="([^"]*)"', c)
        title = html.unescape(re.search(r"<h3>(.*?)</h3>", c, re.S).group(1))
        cards[href] = (img.group(1), html.unescape(img.group(2)), title)

    tools = "".join(card(*t) for t in TOOLS)
    stories = ""
    for slug, hook in STORIES:
        href = f"work/{slug}.html"
        img, alt, title = cards[href]
        stories += card(href, img, alt, title, hook, "Read the story")

    body = f"""    <div class="page-hero">
      <h1>Start here</h1>
      <p>
        I'm Brian Bergstrom, and I make maps and data stories about Chicago, mostly about how people
        get around and who gets left out. Everything is built from public data, and the code is free
        on GitHub. If you're new, these are the best places to start.
      </p>
    </div>

  <section class="work-section start-section" aria-labelledby="tools-heading">
    <h2 id="tools-heading">Check before you ride</h2>
    <p class="start-intro">Two pages that update every 5 minutes, for CTA and Metra riders.</p>
    <div class="project-grid start-tools">

{tools}
    </div>
  </section>

  <section class="work-section start-section" aria-labelledby="stories-heading">
    <h2 id="stories-heading">Six stories to start with</h2>
    <div class="project-grid">

{stories}
    </div>
  </section>

  <section class="work-section start-section" aria-labelledby="more-heading">
    <h2 id="more-heading">Keep up</h2>
    <ul class="start-links">
      <li><a href="blog.html">Every story</a>, newest first.</li>
      <li><a href="rss.xml">RSS feed</a>, for new posts in your feed reader.</li>
      <li><a href="https://github.com/dulcetberg">GitHub</a>, for the code and notebooks behind each story.</li>
      <li><a href="contact.html">Contact</a>, if you have a question, a correction or an idea for a map.</li>
    </ul>
  </section>
"""

    a = shell.index('    <div class="page-hero">')
    b = shell.index('    <aside class="blog-sidebar"')
    b = shell.rindex("    </div>\n", a, b)  # close of .blog-main stays
    page = shell[:a] + body + shell[b:]

    old_title = "Personal Work — Brian Bergstrom"
    new_title = f"{TITLE} — Brian Bergstrom"
    page = page.replace(old_title, new_title)
    old_desc = re.search(r'<meta name="description" content="([^"]+)"', shell).group(1)
    page = page.replace(old_desc, html.escape(DESC, quote=True))
    page = page.replace("https://bergstromgis.com/work-personal.html", URL)
    page = page.replace("""  .work-section { padding-bottom: 5rem; }
""", """  .work-section { padding-bottom: 5rem; }
  .start-section { padding-bottom: 3.5rem; }
  .start-section h2 { margin: 0 0 0.5rem; }
  .start-intro { margin: 0 0 1.25rem; color: var(--text-muted); }
  .start-section .project-grid { margin-top: 1.25rem; }
  @media (min-width: 640px) { .start-tools { grid-template-columns: repeat(2, 1fr); } }
  .card-title-link { color: inherit; text-decoration: none; }
  .card-title-link:hover, .card-title-link:focus-visible { color: var(--accent); text-decoration: underline; }
  .start-links { padding-left: 1.2rem; line-height: 1.9; }
""")
    assert 'id="redmap"' in page and "work-toggle" not in page
    # GoatCounter: Brian asked 2027-01-01 to count the Start here page
    if "data-goatcounter" not in page:
        page = page.replace("</body>", '<script data-goatcounter="https://bergstromgis.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n' + "</body>", 1)
    (DOCS / "start-here.html").write_text(page)

    sm = DOCS / "sitemap.xml"
    s = sm.read_text()
    if URL not in s:
        s = s.replace("</urlset>", f"  <url>\n    <loc>{URL}</loc>\n    <lastmod>2026-12-31</lastmod>\n  </url>\n</urlset>")
        sm.write_text(s)
    print("wrote start-here.html")


if __name__ == "__main__":
    main()
