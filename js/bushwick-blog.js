/* Bushwick Roofing: blog.html topic filter + pager. Loads after js/bushwick.js.
   - Exactly six posts a page, on every screen size (phones get the pager, not a
     swipe row).
   - "All articles": page 1 is the featured (newest) post + 5 grid cards; pages
     2+ are 6 grid cards. The "Ask the team" card closes the last page when
     there is room, otherwise it sits below the pager, so no page goes over 6.
   - A topic: the featured slot hides and every matching post goes through the
     pager, 6 a page, the featured one included.
   - Changing the topic resets to page 1. Changing the page scrolls back to the
     top of the list. The pager hides when everything fits on one page.
   - Without JS every post shows and the pager stays hidden. */
(function () {
  'use strict';
  var PER_PAGE = 6;
  var grid = document.querySelector('[data-bw-blog-grid]');
  if (!grid) return;

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var chips = $$('.bw-bl-chip[data-filter]');
  var cards = $$('.bw-bl-card', grid);
  var askCard = grid.querySelector('[data-ask]');
  var featured = document.querySelector('[data-bw-blog-featured]');
  var count = document.querySelector('[data-bw-blog-count]');
  var pager = document.querySelector('[data-bw-blog-pager]');
  var after = document.querySelector('[data-bw-blog-after]');
  var list = document.getElementById('articles');
  var heading = document.getElementById('bw-bl-articles-title');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topic = 'all';
  var page = 1;

  function isPost(card) {
    if (card.hasAttribute('data-ask')) return false;
    if (card.hasAttribute('data-featured')) return topic !== 'all' && card.getAttribute('data-topic') === topic;
    return topic === 'all' || card.getAttribute('data-topic') === topic;
  }

  /* Page numbers to show: all of them up to 5 pages, otherwise
     1 … (current - 1) current (current + 1) … last. */
  function pageItems(pages) {
    var items = [];
    if (pages <= 5) { for (var i = 1; i <= pages; i++) items.push(i); return items; }
    var keep = [1, page - 1, page, page + 1, pages].filter(function (n, idx, arr) { return n >= 1 && n <= pages && arr.indexOf(n) === idx; }).sort(function (a, b) { return a - b; });
    keep.forEach(function (n, idx) {
      if (idx && n - keep[idx - 1] > 1) items.push('gap');
      items.push(n);
    });
    return items;
  }

  function renderPager(pages) {
    if (!pager) return;
    pager.hidden = pages < 2;
    if (pages < 2) { pager.innerHTML = ''; return; }
    var html = '<button class="bw-bl-pager__btn bw-bl-pager__step" type="button" data-page="prev" aria-label="Previous page"' + (page === 1 ? ' disabled' : '') + '><span aria-hidden="true">&lsaquo;</span><span class="bw-bl-pager__word">Prev</span></button>';
    html += '<ol class="bw-bl-pager__list">';
    pageItems(pages).forEach(function (n) {
      if (n === 'gap') { html += '<li class="bw-bl-pager__gap" aria-hidden="true">&hellip;</li>'; return; }
      var near = pages > 5 && n !== 1 && n !== pages && n !== page ? ' bw-bl-pager__btn--near' : '';
      html += '<li><button class="bw-bl-pager__btn' + near + '" type="button" data-page="' + n + '" aria-label="Page ' + n + '"' + (n === page ? ' aria-current="page"' : '') + '>' + n + '</button></li>';
    });
    html += '</ol>';
    html += '<button class="bw-bl-pager__btn bw-bl-pager__step" type="button" data-page="next" aria-label="Next page"' + (page === pages ? ' disabled' : '') + '><span class="bw-bl-pager__word">Next</span><span aria-hidden="true">&rsaquo;</span></button>';
    html += '<p class="bw-sr" aria-live="polite">Page ' + page + ' of ' + pages + '</p>';
    pager.innerHTML = html;
  }

  function render() {
    var all = topic === 'all';
    var posts = cards.filter(isPost);
    // Under "All" the featured post takes one of page 1's six places.
    var firstSlots = all && featured ? PER_PAGE - 1 : PER_PAGE;
    var pages = posts.length <= firstSlots ? 1 : 1 + Math.ceil((posts.length - firstSlots) / PER_PAGE);
    if (page > pages) page = pages;
    var start = page === 1 ? 0 : firstSlots + (page - 2) * PER_PAGE;
    var onPage = posts.slice(start, start + (page === 1 ? firstSlots : PER_PAGE));

    cards.forEach(function (card) { card.hidden = onPage.indexOf(card) === -1; });
    if (featured) featured.hidden = !(all && page === 1);

    // "Ask the team": last page of "All" only, never as a seventh item.
    var showAsk = all && page === pages;
    var itemsOnPage = onPage.length + (all && page === 1 && featured ? 1 : 0);
    var askBelow = showAsk && itemsOnPage >= PER_PAGE && after;
    if (askCard) {
      askCard.hidden = !showAsk;
      if (askBelow && askCard.parentNode !== after) after.appendChild(askCard);
      else if (!askBelow && askCard.parentNode !== grid) grid.appendChild(askCard);
    }
    if (after) after.hidden = !askBelow;
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === topic)); });

    var total = posts.length + (all && featured ? 1 : 0);
    if (count) count.textContent = 'Showing ' + total + (total === 1 ? ' article' : ' articles');
    renderPager(pages);
  }

  function toListTop() {
    if (!list) return;
    list.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      topic = chip.getAttribute('data-filter');
      page = 1;
      render();
    });
  });

  if (pager) {
    pager.addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-page]');
      if (!btn || btn.disabled || btn.getAttribute('aria-current') === 'page') return;
      var v = btn.getAttribute('data-page');
      page = v === 'prev' ? page - 1 : v === 'next' ? page + 1 : parseInt(v, 10);
      render();
      toListTop();
    });
  }

  render();
})();
