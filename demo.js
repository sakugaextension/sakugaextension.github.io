(function () {
  'use strict';

  var root = document.getElementById('try');
  if (!root || !window.fetch) return;
  root.hidden = false;
  document.querySelectorAll('[data-try]').forEach(function (el) { el.hidden = false; });

  // Demonstration without a server: searches run over a saved selection (demo-data.json, safe-rated clips only).
  var LIMIT = 24, saved = null, shuffled = [];
  function load() {
    if (!saved) saved = fetch('demo-data.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .catch(function (error) { saved = null; throw error; });
    return saved;
  }
  function words(text) { return text.toLowerCase().split(/[ ]+/).filter(Boolean); }
  // Every typed word must start one of the clip's tags.
  function find(posts, text) {
    var wanted = words(text);
    return posts.filter(function (post) {
      var tags = post.tags.split(' ');
      return wanted.every(function (word) { return tags.some(function (tag) { return tag.indexOf(word) === 0; }); });
    });
  }

  function $(selector) { return root.querySelector(selector); }
  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  var input = $('.d-input'), grid = $('.d-grid'), status = $('.d-status'), pager = $('.d-pager'), suggestions = $('.d-suggest');
  var screen = $('.d-screen'), player = $('.d-player'), toast = $('.d-toast');
  var state = { tags: '', mode: 'top', page: 1, request: 0 };
  var canHover = window.matchMedia('(hover: hover)').matches;

  var toastTimer = 0;
  function notify() {
    toast.firstChild.textContent = 'Download the extension to unlock all features.';
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 4000);
  }

  function video(src, controls) {
    var el = make('video');
    el.muted = el.loop = el.autoplay = el.playsInline = true;
    el.controls = !!controls;
    el.referrerPolicy = 'no-referrer';
    // No browser menu: download, playback speed, picture in picture and cast stay off.
    el.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
    el.disablePictureInPicture = true;
    el.disableRemotePlayback = true;
    el.addEventListener('contextmenu', function (event) { event.preventDefault(); });
    el.src = src;
    return el;
  }

  function closePlayer() {
    player.hidden = true;
    player.querySelector('.d-stage').textContent = '';
  }
  function openPlayer(post) {
    var stage = player.querySelector('.d-stage'), media;
    stage.textContent = '';
    if (post.video) media = video(post.video, true);
    else { media = make('img'); media.referrerPolicy = 'no-referrer'; media.alt = ''; media.src = post.image || post.preview; }
    stage.appendChild(media);
    player.querySelector('.d-tags').textContent = post.tags.replace(/ /g, '  ');
    player.querySelector('.d-post').href = 'https://www.sakugabooru.com/post/show/' + Number(post.id);
    player.hidden = false;
  }

  function card(post) {
    var el = make('div', 'd-card');
    var open = make('button', 'd-open');
    open.type = 'button';
    open.setAttribute('aria-label', 'Play clip ' + post.id);
    var image = make('img');
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.alt = '';
    image.src = post.preview;
    open.appendChild(image);
    open.addEventListener('click', function () { openPlayer(post); });
    var score = make('span', 'd-score', '★ ' + post.score);
    var ae = make('button', 'd-ae', 'Ae');
    ae.type = 'button';
    ae.title = 'Import into After Effects';
    ae.addEventListener('click', notify);
    el.append(open, score, ae);
    if (canHover && post.video) {
      var playing = null, wait = 0;
      el.addEventListener('mouseenter', function () {
        wait = setTimeout(function () { playing = video(post.video); open.appendChild(playing); }, 220);
      });
      el.addEventListener('mouseleave', function () {
        clearTimeout(wait);
        if (playing) { playing.removeAttribute('src'); playing.load(); playing.remove(); playing = null; }
      });
    }
    return el;
  }

  function search() {
    var request = ++state.request;
    closePlayer();
    suggestions.hidden = true;
    grid.textContent = '';
    pager.hidden = true;
    status.textContent = 'Searching...';
    root.querySelectorAll('[data-mode]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-mode') === state.mode); });
    load().then(function (file) {
      if (request !== state.request) return;
      var found = find(file.posts, state.tags);
      if (state.mode === 'random') {
        shuffled = found.map(function (post) { return [Math.random(), post]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (pair) { return pair[1]; });
        found = shuffled;
      } else found.sort(state.mode === 'top' ? function (x, y) { return y.score - x.score; } : function (x, y) { return y.id - x.id; });
      var from = (state.page - 1) * LIMIT;
      var data = { results: found.slice(from, from + LIMIT), more: found.length > from + LIMIT, total: found.length };
      data.results.forEach(function (post) { grid.appendChild(card(post)); });
      status.textContent = data.results.length ? data.total + ' clips · Page ' + state.page : 'Not in this demo. Download the extension to unlock all features.';
      pager.hidden = state.mode === 'random' || (state.page === 1 && !data.more);
      $('.d-prev').disabled = state.page === 1;
      $('.d-next').disabled = !data.more;
      $('.d-page').textContent = state.page;
      screen.scrollTop = 0;
    }).catch(function () {
      if (request === state.request) status.textContent = 'Search is not available right now. Try again in a moment.';
    });
  }
  function start(tags, mode) {
    state.tags = tags.trim().replace(/\s+/g, ' ');
    state.mode = mode;
    state.page = 1;
    search();
  }

  // Tag suggestions for the word being typed.
  var suggestTimer = 0, suggestRequest = 0;
  input.addEventListener('input', function () {
    clearTimeout(suggestTimer);
    var word = input.value.split(/\s+/).pop();
    var request = ++suggestRequest;
    if (word.length < 2) { suggestions.hidden = true; return; }
    suggestTimer = setTimeout(function () {
      load().then(function (file) {
        if (request !== suggestRequest) return;
        var typed = word.toLowerCase(), count = {};
        file.posts.forEach(function (post) {
          post.tags.split(' ').forEach(function (tag) { if (tag.indexOf(typed) === 0) count[tag] = (count[tag] || 0) + 1; });
        });
        var names = Object.keys(count).sort(function (x, y) { return count[y] - count[x]; }).slice(0, 6);
        suggestions.textContent = '';
        names.forEach(function (name) {
          var item = make('button', '', name);
          item.type = 'button';
          item.appendChild(make('small', '', String(count[name])));
          item.addEventListener('click', function () {
            var all = input.value.split(/[ ]+/);
            all[all.length - 1] = name;
            input.value = all.join(' ');
            start(input.value, 'recent');
          });
          suggestions.appendChild(item);
        });
        suggestions.hidden = !names.length;
      }).catch(function () {});
    }, 120);
  });

  $('.d-form').addEventListener('submit', function (event) {
    event.preventDefault();
    suggestRequest++;
    clearTimeout(suggestTimer);
    start(input.value, 'recent');
  });
  root.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () { start(input.value, b.getAttribute('data-mode')); });
  });
  // Anything the demo cannot do says so: locked buttons, empty parts of the panel and the right-click.
  var panel = $('.demo');
  panel.addEventListener('click', function (event) {
    if (event.target.closest('.d-toast')) return;
    if (event.target.closest('[data-locked]') || !event.target.closest('button, input, a, video')) notify();
  });
  panel.addEventListener('contextmenu', function (event) { if (!event.target.closest('input, a')) notify(); });
  $('.d-prev').addEventListener('click', function () { if (state.page > 1) { state.page--; search(); } });
  $('.d-next').addEventListener('click', function () { state.page++; search(); });
  $('.d-close').addEventListener('click', closePlayer);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') { closePlayer(); suggestions.hidden = true; } });
  document.addEventListener('click', function (event) { if (!event.target.closest('.d-search')) suggestions.hidden = true; });

  // The first search runs only when the demo comes into view.
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { observer.disconnect(); if (!state.request) search(); }
    }, { threshold: 0.2 });
    observer.observe(root);
  } else search();
})();
