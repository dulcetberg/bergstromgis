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

// "Share this story" row at the end of every post page, just above
// "More stories". Plain share links (no third-party scripts or trackers);
// each link carries ?ref=share-<site> so GoatCounter shows which shares
// bring visitors back.
(function () {
  if (location.pathname.indexOf('/work/') === -1) return;
  var main = document.querySelector('.blog-main');
  if (!main || document.querySelector('.share-story')) return;

  var canon = document.querySelector('link[rel="canonical"]');
  var base = (canon ? canon.href : location.origin + location.pathname).split('?')[0];
  var h1 = document.querySelector('h1');
  var title = (h1 ? h1.textContent : document.title.replace(/\s+[—-]\s+Brian Bergstrom$/, '')).trim();
  function link(site) { return base + '?ref=share-' + site; }
  var enc = encodeURIComponent;

  var sites = [
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(link('facebook'))],
    ['Bluesky', 'https://bsky.app/intent/compose?text=' + enc(title + ' ' + link('bluesky'))],
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(link('linkedin'))],
    ['Reddit', 'https://www.reddit.com/submit?url=' + enc(link('reddit')) + '&title=' + enc(title)],
    ['Email', 'mailto:?subject=' + enc(title) + '&body=' + enc(title + '\n\n' + link('email'))]
  ];

  var box = document.createElement('section');
  box.className = 'share-story';
  box.setAttribute('aria-labelledby', 'share-story-heading');
  var html = '<h2 id="share-story-heading">Share this story</h2><div class="share-buttons">';
  if (navigator.share) {
    html += '<button type="button" class="share-btn share-native">Share&hellip;</button>';
  }
  sites.forEach(function (s) {
    var ext = s[0] !== 'Email';
    html += '<a class="share-btn" href="' + s[1] + '"' +
      (ext ? ' target="_blank" rel="noopener"' : '') + '>' + s[0] +
      (ext ? ' <span class="visually-hidden">(opens in a new tab)</span>' : '') + '</a>';
  });
  html += '<button type="button" class="share-btn share-copy">Copy link</button>' +
    '</div><p class="share-status" aria-live="polite"></p>';
  box.innerHTML = html;

  var status = box.querySelector('.share-status');
  box.querySelector('.share-copy').addEventListener('click', function () {
    var url = link('copy');
    function done() { status.textContent = 'Link copied.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { status.textContent = url; });
    } else {
      status.textContent = url;
    }
  });
  var nat = box.querySelector('.share-native');
  if (nat) nat.addEventListener('click', function () {
    navigator.share({ title: title, url: link('native') }).catch(function () {});
  });

  var more = document.querySelector('.more-stories');
  if (more) {
    more.insertAdjacentElement('beforebegin', box);
  } else {
    var panels = main.querySelectorAll('.evidence-panel');
    var last = panels[panels.length - 1];
    if (last) last.insertAdjacentElement('afterend', box); else main.appendChild(box);
  }
})();
