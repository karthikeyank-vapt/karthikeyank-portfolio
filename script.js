/* =========================================================
   Karthikeyan K — Portfolio interactions
   Vanilla JS, no dependencies. All features degrade gracefully.
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------------------------------------------------------
     1. Header, scroll progress, active nav, back-to-top
     --------------------------------------------------------- */
  var header = $('#site-header');
  var progressBar = $('#scroll-progress');
  var backToTop = $('#back-to-top');
  var nav = $('#primary-nav');
  var navLinks = $$('#primary-nav a[href^="#"]:not(.btn)');
  var railLinks = $$('.section-rail a[href^="#"]');
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href').slice(1);
      return doc.getElementById(id);
    })
    .filter(Boolean);

  var ticking = false;

  function updateScrollUI() {
    ticking = false;
    var scrollY = window.pageYOffset || doc.documentElement.scrollTop || 0;
    var maxScroll = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
    var ratio = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 12);
    }
    if (backToTop) {
      backToTop.classList.toggle('is-visible', scrollY > 560);
      backToTop.style.setProperty('--ring', ratio.toFixed(3));
    }

    // Active nav link — section whose top has passed the header line
    var probe = scrollY + (header ? header.offsetHeight : 72) + 90;
    var currentId = '';
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) {
        currentId = sections[i].id;
      }
    }
    // Bottom of page → last nav section
    if (scrollY + window.innerHeight >= doc.documentElement.scrollHeight - 4 && sections.length) {
      currentId = sections[sections.length - 1].id;
    }
    // At the very top, no section needs to be forced active unless home exists
    navLinks.forEach(function (link) {
      var active = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    // Section rail — home is active until the first section reaches the header line
    if (railLinks.length) {
      var railId = currentId || 'home';
      railLinks.forEach(function (link) {
        var active = link.getAttribute('href') === '#' + railId;
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateScrollUI();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------------------------------------------------------
     2. Mobile navigation
     --------------------------------------------------------- */
  var menuToggle = $('#menu-toggle');

  function setMenu(open, restoreFocus) {
    if (!menuToggle || !nav) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    body.classList.toggle('nav-open', open);
    if (header) header.classList.toggle('menu-open', open);

    if (open) {
      var firstLink = nav.querySelector('a');
      if (firstLink) {
        window.setTimeout(function () { firstLink.focus(); }, 120);
      }
    } else if (restoreFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', function () {
      var isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenu(!isOpen, isOpen);
    });

    // Close when a nav link is chosen
    $$('#primary-nav a', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        if (menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, false);
      });
    });

    // Escape closes menu
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false, true);
      }
    });

    // Close if viewport grows past mobile breakpoint
    var desktopQuery = window.matchMedia('(min-width: 981px)');
    var handleDesktop = function (e) {
      if (e.matches && menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', handleDesktop);
    else if (desktopQuery.addListener) desktopQuery.addListener(handleDesktop);
  }

  /* ---------------------------------------------------------
     3. Reveal on scroll
     --------------------------------------------------------- */
  var revealItems = $$('[data-reveal]');

  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------------------------------------------------
     4. Animated stat counters
     --------------------------------------------------------- */
  var counters = $$('[data-count]');

  function formatValue(el, value) {
    var pad = parseInt(el.getAttribute('data-pad') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var str = String(value);
    if (pad > 0) {
      while (str.length < pad) str = '0' + str;
    }
    return prefix + str + suffix;
  }

  function animateCounter(el) {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;

    if (reduceMotion) {
      el.textContent = formatValue(el, target);
      return;
    }

    var duration = 1400;
    var start = null;

    function step(timestamp) {
      if (start === null) start = timestamp;
      var elapsed = timestamp - start;
      var progress = Math.min(elapsed / duration, 1);
      // easeOutCubic
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.round(target * eased);
      el.textContent = formatValue(el, current);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = formatValue(el, target);
      }
    }
    window.requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(function (el) {
      el.textContent = formatValue(el, parseFloat(el.getAttribute('data-count')));
    });
  }

  /* ---------------------------------------------------------
     5. Copy email + toast
     --------------------------------------------------------- */
  var toast = $('#toast');
  var toastTimer = null;

  function showToast(message, iconId) {
    if (!toast) return;
    var icon = iconId || 'i-check';
    toast.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + icon + '"/></svg><span></span>';
    toast.querySelector('span').textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  function legacyCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (err) { ok = false; }
    body.removeChild(area);
    return ok;
  }

  var copyBtn = $('#copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email') || 'karthikeyanvds@gmail.com';
      var label = $('#copy-email-label');
      var done = function (ok) {
        if (ok) {
          copyBtn.classList.add('is-copied');
          if (label) label.textContent = 'Copied!';
          showToast('Email copied to clipboard', 'i-check');
        } else {
          if (label) label.textContent = 'Press Ctrl+C';
          showToast('Copy failed — email: ' + email, 'i-mail');
        }
        window.setTimeout(function () {
          copyBtn.classList.remove('is-copied');
          if (label) label.textContent = 'Copy email';
        }, 2200);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(legacyCopy(email)); });
      } else {
        done(legacyCopy(email));
      }
    });
  }

  /* ---------------------------------------------------------
     6. Portrait image fallback
     --------------------------------------------------------- */
  var heroPhoto = $('#hero-photo');
  if (heroPhoto) {
    var hideBrokenPhoto = function () {
      heroPhoto.style.display = 'none';
      var card = heroPhoto.closest('.portrait-card');
      if (card) card.classList.add('img-error');
    };
    heroPhoto.addEventListener('error', hideBrokenPhoto);
    if (heroPhoto.complete && heroPhoto.naturalWidth === 0) {
      hideBrokenPhoto();
    }
  }

  /* ---------------------------------------------------------
     7. Hero spotlight + gentle 3D tilt (fine pointers only)
     --------------------------------------------------------- */
  var hero = $('#home');
  var heroArt = $('#hero-art');
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  if (hero && !reduceMotion && finePointer) {
    var heroTicking = false;
    var spotX = 78;
    var spotY = 26;
    var tiltX = 0;
    var tiltY = 0;

    var applyHero = function () {
      heroTicking = false;
      hero.style.setProperty('--spot-x', spotX.toFixed(1) + '%');
      hero.style.setProperty('--spot-y', spotY.toFixed(1) + '%');
      if (heroArt && window.innerWidth > 980) {
        heroArt.style.transform =
          'perspective(1100px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
      }
    };

    hero.addEventListener('pointermove', function (e) {
      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      spotX = ((e.clientX - rect.left) / rect.width) * 100;
      spotY = ((e.clientY - rect.top) / rect.height) * 100;
      if (heroArt && window.innerWidth > 980) {
        tiltY = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
        tiltX = -((e.clientY - rect.top) / rect.height - 0.5) * 3.6;
      }
      if (!heroTicking) {
        heroTicking = true;
        window.requestAnimationFrame(applyHero);
      }
    }, { passive: true });

    hero.addEventListener('pointerleave', function () {
      if (heroArt) heroArt.style.transform = '';
    });
  }

  /* ---------------------------------------------------------
     8. Pointer-follow glow on cards (fine pointers only)
     --------------------------------------------------------- */
  var glowCards = $$('.bento-card, .research-card, .project-card, .method-panel, .proficiency-panel, .exp-card, .certs-panel, .edu-card');

  if (finePointer && !reduceMotion && glowCards.length) {
    glowCards.forEach(function (card) {
      var glow = doc.createElement('span');
      glow.className = 'card-glow';
      glow.setAttribute('aria-hidden', 'true');
      card.appendChild(glow);
      card.classList.add('glow-card');

      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        card.style.setProperty('--mx', (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + '%');
      }, { passive: true });
    });
  }

  /* ---------------------------------------------------------
     9. Footer year (keeps copyright current)
     --------------------------------------------------------- */
  var yearEl = $('[data-current-year]');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
