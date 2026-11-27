(function () {
  'use strict';

  // The Windows button gets the installer, which fetches the newest panel by itself. The Mac link and both version
  // numbers follow the channel files the panel reads, so a new release needs no site edit.
  var channels = 'https://raw.githubusercontent.com/wrdflap21-code/Sakuga-Upadate/main/channels/';
  var releases = 'https://github.com/wrdflap21-code/Sakuga-Upadate/releases/download/';
  [['win', 'stable.json'], ['mac', 'stable-mac.json']].forEach(function (item) {
    fetch(channels + item[1]).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (!data || !data.published || String(data.downloadUrl).indexOf(releases) !== 0) return;
      if (item[0] === 'mac') document.querySelectorAll('[data-dl="mac"]').forEach(function (link) { link.href = data.downloadUrl; });
      document.querySelectorAll('[data-dl="' + item[0] + '"] .ver').forEach(function (el) { el.textContent = 'v' + data.version; });
    }).catch(function () {});
  });

  // Previews: put media/<name>.mp4 (or .gif) in the site folder and it appears in its place.
  document.querySelectorAll('[data-media]').forEach(function (box) {
    var name = box.getAttribute('data-media'), base = 'media/' + name;
    function fill(el) { box.classList.add('filled'); box.appendChild(el); }
    var video = document.createElement('video');
    video.muted = video.loop = video.autoplay = video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    video.addEventListener('loadedmetadata', function () { fill(video); video.play().catch(function () { video.controls = true; }); });
    video.addEventListener('error', function () {
      var image = new Image();
      image.alt = name === 'background' ? '' : name + ' tab';
      image.onload = function () { fill(image); };
      image.src = base + '.gif';
    });
    video.src = base + '.mp4';
  });

  // Sections fade in while scrolling.
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('shown'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
  }
})();
