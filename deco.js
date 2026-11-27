// Decoration only: background, moving tags and small effects. The page works without this file.
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function make(tag, className) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    return el;
  }

  // Behind the whole page: soft pink lights, a faint grid and rising sparks.
  var sky = make('div', 'sky');
  sky.setAttribute('aria-hidden', 'true');
  sky.append(make('i', 'glow one'), make('i', 'glow two'), make('i', 'grid'));
  var canvas = make('canvas');
  sky.appendChild(canvas);
  document.body.prepend(sky);

  var context = calm ? null : canvas.getContext('2d');
  if (context) {
    var sparks = [], width = 0, height = 0, last = 0;
    var spark = function (anywhere) {
      return { x: Math.random() * width, y: anywhere ? Math.random() * height : height + 20, speed: 14 + Math.random() * 40, length: 4 + Math.random() * 18, alpha: .1 + Math.random() * .4, pink: Math.random() < .7 };
    };
    var resize = function () {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      sparks = [];
      for (var i = 0, count = Math.round(Math.min(70, width / 18)); i < count; i++) sparks.push(spark(true));
    };
    var draw = function (now) {
      var step = Math.min((now - last) / 1000, .05);
      last = now;
      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';
      context.lineWidth = 1.5;
      sparks.forEach(function (s, i) {
        s.y -= s.speed * step; s.x += s.speed * step * .35;
        if (s.y < -30 || s.x > width + 30) sparks[i] = spark(false);
        context.strokeStyle = s.pink ? 'rgba(255,59,107,' + s.alpha + ')' : 'rgba(255,255,255,' + s.alpha * .6 + ')';
        context.beginPath(); context.moveTo(s.x, s.y); context.lineTo(s.x - s.length * .35, s.y + s.length); context.stroke();
      });
      requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  // Behind the name: a slow moving wall made of clip previews.
  var wall = document.querySelector('.wall');
  if (wall && window.fetch) {
    fetch('demo-data.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (!data) return;
      var posts = data.posts.filter(function (post) { return post.video; }).sort(function (x, y) { return y.score - x.score; });
      var columns = window.innerWidth < 700 ? 3 : 6, perColumn = 6;
      for (var c = 0; c < columns; c++) {
        var column = make('div', 'column'), track = make('div', 'track');
        track.style.animationDuration = (50 + (c % 3) * 14) + 's';
        // Two identical halves make the loop seamless.
        for (var n = 0; n < perColumn * 2; n++) {
          var post = posts[(c * perColumn + n % perColumn) % posts.length];
          if (!post) return;
          var image = make('img');
          image.alt = '';
          image.referrerPolicy = 'no-referrer';
          image.addEventListener('load', function () { this.classList.add('ready'); });
          image.src = post.preview;
          track.appendChild(image);
        }
        column.appendChild(track);
        wall.appendChild(column);
      }
    }).catch(function () {});
  }

  // Two rows of moving tags. A click searches that tag in the demo.
  var strip = document.querySelector('.tags');
  if (strip) {
    var rows = [
      ['yutaka_nakamura', 'effects', 'smears', 'fighting', 'explosions', 'liquid', 'running'],
      ['character_acting', 'hiroyuki_imaishi', 'impact_frames', 'yoshimichi_kameda', 'smoke', 'debris', 'hair']
    ];
    rows.forEach(function (names, index) {
      var row = make('div', 'row' + (index ? ' back' : '')), track = make('div', 'track');
      [false, true].forEach(function (copy) {
        var half = make('div', 'half');
        if (copy) half.setAttribute('aria-hidden', 'true');
        names.concat(names).forEach(function (name, n) {
          var button = make('button');
          button.type = 'button';
          button.textContent = '# ' + name;
          if (copy || n >= names.length) button.tabIndex = -1;
          button.addEventListener('click', function () {
            var demo = document.getElementById('try');
            if (!demo || demo.hidden) return;
            demo.querySelector('.d-input').value = name;
            demo.querySelector('.d-form').requestSubmit();
            demo.scrollIntoView();
          });
          half.appendChild(button);
        });
        track.appendChild(half);
      });
      row.appendChild(track);
      strip.appendChild(row);
    });
  }

  // Thin line at the top showing how far the page was scrolled.
  var bar = make('div', 'progress');
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  function progress() {
    var space = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (space > 0 ? Math.min(window.scrollY / space, 1) : 0) + ')';
  }
  window.addEventListener('scroll', progress, { passive: true });
  window.addEventListener('resize', progress);
  progress();

  // Tab videos lean towards the mouse.
  if (!calm && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.feature .media').forEach(function (box) {
      box.addEventListener('pointermove', function (event) {
        var area = box.getBoundingClientRect();
        box.style.setProperty('--ry', ((event.clientX - area.left) / area.width - .5) * 8 + 'deg');
        box.style.setProperty('--rx', (.5 - (event.clientY - area.top) / area.height) * 8 + 'deg');
      });
      box.addEventListener('pointerleave', function () {
        box.style.removeProperty('--rx');
        box.style.removeProperty('--ry');
      });
    });
  }
})();

// No right-click menu or dragging on the clips and tab videos. Text fields and links keep the normal menu.
['contextmenu', 'dragstart'].forEach(function (type) {
  document.addEventListener(type, function (event) {
    var target = event.target.nodeType === 1 ? event.target : event.target.parentElement;
    if (target && target.closest('.demo, .media, .wall') && !target.closest('input, a')) event.preventDefault();
  });
});
