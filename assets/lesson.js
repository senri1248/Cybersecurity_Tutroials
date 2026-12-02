/* 练习判分引擎：选择 / 填空 / 预测输出 / 找错
   约定：题目数据放在 data-* 上，文本用 encodeURIComponent 编码，避免转义问题 */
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

  var exs = Array.prototype.slice.call(document.querySelectorAll('.ex'));
  var done = new Set();

  function refresh() {
    var total = exs.length;
    var n = done.size;
    var pct = total ? Math.round((n / total) * 100) : 0;
    document.querySelectorAll('.js-total').forEach(function (el) { el.textContent = total; });
    document.querySelectorAll('.js-done').forEach(function (el) { el.textContent = n; });
    document.querySelectorAll('.js-bar').forEach(function (el) { el.style.width = pct + '%'; });
    document.querySelectorAll('[data-practice]').forEach(function (block) {
      var inside = block.querySelectorAll('.ex');
      var ok = block.querySelectorAll('.ex.done');
      var cnt = block.querySelector('.js-practice-cnt');
      if (cnt) cnt.textContent = ok.length + ' / ' + inside.length;
    });
    var fin = document.querySelector('.finish');
    if (fin && n === total && total > 0) fin.classList.add('show');
  }

  function markDone(ex) {
    if (ex.classList.contains('done')) return;
    ex.classList.add('done');
    var st = ex.querySelector('.ex-state');
    if (st) st.textContent = '✓ 完成';
    done.add(ex.dataset.key);
    refresh();
  }

  function feedback(ex, kind, html) {
    var fb = ex.querySelector('.fb');
    if (!fb) return;
    fb.className = 'fb show ' + (kind === 'ok' ? 'ok' : 'bad');
    fb.innerHTML = html;
  }

  function showHint(ex) {
    var h = ex.querySelector('.hint');
    if (h) h.classList.add('show');
  }

  exs.forEach(function (ex, i) {
    ex.dataset.key = 'ex' + i;
    var type = ex.dataset.type;

    /* ── 选择题 ── */
    if (type === 'choice') {
      var opts = Array.prototype.slice.call(ex.querySelectorAll('.opt'));
      opts.forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (ex.classList.contains('done')) return;
          var ok = btn.dataset.ok === '1';
          var why = dec(btn.dataset.why);
          if (ok) {
            btn.classList.add('right');
            opts.forEach(function (b) { b.disabled = true; });
            feedback(ex, 'ok', '<b>答对了。</b>' + dec(ex.dataset.explain));
            markDone(ex);
          } else {
            btn.classList.add('wrong');
            btn.disabled = true;
            feedback(ex, 'bad', '<b>还不对。</b>' + (why || '') + ' 再选一个试试。');
          }
        });
      });
      return;
    }

    /* ── 找错题 ── */
    if (type === 'fix') {
      var reveal = ex.querySelector('.js-reveal');
      var good = ex.querySelector('.goodcode');
      if (reveal && good) {
        reveal.addEventListener('click', function () {
          good.classList.add('show');
          reveal.disabled = true;
          reveal.textContent = '正确写法已展开';
          feedback(ex, 'ok', '<b>对照一下。</b>' + dec(ex.dataset.explain));
          showHint(ex);
        });
      }
      var cb = ex.querySelector('.js-selfcheck');
      if (cb) {
        cb.addEventListener('change', function () {
          if (cb.checked) { markDone(ex); } else { ex.classList.remove('done'); done.delete(ex.dataset.key); refresh(); }
        });
      }
      return;
    }

    /* ── 填空 / 预测输出 ── */
    var input = ex.querySelector('.js-input');
    var check = ex.querySelector('.js-check');
    if (!input || !check) return;

    function judge() {
      if (ex.classList.contains('done')) return;
      var val = norm(input.value);
      if (!val) { input.focus(); return; }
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
        markDone(ex);
      } else {
        feedback(ex, 'bad', '<b>还不对。</b>再读一遍题干，或者点下面的提示。');
        showHint(ex);
        input.select();
      }
    }

    check.addEventListener('click', judge);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); judge(); }
    });
  });

  refresh();
})();
