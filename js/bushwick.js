/* ==========================================================================
   Bushwick Roofing: shared behaviour (every page)
   No dependencies. Each block looks for its own hooks and does nothing on
   pages without them.

     1. Desktop dropdowns      .bw-nav__link[aria-controls] (1280px and up)
     2. Drawer                 .bw-burger + #bw-drawer (below 1280px)
     3. Quote forms            form[data-bw-form] + [data-bw-form-done]
     4. FAQ, one open at once  [data-accordion] > details
     5. Hero video             .bw-hero__video (paused for reduced motion)
   ========================================================================== */
(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 80rem)');
  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var onChange = function (mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); };


  /* 1. Desktop dropdowns ---------------------------------------------------
     Click or keyboard toggles a panel; with a mouse, hovering the item opens
     it too. Escape, a click outside or tabbing out closes it. */
  (function dropdowns() {
    var triggers = $$('.bw-nav__link[aria-controls]');
    if (!triggers.length) return;

    function panelOf(trigger) { return document.getElementById(trigger.getAttribute('aria-controls')); }
    function set(trigger, open) {
      var panel = panelOf(trigger);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.hidden = !open;
    }
    function closeAll(except) { triggers.forEach(function (t) { if (t !== except) set(t, false); }); }

    triggers.forEach(function (trigger) {
      var item = trigger.closest('.bw-nav__item');
      var timer = null;
      trigger.addEventListener('click', function (event) {
        event.preventDefault();
        var open = trigger.getAttribute('aria-expanded') !== 'true';
        closeAll(trigger);
        set(trigger, open);
      });
      if (!item) return;
      item.addEventListener('mouseenter', function () {
        if (!HOVER.matches || !DESKTOP.matches) return;
        window.clearTimeout(timer);
        closeAll(trigger);
        set(trigger, true);
      });
      item.addEventListener('mouseleave', function () {
        if (!HOVER.matches || !DESKTOP.matches) return;
        timer = window.setTimeout(function () { set(trigger, false); }, 140);
      });
      item.addEventListener('focusout', function (event) {
        if (!item.contains(event.relatedTarget)) set(trigger, false);
      });
      var panel = panelOf(trigger);
      if (panel) $$('a[href]', panel).forEach(function (a) { a.addEventListener('click', function () { set(trigger, false); }); });
    });

    document.addEventListener('click', function (event) {
      if (!event.target.closest('.bw-nav__item')) closeAll();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      triggers.forEach(function (t) {
        if (t.getAttribute('aria-expanded') !== 'true') return;
        var inside = t.closest('.bw-nav__item').contains(document.activeElement);
        set(t, false);
        if (inside) t.focus();
      });
    });
    onChange(DESKTOP, function () { closeAll(); });
  }());


  /* 2. Drawer --------------------------------------------------------------
     Drops down under the header. The "Menu" bars turn into an X while it is
     open. Groups (Services, Siding, Neighborhoods) open one at a time.
     Escape, a click outside the header or any link inside closes it. */
  (function drawer() {
    var toggle = document.querySelector('.bw-burger');
    var root = document.getElementById('bw-drawer');
    if (!toggle || !root) return;
    var header = toggle.closest('.bw-header') || document.body;

    function set(open) {
      root.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function isOpen() { return !root.hidden; }

    toggle.addEventListener('click', function () { set(!isOpen()); });
    document.addEventListener('click', function (event) {
      if (isOpen() && !header.contains(event.target)) set(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) { set(false); toggle.focus(); }
    });
    $$('a[href]', root).forEach(function (link) { link.addEventListener('click', function () { set(false); }); });

    var groups = $$('.bw-drawer__link[aria-controls]', root);
    groups.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var willOpen = btn.getAttribute('aria-expanded') !== 'true';
        groups.forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          var sub = document.getElementById(other.getAttribute('aria-controls'));
          if (sub) sub.hidden = true;
        });
        if (willOpen) {
          btn.setAttribute('aria-expanded', 'true');
          var mine = document.getElementById(btn.getAttribute('aria-controls'));
          if (mine) mine.hidden = false;
        }
      });
    });

    onChange(DESKTOP, function (e) { if (e.matches) set(false); });
  }());


  /* 3. Quote forms ---------------------------------------------------------
     Every field is required. Errors appear under the field; a valid form is
     swapped for the thank-you block that sits next to it
     (form.parentElement > [data-bw-form-done]). */
  (function forms() {
    var list = $$('form[data-bw-form]');
    if (!list.length) return;

    var MESSAGES = {
      name: 'Please enter your name.',
      phone: 'Please enter your phone number.',
      phoneBad: 'Please enter a 10-digit phone number.',
      address: 'Please enter the property address.',
      email: 'Please enter your email.',
      emailBad: 'Please enter a valid email address.',
      message: 'Please tell us a little about the job.'
    };

    function problem(field) {
      var v = field.value.trim();
      if (!v) return MESSAGES[field.name] || 'Please fill in this field.';
      if (field.type === 'tel' && v.replace(/\D/g, '').length < 10) return MESSAGES.phoneBad;
      if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return MESSAGES.emailBad;
      return '';
    }
    function show(field, msg) {
      var wrap = field.closest('.bw-field');
      var err = wrap ? wrap.querySelector('.bw-field__error') : null;
      if (!err) return;
      if (!err.id) err.id = field.id + '-error';
      if (msg) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', err.id);
        err.textContent = msg;
        err.hidden = false;
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
        err.textContent = '';
        err.hidden = true;
      }
    }

    list.forEach(function (form) {
      var fields = $$('input[required], textarea[required], select[required]', form);
      var done = form.parentElement.querySelector('[data-bw-form-done]');

      fields.forEach(function (field) {
        field.addEventListener('blur', function () { if (field.value.trim()) show(field, problem(field)); });
        field.addEventListener('input', function () {
          if (field.getAttribute('aria-invalid') === 'true') show(field, problem(field));
        });
      });

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var firstBad = null;
        fields.forEach(function (field) {
          var msg = problem(field);
          show(field, msg);
          if (msg && !firstBad) firstBad = field;
        });
        if (firstBad) { firstBad.focus(); return; }
        form.hidden = true;
        if (done) { done.hidden = false; done.focus({ preventScroll: true }); }
        form.reset();
      });
    });
  }());


  /* 4. FAQ: one answer open at a time --------------------------------------
     <details name="..."> already does this in current browsers; this covers
     the rest. Opt in with data-accordion on the element holding the details. */
  (function accordions() {
    $$('[data-accordion]').forEach(function (list) {
      var items = $$('details', list);
      items.forEach(function (d) {
        d.addEventListener('toggle', function () {
          if (!d.open) return;
          items.forEach(function (other) { if (other !== d && other.open) other.open = false; });
        });
      });
    });
  }());


  /* 5. Hero video -----------------------------------------------------------
     Reduced motion: stop the video (CSS hides it and the poster shows). */
  (function heroVideo() {
    var video = document.querySelector('.bw-hero__video');
    if (!video) return;
    function apply() {
      if (REDUCE.matches) { video.removeAttribute('autoplay'); video.pause(); }
      else if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    }
    apply();
    onChange(REDUCE, apply);
  }());

}());
