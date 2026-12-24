(function () {
  'use strict';

  // Download clicks, counted by button (the versions in its menu included).
  var names = { win: 'Download: Windows', old: 'Download: After Effects 2018 to 2020', mac: 'Download: Mac' };
  document.addEventListener('click', function (event) {
    var split = event.target.closest('.split a') && event.target.closest('.split'), button = split && split.querySelector('[data-dl]');
    if (!button || !window.goatcounter || !window.goatcounter.count) return;
    var key = button.getAttribute('data-dl');
    window.goatcounter.count({ path: 'download-' + key, title: names[key], event: true });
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
