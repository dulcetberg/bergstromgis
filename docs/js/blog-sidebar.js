// Sidebar search + calendar, shared by every page. Two modes:
//
//   Live mode (blog.html only, detected via #postGrid): filters the
//   real post cards in place, and reads ?q=/?date= from the URL on
//   load so links from other pages' sidebars land pre-filtered.
//
//   Redirect mode (every other page): there's no local post grid to
//   filter, so search submits and calendar clicks hand off to Blog
//   with ?q=/?date= set, instead of a widget that visibly does nothing.
(function () {
  var ROOT = location.pathname.indexOf('/work/') !== -1 ? '../' : '';
  var BLOG_URL = ROOT + 'blog.html';

  var postGrid = document.getElementById('postGrid');
  var isLive = !!postGrid;

  var searchForm = document.getElementById('sidebarSearchForm');
  var searchInput = document.getElementById('blogSearch');
  var searchStatus = document.getElementById('searchStatus');
  var noResults = document.getElementById('noResults');
  var calLabel = document.getElementById('calLabel');
  var calGrid = document.getElementById('calGrid');
  var calPrev = document.getElementById('calPrev');
  var calNext = document.getElementById('calNext');
  var calClear = document.getElementById('calClear');
  var clearFromEmpty = document.getElementById('clearFromEmpty');

  if (!searchInput || !calGrid) return; // sidebar markup not present on this page

  var MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DOW = ['S','M','T','W','T','F','S'];

  function isoDate(y, m, d) {
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  var params = new URLSearchParams(location.search);
  var cards = isLive ? Array.prototype.slice.call(postGrid.querySelectorAll('.project-card')) : [];

  // Calendar dots always come from the full site-wide archive (BLOG_POST_DATES),
  // not just whatever's rendered on the current page -- true on blog.html itself
  // (every card + a global source-of-truth line up anyway) and essential on every
  // other page (which has no local dates at all).
  var postDates = {}; // 'YYYY-MM-DD' -> count
  (window.BLOG_POST_DATES || []).forEach(function (d) {
    postDates[d] = (postDates[d] || 0) + 1;
  });

  var latestDate = (window.BLOG_POST_DATES || []).reduce(function (max, d) {
    return d > max ? d : max;
  }, (window.BLOG_POST_DATES || [])[0] || isoDate(new Date().getFullYear(), new Date().getMonth(), 1));

  var initialDate = params.get('date');
  var initialQuery = params.get('q') || '';
  var anchorDate = (isLive && initialDate) ? initialDate : latestDate;
  var anchor = new Date(anchorDate + 'T00:00:00');
  var viewYear = anchor.getFullYear();
  var viewMonth = anchor.getMonth(); // 0-indexed
  var selectedDate = isLive ? initialDate : null;
  var query = isLive ? initialQuery : '';

  if (isLive && initialQuery) searchInput.value = initialQuery;

  function renderCalendar() {
    calLabel.textContent = MONTH_NAMES[viewMonth] + ' ' + viewYear;
    calGrid.innerHTML = '';
    DOW.forEach(function (d) {
      var el = document.createElement('div');
      el.className = 'cal-dow';
      el.textContent = d;
      calGrid.appendChild(el);
    });
    var firstDow = new Date(viewYear, viewMonth, 1).getDay();
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    for (var i = 0; i < firstDow; i++) {
      calGrid.appendChild(document.createElement('div'));
    }
    for (var day = 1; day <= daysInMonth; day++) {
      var iso = isoDate(viewYear, viewMonth, day);
      var hasPost = !!postDates[iso];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day' + (hasPost ? ' has-post' : '') + (selectedDate === iso ? ' is-selected' : '');
      btn.textContent = day;
      btn.setAttribute('role', 'gridcell');
      if (hasPost) {
        btn.setAttribute('aria-label', MONTH_NAMES[viewMonth] + ' ' + day + ', ' + viewYear + ' (' + postDates[iso] + ' post' + (postDates[iso] > 1 ? 's' : '') + ')');
        btn.addEventListener('click', function (targetIso) {
          return function () { onDayClick(targetIso); };
        }(iso));
      } else {
        btn.disabled = true;
        btn.setAttribute('aria-hidden', 'true');
        btn.tabIndex = -1;
      }
      calGrid.appendChild(btn);
    }
    if (calClear) calClear.hidden = !selectedDate;
  }

  function onDayClick(iso) {
    if (isLive) {
      selectedDate = (selectedDate === iso) ? null : iso;
      renderCalendar();
      applyFilters();
    } else {
      window.location.href = BLOG_URL + '?date=' + encodeURIComponent(iso);
    }
  }

  function applyFilters() {
    if (!isLive) return;
    var q = query.trim().toLowerCase();
    var visibleCount = 0;
    cards.forEach(function (card) {
      var matchesDate = !selectedDate || card.dataset.date === selectedDate;
      var matchesQuery = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
      var visible = matchesDate && matchesQuery;
      card.hidden = !visible;
      if (visible) visibleCount++;
    });
    if (noResults) noResults.hidden = visibleCount > 0;

    if (searchStatus) {
      if (q) {
        searchStatus.hidden = false;
        searchStatus.textContent = visibleCount + ' post' + (visibleCount === 1 ? '' : 's') + ' match "' + query.trim() + '"';
      } else {
        searchStatus.hidden = true;
      }
    }
  }

  if (isLive) {
    searchInput.addEventListener('input', function () {
      query = searchInput.value;
      applyFilters();
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (isLive) {
        query = searchInput.value;
        applyFilters();
      } else if (searchInput.value.trim()) {
        window.location.href = BLOG_URL + '?q=' + encodeURIComponent(searchInput.value.trim());
      } else {
        window.location.href = BLOG_URL;
      }
    });
  }

  calPrev.addEventListener('click', function () {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCalendar();
  });
  calNext.addEventListener('click', function () {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCalendar();
  });
  if (calClear) {
    calClear.addEventListener('click', function () {
      selectedDate = null;
      renderCalendar();
      applyFilters();
    });
  }
  if (clearFromEmpty) {
    clearFromEmpty.addEventListener('click', function () {
      selectedDate = null;
      query = '';
      searchInput.value = '';
      renderCalendar();
      applyFilters();
    });
  }

  renderCalendar();
  applyFilters();
})();

// "More stories" box at the end of every post page. Reads window.MORE_STORIES
// (blog-post-data.js, generated from blog.html by tools/more_stories.py):
// two stories on the same topic, best first, plus the newest story from
// another topic, so recent posts get seen from older ones.
(function () {
  if (location.pathname.indexOf('/work/') === -1) return;
  var main = document.querySelector('.blog-main');
  var all = window.MORE_STORIES || [];
  if (!main || !all.length || document.querySelector('.more-stories')) return;

  var here = location.pathname.split('/').pop();
  var cur = null;
  all.forEach(function (s) { if (s.url.split('/').pop() === here) cur = s; });
  var others = all.filter(function (s) { return s !== cur; });

  var picks = [];
  function add(s) { if (s && picks.indexOf(s) === -1 && picks.length < 3) picks.push(s); }
  if (cur && cur.topic) {
    others.filter(function (s) { return s.topic === cur.topic; })
      .sort(function (a, b) { return a.rank - b.rank; })
      .slice(0, 2).forEach(add);
    add(others.filter(function (s) { return s.topic !== cur.topic; })[0]);
  }
  others.forEach(add); // newest first fills any gaps
  if (!picks.length) return;

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  var cards = picks.map(function (s) {
    var href = '../' + s.url + '?ref=more-stories';
    var img = s.img
      ? '<a class="card-media" href="' + href + '" tabindex="-1" aria-hidden="true">' +
        '<img src="../' + encodeURI(s.img) + '" alt="" loading="lazy"></a>'
      : '';
    return '<article class="project-card">' + img +
      '<div class="card-body"><h3><a href="' + href + '">' + esc(s.title) + '</a></h3></div></article>';
  }).join('');

  var box = document.createElement('section');
  box.className = 'more-stories';
  box.setAttribute('aria-labelledby', 'more-stories-heading');
  box.innerHTML = '<h2 id="more-stories-heading">More stories</h2>' +
    '<div class="more-stories-grid">' + cards + '</div>' +
    '<p class="more-stories-all"><a href="../blog.html">See all stories <span aria-hidden="true">&rarr;</span></a></p>';
  var panels = main.querySelectorAll('.evidence-panel');
  var last = panels[panels.length - 1];
  if (last) last.insertAdjacentElement('afterend', box); else main.appendChild(box);
})();

// Share links on every post page: logo buttons in a panel at the top of
// the sticky sidebar (desktop), and the same logos in a row under the
// story's header (phones, where the sidebar drops below the story).
// Plain share links, no third-party scripts; each carries ?ref=share-<site>
// so GoatCounter shows which shares bring visitors back.
(function () {
  if (location.pathname.indexOf('/work/') === -1) return;
  if (document.querySelector('.share-side')) return;

  var canon = document.querySelector('link[rel="canonical"]');
  var base = (canon ? canon.href : location.origin + location.pathname).split('?')[0];
  var h1 = document.querySelector('h1');
  var title = (h1 ? h1.textContent : document.title.replace(/\s+[\u2014-]\s+Brian Bergstrom$/, '')).trim();
  function link(site) { return base + '?ref=share-' + site; }
  var enc = encodeURIComponent;

  // Brand logos: Simple Icons (CC0), in each brand's own color.
  var ICONS = {
    facebook: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#0866FF" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
    bluesky: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#1185FE" d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"/></svg>',
    linkedin: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#0A66C2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    reddit: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#FF4500" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"/></svg>',
    email: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    copy: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>',
    share: '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>'
  };

  var sites = [
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(link('facebook'))],
    ['Bluesky', 'https://bsky.app/intent/compose?text=' + enc(title + ' ' + link('bluesky'))],
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(link('linkedin'))],
    ['Reddit', 'https://www.reddit.com/submit?url=' + enc(link('reddit')) + '&title=' + enc(title)],
    ['Email', 'mailto:?subject=' + enc(title) + '&body=' + enc(title + '\n\n' + link('email'))]
  ];

  function build(cls, heading, withNative) {
    var el = document.createElement('div');
    el.className = cls;
    var h = heading + '<div class="share-side-buttons">';
    if (withNative && navigator.share) {
      h += '<button type="button" class="share-icon-btn share-native" aria-label="Share" title="Share">' + ICONS.share + '</button>';
    }
    sites.forEach(function (s) {
      var ext = s[0] !== 'Email';
      var label = ext ? 'Share on ' + s[0] + ' (opens in a new tab)' : 'Share by email';
      h += '<a class="share-icon-btn" href="' + s[1] + '" aria-label="' + label + '" title="' + s[0] + '"' +
        (ext ? ' target="_blank" rel="noopener"' : '') + '>' + ICONS[s[0].toLowerCase()] + '</a>';
    });
    h += '<button type="button" class="share-icon-btn share-copy" aria-label="Copy link" title="Copy link">' +
      ICONS.copy + '</button></div><p class="share-status share-status-side" aria-live="polite"></p>';
    el.innerHTML = h;
    var stat = el.querySelector('.share-status');
    el.querySelector('.share-copy').addEventListener('click', function () {
      var url = link('copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { stat.textContent = 'Link copied.'; },
          function () { stat.textContent = url; });
      } else { stat.textContent = url; }
    });
    var nat = el.querySelector('.share-native');
    if (nat) nat.addEventListener('click', function () {
      navigator.share({ title: title, url: link('native') }).catch(function () {});
    });
    return el;
  }

  var aside = document.querySelector('.blog-sidebar');
  if (aside) aside.insertBefore(build('sidebar-panel share-side', '<h2>Share this story</h2>', false), aside.firstChild);

  var header = document.querySelector('.project-header');
  if (header) {
    var row = build('share-top', '<span class="visually-hidden">Share this story</span>', true);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Share this story');
    header.appendChild(row);
  }
})();

// Email signup on every post page, the homepage, Blog and Start here: a
// panel under the calendar in the sticky
// sidebar (desktop), and a box at the end of the story (phones, where the
// sidebar drops below the story). Posts to Buttondown's public embed
// endpoint (no scripts loaded from them). NEWSLETTER is the Buttondown
// username; empty means nothing is shown.
(function () {
  var NEWSLETTER = 'bergstrom';
  var page = location.pathname.split('/').pop();
  var isStory = location.pathname.indexOf('/work/') !== -1;
  var isHub = ['', 'index.html', 'blog.html', 'start-here.html'].indexOf(page) !== -1;
  if (!NEWSLETTER || !(isStory || isHub)) return;
  var main = document.querySelector('.blog-main');
  if (!main || document.querySelector('.signup-box')) return;

  function form(id) {
    return '<form class="signup-form" action="https://buttondown.com/api/emails/embed-subscribe/' +
      encodeURIComponent(NEWSLETTER) + '" method="post" target="_blank">' +
      '<label class="visually-hidden" for="' + id + '">Email address</label>' +
      '<input type="email" id="' + id + '" name="email" required autocomplete="email" placeholder="you@example.com">' +
      '<input type="hidden" name="embed" value="1">' +
      '<input type="hidden" name="tag" value="site-signup">' +
      '<button type="submit" class="subscribe-btn">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>' +
      '<span>Subscribe</span><span class="subscribe-arrow" aria-hidden="true">&rarr;</span></button></form>';
  }
  var blurb = 'A short email when I publish a new map or data story about Chicago. No ads, no spam, unsubscribe anytime.';

  var aside = document.querySelector('.blog-sidebar');
  if (aside) {
    var panel = document.createElement('div');
    panel.className = 'sidebar-panel signup-side';
    panel.innerHTML = '<h2>Get new stories by email</h2><p>' + blurb + '</p>' + form('signup-email-side');
    aside.appendChild(panel);
  }

  var box = document.createElement('section');
  box.className = 'signup-box';
  box.setAttribute('aria-labelledby', 'signup-heading');
  box.innerHTML = '<h2 id="signup-heading">Get the next story by email</h2><p>' + blurb + '</p>' + form('signup-email');
  var more = document.querySelector('.more-stories');
  if (more) {
    more.insertAdjacentElement('beforebegin', box);
  } else {
    var panels = main.querySelectorAll('.evidence-panel');
    var last = panels[panels.length - 1];
    if (last) last.insertAdjacentElement('afterend', box); else main.appendChild(box);
  }
})();
