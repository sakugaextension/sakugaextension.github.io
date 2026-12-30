// Windows and Mac versions (the arrow beside the download button) and the update notes box.
// Both come from the published GitHub releases, so a new release shows up without editing the site.
(function () {
  'use strict';
  if (!window.fetch) return;
  var live = 'https://api.github.com/repos/wrdflap21-code/Sakuga-Upadate/releases?per_page=100';
  var official = 'https://github.com/wrdflap21-code/Sakuga-Upadate/releases/download/';

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function list(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (data) {
      var releases = data.filter(function (r) { return !r.draft && !r.prerelease && /^v\d+\.\d+\.\d+$/.test(r.tag_name); }).map(function (r) {
        var version = r.tag_name.slice(1);
        var zip = r.assets.filter(function (a) { return a.name === 'Sakugaloader-v' + version + '.zip' && String(a.browser_download_url).indexOf(official) === 0; })[0];
        function asset(pattern) {
          var found = r.assets.filter(function (a) { return pattern.test(a.name) && String(a.browser_download_url).indexOf(official) === 0; })[0];
          return found ? found.browser_download_url : '';
        }
        return { version: version, date: new Date(r.published_at), body: String(r.body || ''), windows: zip ? zip.browser_download_url : '',
          old: asset(/^Sakugaloader-AE2018-v[\d.]+\.zip$/), mac: asset(/^Sakugaloader-Mac-v[\d.]+\.zip$/), macInstaller: asset(/^Sakugaloader-Mac-[\d.]+\.pkg$/) || asset(/^Sakugaloader-Mac-installer\.zip$/) };
      });
      releases.sort(function (a, b) {
        var x = a.version.split('.'), y = b.version.split('.');
        return (y[0] - x[0]) || (y[1] - x[1]) || (y[2] - x[2]);
      });
      if (!releases.length) throw new Error();
      return releases;
    });
  }
  function day(date) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // **bold** and `code` inside a line, always as text nodes.
  function inline(el, text) {
    text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(function (part) {
      if (/^\*\*.+\*\*$/.test(part)) el.appendChild(make('b', '', part.slice(2, -2)));
      else if (/^`.+`$/.test(part)) el.appendChild(make('code', '', part.slice(1, -1)));
      else if (part) el.appendChild(document.createTextNode(part));
    });
  }
  // Headings, bullets and plain lines. Install instructions and checksums stay on GitHub.
  function notes(body) {
    var box = make('div'), items = null, skipping = false;
    body.split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      var heading = line.match(/^#{1,6}\s+(.*)$/) || line.match(/^\*\*([^*]+)\*\*$/);
      if (heading) {
        items = null;
        skipping = /^install/i.test(heading[1]);
        if (!skipping && !/^Sakugaloader v?\d/i.test(heading[1])) box.appendChild(make('h4', '', heading[1]));
        return;
      }
      if (skipping || /SHA256.*[0-9a-f]{64}|^Installation:/i.test(line)) return;
      if (/^[-*]\s+/.test(line)) {
        if (!items) { items = make('ul'); box.appendChild(items); }
        var item = make('li');
        inline(item, line.replace(/^[-*]\s+/, ''));
        items.appendChild(item);
        return;
      }
      items = null;
      var text = make('p');
      inline(text, line);
      box.appendChild(text);
    });
    if (!box.firstChild) box.appendChild(make('p', '', 'No notes for this version.'));
    return box;
  }

  function updateNotes(releases) {
    var section = document.getElementById('updates');
    if (!section) return;
    var tabs = section.querySelector('.log-versions'), body = section.querySelector('.log-body');
    function show(release, button) {
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      body.textContent = '';
      var title = make('h3', '', 'Sakugaloader v' + release.version);
      if (release === releases[0]) title.appendChild(make('span', 'tag', 'Latest'));
      body.append(title, make('p', 'date', day(release.date)), notes(release.body));
      body.scrollTop = 0;
    }
    releases.forEach(function (release, index) {
      var button = make('button', '', 'v' + release.version);
      button.type = 'button';
      button.addEventListener('click', function () { show(release, button); });
      tabs.appendChild(button);
      if (!index) show(release, button);
    });
    section.hidden = false;
    document.querySelectorAll('[data-updates]').forEach(function (el) { el.hidden = false; });
  }

  function row(href, name, detail, recommended) {
    var link = make('a', recommended ? 'recommended' : '');
    link.href = href;
    link.append(make('strong', '', name), make('small', '', detail));
    if (recommended) link.appendChild(make('span', 'tag', 'Recommended'));
    return link;
  }
  // Each button offers the recommended download first, then the other and older ones.
  function versionMenus(releases) {
    document.querySelectorAll('.split').forEach(function (split) {
      var main = split.querySelector('[data-dl]'), arrow = split.querySelector('.dl-more'), menu = split.querySelector('.dl-menu');
      var rows = [];
      if (main.getAttribute('data-dl') === 'win') {
        main.querySelector('.ver').textContent = 'v' + releases[0].version;
        rows.push(row(main.href, 'v' + releases[0].version, 'Latest · Installer', true));
        // From 4.3.6 on the Windows ZIP has no installer inside: it is only for updates.
        var older = releases.slice(1).filter(function (r) { return r.windows && r.version.localeCompare('4.3.6', 'en', { numeric: true }) < 0; });
        if (older.length) rows.push(make('p', '', 'Older versions (ZIP)'));
        older.forEach(function (r) { rows.push(row(r.windows, 'v' + r.version, day(r.date))); });
      } else if (main.getAttribute('data-dl') === 'old') {
        // The same installer: it picks the version for After Effects 2018-2020 by itself.
        var olds = releases.filter(function (r) { return r.old; });
        if (!olds.length) return;
        main.querySelector('.ver').textContent = 'v' + olds[0].version;
        rows.push(row(main.href, 'v' + olds[0].version, 'Latest · Installer', true));
        olds.forEach(function (r) { rows.push(row(r.old, 'v' + r.version, 'ZIP')); });
      } else {
        // The Mac installer is attached a little after a release: until then the previous version stays.
        var macs = releases.filter(function (r, i) { return r.mac && (i || r.macInstaller); }), latest = macs[0];
        if (!latest) return;
        var best = latest.macInstaller || latest.mac, kind = latest.macInstaller ? 'Installer' : 'ZIP';
        main.href = best;
        main.querySelector('small').lastChild.textContent = ' · ' + kind;
        main.querySelector('.ver').textContent = 'v' + latest.version;
        rows.push(row(best, 'v' + latest.version, 'Latest · ' + kind, true));
        if (latest.macInstaller) rows.push(row(latest.mac, 'v' + latest.version, 'ZIP'));
        if (macs.length > 1) rows.push(make('p', '', 'Older versions (ZIP)'));
        macs.slice(1).forEach(function (r) { rows.push(row(r.mac, 'v' + r.version, day(r.date))); });
      }
      rows.forEach(function (el) { menu.appendChild(el); });
      arrow.addEventListener('click', function () {
        var open = menu.hidden;
        closeMenus();
        menu.hidden = !open;
        arrow.setAttribute('aria-expanded', String(open));
      });
      split.classList.add('ready');
      arrow.hidden = false;
    });
  }
  function closeMenus() {
    document.querySelectorAll('.dl-menu').forEach(function (menu) { menu.hidden = true; });
    document.querySelectorAll('.dl-more').forEach(function (arrow) { arrow.setAttribute('aria-expanded', 'false'); });
  }
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.split') || event.target.closest('.dl-menu a')) closeMenus();
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeMenus(); });

  list(live).catch(function () { return list('releases.json'); }).then(function (releases) {
    versionMenus(releases);
    updateNotes(releases);
  }).catch(function () {});
})();
