/* =====================================================================
 * 모두의 학급 관계망 · 모바일 보조 스크립트 (모든 화면 공통)
 * ---------------------------------------------------------------------
 * 1) 표 → 카드: <table class="m-cards"> 의 각 칸에 머리글 이름(data-label)을
 *    붙입니다. 표 내용이 나중에 다시 그려져도 자동으로 다시 붙입니다.
 * 2) 상단 바: <header data-sticky-tabs> 는 스크롤하면 위쪽 줄은 사라지고
 *    탭 줄(.m-tabs)만 화면 위에 남도록 top 값을 계산합니다.
 * 3) 탭 줄: 누른 탭이 가운데로 오도록 가로 스크롤합니다.
 * 4) MODU_MOBILE.isPhone() / revealOnPhone(el): 다른 스크립트에서 사용.
 * 서버 호출이나 데이터 변경은 하지 않습니다.
 * ===================================================================== */
(function () {
  'use strict';

  var PHONE_QUERY = window.matchMedia('(max-width: 639px)');

  function isPhone() { return PHONE_QUERY.matches; }

  /* ---------- 1. 표 → 카드 라벨 ---------- */
  function labelTable(table) {
    var heads = table.querySelectorAll('thead th');
    if (!heads.length) return;
    var names = Array.prototype.map.call(heads, function (th) {
      return (th.textContent || '').replace(/\s+/g, ' ').trim();
    });
    var rows = table.querySelectorAll('tbody tr');
    Array.prototype.forEach.call(rows, function (tr) {
      var col = 0;
      Array.prototype.forEach.call(tr.children, function (td) {
        var span = parseInt(td.getAttribute('colspan') || '1', 10) || 1;
        if (span === 1 && names[col] && !td.hasAttribute('data-label')) {
          td.setAttribute('data-label', names[col]);
        }
        col += span;
      });
    });
  }

  function watchTables() {
    var tables = document.querySelectorAll('table.m-cards');
    Array.prototype.forEach.call(tables, function (table) {
      labelTable(table);
      var body = table.tBodies[0];
      if (!body || !window.MutationObserver) return;
      new MutationObserver(function () { labelTable(table); })
        .observe(body, { childList: true, subtree: true });
    });
  }

  /* ---------- 2. 탭만 남기는 상단 고정 ---------- */
  function fitStickyHeader() {
    var header = document.querySelector('header[data-sticky-tabs]');
    if (!header) return;
    var tabs = header.querySelector('.m-tabs');
    if (!isPhone() || !tabs) { header.style.top = ''; return; }
    var hidePart = header.offsetHeight - tabs.offsetHeight;
    header.style.top = (hidePart > 0 ? -hidePart : 0) + 'px';
  }

  /* ---------- 3. 누른 탭을 가운데로 ---------- */
  function centerActiveTab(btn) {
    var bar = btn && btn.closest('.m-tabs, .m-scroll-x');
    if (!bar) return;
    var left = btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2;
    try { bar.scrollTo({ left: left, behavior: 'smooth' }); } catch (e) { bar.scrollLeft = left; }
  }

  function wireTabs() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest && ev.target.closest('.m-tabs .tab-btn, .m-filters > button');
      if (btn) setTimeout(function () { centerActiveTab(btn); }, 30);
    });
  }

  /* ---------- 4. 휴대폰이면 요소가 보이도록 스크롤 ---------- */
  function revealOnPhone(el) {
    if (!el || !isPhone()) return;
    var r = el.getBoundingClientRect();
    var fullyVisible = r.top >= 0 && r.top < window.innerHeight * 0.6;
    if (!fullyVisible) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function init() {
    watchTables();
    wireTabs();
    fitStickyHeader();
    window.addEventListener('resize', fitStickyHeader);
    window.addEventListener('orientationchange', function () { setTimeout(fitStickyHeader, 200); });
    if (PHONE_QUERY.addEventListener) PHONE_QUERY.addEventListener('change', fitStickyHeader);
    // 학급 이름 등 상단 글자가 바뀌어 높이가 달라질 때 다시 계산
    var header = document.querySelector('header[data-sticky-tabs]');
    if (header && window.ResizeObserver) new ResizeObserver(fitStickyHeader).observe(header);
  }

  window.MODU_MOBILE = { isPhone: isPhone, revealOnPhone: revealOnPhone, refit: fitStickyHeader };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
