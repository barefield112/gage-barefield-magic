/* ---------------------------------------------
   Gage Barefield — Site Interactions
   All scroll/reveal/nav animation logic lives here
   so every page behaves identically.
--------------------------------------------- */

(function () {
  'use strict';

  /* Fade-up reveal on scroll */
  function initFadeUp() {
    var targets = document.querySelectorAll('.fade-up, .reel__stack');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
    );

    targets.forEach(function (el) { observer.observe(el); });
  }

  /* Floating nav: darkens once the page scrolls, tucks away while
     scrolling down and slides back the moment you scroll up */
  function initNavScrollState() {
    var nav = document.getElementById('site-nav');
    if (!nav) return;

    var lastY = window.scrollY;
    var ticking = false;

    function menuOpen() {
      return nav.querySelector('.site-nav__mobile.is-open, .site-nav__dropdown.is-open');
    }

    function update() {
      var y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 8);

      if (y > 240 && y > lastY + 4 && !menuOpen()) {
        nav.classList.add('is-hidden');
      } else if (y < lastY - 4 || y <= 240) {
        nav.classList.remove('is-hidden');
      }

      lastY = y;
      ticking = false;
    }

    update();
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });

    nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });
  }

  /* Mobile menu toggle */
  function initMobileNav() {
    var toggle = document.getElementById('navToggle');
    var mobile = document.getElementById('navMobile');
    if (!toggle || !mobile) return;

    toggle.addEventListener('click', function () {
      var isOpen = mobile.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    mobile.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobile.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* Dropdown menu also opens on tap for touch devices without hover */
  function initDropdown() {
    var dropdown = document.querySelector('.site-nav__dropdown');
    if (!dropdown) return;
    var trigger = dropdown.querySelector('.site-nav__link--dropdown');
    if (!trigger) return;

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      var isOpen = dropdown.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });

    function close() {
      dropdown.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
    }

    document.addEventListener('click', function (e) {
      if (!dropdown.contains(e.target)) close();
    });

    /* With a mouse, leaving the menu closes it even if it was opened by a click */
    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    if (canHover) dropdown.addEventListener('mouseleave', close);
  }

  /* Reviews slider: arrows step through the quotes; it also advances on
     its own when the progress line fills (paused on hover/focus, off
     for reduced motion) */
  function initReviews() {
    document.querySelectorAll('.reviews').forEach(function (section) {
      var slides = section.querySelectorAll('.review');
      var current = section.querySelector('[data-reviews-current]');
      var bar = section.querySelector('.reviews__bar-fill');
      if (slides.length < 2) return;

      var index = 0;
      var auto = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var started = false;

      function restartBar() {
        if (!bar || !auto || !started) return;
        bar.classList.remove('is-running');
        void bar.offsetWidth; // restart the CSS animation
        bar.classList.add('is-running');
      }

      function show(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (s, n) {
          var on = n === index;
          s.classList.toggle('is-active', on);
          s.setAttribute('aria-hidden', on ? 'false' : 'true');
        });
        if (current) current.textContent = String(index + 1).padStart(2, '0');
        restartBar();
      }

      section.querySelector('[data-reviews-prev]').addEventListener('click', function () { show(index - 1); });
      section.querySelector('[data-reviews-next]').addEventListener('click', function () { show(index + 1); });

      if (bar) {
        bar.addEventListener('animationend', function () { show(index + 1); });
      }

      // Only start the timer once the section is on screen
      if (auto && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) {
            started = true;
            restartBar();
            io.disconnect();
          }
        }, { threshold: 0.4 });
        io.observe(section);
      }
    });
  }

  /* Full-screen photo viewer for [data-lightbox] links. Photos in the
     same [data-gallery] group can be stepped through with the arrows,
     arrow keys or a swipe; Esc or a click on the backdrop closes it.
     Without JS the links just open the image. */
  function initLightbox() {
    var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
    if (!links.length) return;

    var arrowPath = function (d) {
      return '<svg width="18" height="12" viewBox="0 0 14 10" fill="none" aria-hidden="true"><path d="' + d + '" stroke="currentColor" stroke-width="1.4"/></svg>';
    };

    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML =
      '<button type="button" class="lightbox__btn lightbox__close" aria-label="Close">' +
        '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="1.5"/></svg></button>' +
      '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Previous photo">' + arrowPath('M5.5 1L1 5l4.5 4M1 5h12') + '</button>' +
      '<img class="lightbox__img" alt="" />' +
      '<button type="button" class="lightbox__btn lightbox__next" aria-label="Next photo">' + arrowPath('M8.5 1l4.5 4-4.5 4M13 5H1') + '</button>' +
      '<p class="lightbox__caption" aria-live="polite"><span class="lightbox__count"></span><span class="lightbox__text"></span></p>';
    document.body.appendChild(box);

    var img = box.querySelector('.lightbox__img');
    var count = box.querySelector('.lightbox__count');
    var text = box.querySelector('.lightbox__text');
    var prevBtn = box.querySelector('.lightbox__prev');
    var nextBtn = box.querySelector('.lightbox__next');
    var group = [];
    var index = 0;
    var opener = null;

    function show(i) {
      index = (i + group.length) % group.length;
      var link = group[index];
      var thumb = link.querySelector('img');
      img.classList.add('is-loading');
      img.onload = function () { img.classList.remove('is-loading'); };
      img.src = link.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      text.textContent = thumb ? thumb.alt : '';
      count.textContent = group.length > 1 ? (index + 1) + ' / ' + group.length : '';
      prevBtn.hidden = nextBtn.hidden = group.length < 2;
    }

    function open(link) {
      var scope = link.closest('[data-gallery]');
      group = scope ? Array.prototype.slice.call(scope.querySelectorAll('[data-lightbox]')) : [link];
      opener = link;
      show(group.indexOf(link));
      box.classList.add('is-open');
      document.body.classList.add('has-lightbox');
      box.querySelector('.lightbox__close').focus();
    }

    function close() {
      box.classList.remove('is-open');
      document.body.classList.remove('has-lightbox');
      if (opener) opener.focus();
    }

    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        open(link);
      });
    });

    box.addEventListener('click', function (e) {
      if (e.target === box) close();
    });
    box.querySelector('.lightbox__close').addEventListener('click', close);
    prevBtn.addEventListener('click', function () { show(index - 1); });
    nextBtn.addEventListener('click', function () { show(index + 1); });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
      // Keep Tab inside the viewer
      if (e.key === 'Tab') {
        var f = Array.prototype.filter.call(box.querySelectorAll('button'), function (b) { return !b.hidden; });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // Swipe on touch screens
    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* Why Gage panels: whichever panel is hovered, focused or tapped opens
     and stays open until another one is picked */
  function initPanels() {
    document.querySelectorAll('[data-panels]').forEach(function (group) {
      var panels = group.querySelectorAll('.feature-panel');

      function activate(panel) {
        panels.forEach(function (p) { p.classList.toggle('is-active', p === panel); });
      }

      panels.forEach(function (panel) {
        panel.addEventListener('mouseenter', function () { activate(panel); });
        panel.addEventListener('focus', function () { activate(panel); });
        panel.addEventListener('click', function () { activate(panel); });
      });
    });
  }

  /* Buttons fill outward from wherever the cursor enters, via
     --fill-x/--fill-y read by the ::before circle in styles.css */
  function initButtonFill() {
    var targets = document.querySelectorAll('.btn, .site-nav__cta');
    if (!targets.length) return;

    targets.forEach(function (el) {
      el.addEventListener('mouseenter', function (e) {
        var rect = el.getBoundingClientRect();
        el.style.setProperty('--fill-x', (e.clientX - rect.left) + 'px');
        el.style.setProperty('--fill-y', (e.clientY - rect.top) + 'px');
      });

      el.addEventListener('focus', function () {
        if (el.style.getPropertyValue('--fill-x')) return;
        el.style.setProperty('--fill-x', '50%');
        el.style.setProperty('--fill-y', '50%');
      });
    });
  }

  /* Hero heading swipes up through each event type — a masked window with
     a stacked track of words that slides on an interval. The first word is
     duplicated at the end of the track so the loop back to the top can
     swipe smoothly instead of jumping. */
  function initHeroSwipe() {
    var track = document.querySelector('[data-swipe]');
    if (!track) return;

    var words = track.querySelectorAll('.hero__cycle-word');
    if (words.length < 2) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      track.style.transition = 'none';
      return;
    }

    var HOLD_MS = 2600;
    var SWIPE_MS = 900;

    var clone = words[0].cloneNode(true);
    track.appendChild(clone);

    var index = 0;
    var total = words.length;

    function goToNext() {
      index++;
      /* 1.2em per step must match .hero__cycle-word's height in styles.css */
      track.style.transform = 'translateY(-' + (index * 1.2) + 'em)';

      if (index === total) {
        setTimeout(function () {
          track.style.transition = 'none';
          track.style.transform = 'translateY(0)';
          track.offsetHeight; /* force reflow before restoring the transition */
          track.style.transition = '';
          index = 0;
        }, SWIPE_MS);
      }
    }

    setInterval(goToNext, HOLD_MS);
  }

  /* Reusable scroll parallax — drifts any [data-parallax] element a few
     px as the page scrolls, e.g. the hero slideshow's .hero__slide
     layers (see the "Parallax utility" section in styles.css for the
     markup/CSS contract). Add data-parallax to any similarly-buffered
     element to reuse it elsewhere; tune with data-parallax-speed (0–1,
     default 0.15) and data-parallax-max (px, default 24). */
  function initParallax() {
    var els = document.querySelectorAll('[data-parallax]');
    if (!els.length) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    /* Off on phones and touch screens: the effect is barely visible
       there and the per-frame transforms make scrolling choppy */
    if (window.matchMedia && window.matchMedia('(hover: none), (max-width: 900px)').matches) {
      return;
    }

    var items = [];

    function measure() {
      /* Reset first so a prior scroll-driven transform doesn't get
         baked into the measured position (getBoundingClientRect
         reflects transforms, and transforms would otherwise compound
         on every remeasure). */
      els.forEach(function (el) { el.style.transform = 'none'; });

      items = Array.prototype.map.call(els, function (el) {
        var rect = el.getBoundingClientRect();
        return {
          el: el,
          speed: parseFloat(el.getAttribute('data-parallax-speed')) || 0.15,
          max: parseFloat(el.getAttribute('data-parallax-max')) || 24,
          baseTop: rect.top + window.scrollY
        };
      });

      update();
    }

    var ticking = false;

    function update() {
      var scrollY = window.scrollY;

      items.forEach(function (item) {
        var currentTop = item.baseTop - scrollY;
        var offset = Math.max(-item.max, Math.min(item.max, -currentTop * item.speed));
        item.el.style.transform = 'translate3d(0, ' + offset.toFixed(1) + 'px, 0)';
      });

      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    /* Only re-measure when the width changes, not when a mobile
       browser's address bar slides in or out */
    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      measure();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initFadeUp();
    initNavScrollState();
    initMobileNav();
    initDropdown();
    initReviews();
    initLightbox();
    initPanels();
    initButtonFill();
    initHeroSwipe();
    initParallax();
  });
})();
