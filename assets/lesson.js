/* ============================================================
   lesson.js —— 练习判分 + 进度落盘
   判分结果交给 App.solve()，刷新页面后能恢复「已答对」状态
   ============================================================ */
(function () {
  'use strict';

  var dec = function (s) {
    if (s == null) return '';
    try { return decodeURIComponent(s); } catch (e) { return s; }
  };
  var norm = function (s) {
    return String(s == null ? '' : s)
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(function (l) { return l.replace(/[ \t]+$/g, ''); })
      .join('\n')
      .replace(/^\n+/, '')
      .replace(/\n+$/, '');
  };

  var body = document.body;
  var lessonId = body.getAttribute('data-lesson') || 'unknown';
  var exs = Array.prototype.slice.call(document.querySelectorAll('.ex'));
  var total = exs.length;
  var localDone = 0;

  function solvedCount() {
    return window.App ? App.solvedCount(lessonId) : localDone;
  }

  function refresh() {
    var done = Math.min(solvedCount(), total);
    var pct = total ? Math.round((done / total) * 100) : 0;
    document.querySelectorAll('.js-total').forEach(function (el) { el.textContent = total; });
    document.querySelectorAll('.js-done').forEach(function (el) { el.textContent = done; });
    document.querySelectorAll('.js-bar').forEach(function (el) { el.style.width = pct + '%'; });
    document.querySelectorAll('[data-practice]').forEach(function (block) {
      var all = block.querySelectorAll('.ex').length;
      var ok = block.querySelectorAll('.ex.done').length;
      var cnt = block.querySelector('.js-practice-cnt');
      if (cnt) cnt.textContent = ok + ' / ' + all;
    });
    var fin = document.querySelector('.finish');
    if (fin) {
      if (done >= total && total > 0) fin.classList.add('show');
      else fin.classList.remove('show');
    }
    var pj = document.querySelector('[data-project-done]');
    if (pj && window.App && App.projectDone(lessonId)) {
      pj.setAttribute('disabled', 'disabled');
      pj.textContent = '项目经验已领取 ✓';
    }
  }

  function feedback(ex, kind, html) {
    var fb = ex.querySelector('.fb');
    if (!fb) return;
    fb.className = 'fb show ' + kind;
    fb.innerHTML = html;
  }

  function markDone(ex, idx) {
    if (ex.classList.contains('done')) return;
    ex.classList.add('done');
    var st = ex.querySelector('.ex-state');
    if (st) st.textContent = '✓ 完成';
    localDone++;
    if (window.App) App.solve(lessonId, idx, total);
    refresh();
  }

  /* 已答对的题恢复成「完成」外观，不重复发经验 */
  function restore(ex) {
    var type = ex.dataset.type;
    ex.classList.add('done');
    var st = ex.querySelector('.ex-state');
    if (st) st.textContent = '✓ 完成';

    if (type === 'choice') {
      Array.prototype.forEach.call(ex.querySelectorAll('.opt'), function (b) {
        b.disabled = true;
        if (b.dataset.ok === '1') b.classList.add('right');
      });
    } else if (type === 'fix') {
      var good = ex.querySelector('.goodcode');
      if (good) good.classList.add('show');
      var rv = ex.querySelector('.js-reveal');
      if (rv) { rv.disabled = true; rv.textContent = '正确写法已展开'; }
      var cb = ex.querySelector('.js-selfcheck');
      if (cb) cb.checked = true;
    } else {
      var inp = ex.querySelector('.js-input');
      var chk = ex.querySelector('.js-check');
      if (inp) {
        inp.disabled = true;
        if (inp.tagName === 'INPUT') inp.value = '（已答对）';
        else inp.value = '（已答对）';
      }
      if (chk) chk.disabled = true;
    }
    feedback(ex, 'ok', '<b>之前已答对。</b>' + dec(ex.dataset.explain));
  }

  exs.forEach(function (ex, idx) {
    if (window.App && App.isSolved(lessonId, idx)) { restore(ex); return; }
    var type = ex.dataset.type;

    if (type === 'choice') {
      var opts = Array.prototype.slice.call(ex.querySelectorAll('.opt'));
      opts.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (ex.classList.contains('done')) return;
          var ok = btn.dataset.ok === '1';
          if (ok) {
            btn.classList.add('right');
            opts.forEach(function (b) { b.disabled = true; });
            feedback(ex, 'ok', '<b>答对了。</b>' + dec(ex.dataset.explain));
            markDone(ex, idx);
          } else {
            btn.classList.add('wrong');
            btn.disabled = true;
            feedback(ex, 'bad', '<b>还不对。</b>' + dec(btn.dataset.why) + ' 再选一个。');
          }
        });
      });
      return;
    }

    if (type === 'fix') {
      var reveal = ex.querySelector('.js-reveal');
      var good = ex.querySelector('.goodcode');
      if (reveal && good) {
        reveal.addEventListener('click', function () {
          good.classList.add('show');
          reveal.disabled = true;
          reveal.textContent = '正确写法已展开';
          feedback(ex, 'ok', '<b>对照一下。</b>' + dec(ex.dataset.explain));
        });
      }
      var cb = ex.querySelector('.js-selfcheck');
      if (cb) {
        cb.addEventListener('change', function () {
          if (cb.checked) markDone(ex, idx);
        });
      }
      return;
    }

    var input = ex.querySelector('.js-input');
    var check = ex.querySelector('.js-check');
    if (!input || !check) return;

    function judge() {
      if (ex.classList.contains('done')) return;
      var val = norm(input.value);
      if (!val || val === '（已答对）') { input.focus(); return; }
      var accept = [];
      if (type === 'fill') {
        try { accept = JSON.parse(dec(ex.dataset.accept)); } catch (e) { accept = []; }
        accept = accept.map(function (a) { return norm(String(a)); });
      } else {
        accept = [norm(dec(ex.dataset.expected))];
      }
      if (accept.indexOf(val) !== -1) {
        input.disabled = true;
        check.disabled = true;
        feedback(ex, 'ok', '<b>答对了。</b>' + dec(ex.dataset.explain));
        markDone(ex, idx);
      } else {
        feedback(ex, 'bad', '<b>还不对。</b>再读一遍题干，或点下面的提示。');
        var h = ex.querySelector('.hint');
        if (h) h.classList.add('show');
        input.select();
      }
    }
    check.addEventListener('click', judge);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && input.tagName === 'INPUT') { e.preventDefault(); judge(); }
    });
  });

  var pjBtn = document.querySelector('[data-project-done]');
  if (pjBtn) {
    pjBtn.addEventListener('click', function () {
      if (!window.App) return;
      App.completeProject(lessonId);
      refresh();
    });
  }

  refresh();
})();
