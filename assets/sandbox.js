/* ============================================================
   sandbox.js —— 课程里的「动手试」练习台
   本地 Skulpt（Python 3 子集）执行，无需服务器、离线可用。
   约定：
     <div class="sandbox" data-sandbox data-expect="期望输出">
       …标题与任务说明（HTML）…
       <textarea class="sb-code">起始代码</textarea>
     </div>
   会补上「运行 / 还原 / 状态 / 输出」并记忆每人每题的代码。
   ============================================================ */
(function () {
  'use strict';
  var STORE = 'pystart.sandbox.v1';
  var write = function () {};
  var configured = false;

  function configuredOk() { return !!window.Sk; }

  function ensureConfigured() {
    if (configured || !configuredOk()) return;
    Sk.configure({
      output: function (t) { write(t); },
      read: function (x) {
        if (!Sk.builtinFiles || !Sk.builtinFiles['files'] || Sk.builtinFiles['files'][x] === undefined) {
          throw new Error("找不到内置模块：" + x);
        }
        return Sk.builtinFiles['files'][x];
      },
      __future__: Sk.python3,
      execLimit: 8000
    });
    configured = true;
  }

  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/\r/g, '')
      .replace(/[ \t]+$/gm, '')
      .replace(/\n{2,}/g, '\n')
      .trim();
  }

  /* build 用 encodeURIComponent 写进 data-*，读出来要解码 */
  function dec(v) {
    if (v == null) return '';
    try { return decodeURIComponent(v); } catch (e) { return String(v); }
  }

  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveStore(s) {
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }

  /* Skulpt 的 canSuspend=true（异步）路径在部分片段上会误报 SyntaxError，
     而教学片段都很短、不需要挂起等待，所以统一走同步执行。 */
  function runCode(code) {
    ensureConfigured();
    var buf = [];
    write = function (t) { buf.push(t); };
    try {
      Sk.importMainWithBody('<stdin>', false, code, false);
      return Promise.resolve({ ok: true, out: buf.join('') });
    } catch (e) {
      var msg = (e && e.message) ? e.message : String(e);
      return Promise.resolve({ ok: false, out: buf.join(''), err: msg });
    }
  }

  /* 行为校验：把作者写的 check 代码接在用户代码后面，
     check 里 print("__PASS__") 表示通过，print("__FAIL__原因") 表示没通过。 */
  function checkResult(out) {
    var s = String(out || '');
    if (s.indexOf('__PASS__') !== -1) return { pass: true };
    var m = s.match(/__FAIL__([^\n]*)/);
    if (m) return { pass: false, why: m[1].trim() };
    return { pass: false, why: '' };
  }

  function friendlyError(msg) {
    var m = String(msg);
    if (/IndexError/.test(m)) return 'IndexError：位置超出范围了。先数一数列表有几项，合法的最大索引是「项数 − 1」。';
    if (/IndentationError/.test(m)) return 'IndentationError：缩进不对。属于循环/判断的语句要多缩进 4 个空格。';
    if (/NameError/.test(m)) return 'NameError：用到了一个没定义的名字。检查拼写，或者先给它赋值。';
    if (/TypeError/.test(m)) return 'TypeError：类型对不上。比如函数要用圆括号调用，不能用方括号。';
    if (/ValueError/.test(m)) return 'ValueError：值不对。比如 remove 时列表里没有这个内容。';
    if (/SyntaxError/.test(m)) return 'SyntaxError：写法有语法问题。检查冒号、括号、引号是否成对。';
    return m;
  }

  function init() {
    var blocks = document.querySelectorAll('[data-sandbox]');
    if (!blocks.length) return;

    var lesson = document.body.getAttribute('data-lesson') || location.pathname;
    var store = loadStore();

    Array.prototype.forEach.call(blocks, function (block, i) {
      var ta = block.querySelector('.sb-code');
      if (!ta) return;
      var starter = ta.value;
      var key = lesson + ':' + i;
      if (store[key]) ta.value = store[key];

      var bar = document.createElement('div');
      bar.className = 'sb-bar';
      var solution = dec(block.getAttribute('data-solution'));
      var hints = [];
      try { hints = JSON.parse(dec(block.getAttribute('data-hints')) || '[]'); } catch (e) { hints = []; }
      bar.innerHTML =
        '<button class="btn btn-primary btn-sm js-sb-run" type="button">运行检查 ▶</button>' +
        '<button class="btn-ghost js-sb-reset" type="button">清空重写</button>' +
        (hints.length ? '<button class="btn-ghost js-sb-hint" type="button">给我提示</button>' : '') +
        '<span class="sb-state">写完按「运行检查」</span>';
      block.appendChild(bar);

      var hintBox = null;
      var hintIdx = 0;
      var hintBtn = bar.querySelector('.js-sb-hint');
      if (hintBtn) {
        hintBtn.addEventListener('click', function () {
          if (!hintBox) {
            hintBox = document.createElement('div');
            hintBox.className = 'sb-hints';
            bar.parentNode.insertBefore(hintBox, bar.nextSibling);
          }
          if (hintIdx < hints.length) {
            var line = document.createElement('div');
            line.className = 'sb-hint-line';
            line.textContent = '提示 ' + (hintIdx + 1) + '：' + hints[hintIdx];
            hintBox.appendChild(line);
            hintIdx++;
          }
          hintBtn.disabled = hintIdx >= hints.length;
          hintBtn.textContent = hintIdx >= hints.length ? '提示已给完' : '再看一条提示';
        });
      }

      if (solution) {
        var fold = document.createElement('details');
        fold.className = 'sb-solution';
        fold.innerHTML = '<summary>实在写不出来，看参考答案</summary><pre></pre>';
        fold.querySelector('pre').textContent = solution;
        block.appendChild(fold);
      }

      var out = document.createElement('pre');
      out.className = 'sb-out';
      out.hidden = true;
      block.appendChild(out);

      var tip = document.createElement('div');
      tip.className = 'sb-tip';
      tip.textContent = 'Tab 缩进 4 个空格 · 回车自动保持缩进（上一行以冒号结尾会再多缩一级）· Ctrl+Enter 直接运行';
      block.appendChild(tip);

      var state = bar.querySelector('.sb-state');
      var runBtn = bar.querySelector('.js-sb-run');
      var expect = dec(block.getAttribute('data-expect'));
      var checkCode = dec(block.getAttribute('data-check'));

      function autosize() {
        ta.style.height = 'auto';
        ta.style.height = Math.max(96, ta.scrollHeight + 4) + 'px';
      }
      autosize();

      /* ── Python 编辑器基本功：回车继承缩进、冒号后自动多缩一级、Tab 插 4 空格 ── */
      function replaceRange(start, end, text) {
        ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
        var pos = start + text.length;
        ta.selectionStart = ta.selectionEnd = pos;
        autosize();
        store[key] = ta.value;
        saveStore(store);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }

      ta.addEventListener('keydown', function (e) {
        // Tab / Shift+Tab 缩进（否则焦点会跳到下一个控件，代码就写不成了）
        if (e.key === 'Tab') {
          e.preventDefault();
          var s = ta.selectionStart, t = ta.selectionEnd;
          if (s === t) {
            replaceRange(s, t, '    ');
          } else {
            // 多行选区整体缩进
            var head = ta.value.slice(0, s), body = ta.value.slice(s, t), tail = ta.value.slice(t);
            var indented = body.split('\n').map(function (l) { return '    ' + l; }).join('\n');
            ta.value = head + indented + tail;
            ta.selectionStart = s; ta.selectionEnd = t + (indented.length - body.length);
            autosize();
            store[key] = ta.value; saveStore(store);
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return;
        }

        // 回车：继承当前行缩进；上一行以冒号结尾就再缩 4 格
        if (e.key === 'Enter' && !e.shiftKey) {
          var c = ta.selectionStart;
          if (c !== ta.selectionEnd) return; // 有选区时交给浏览器默认行为
          var before = ta.value.slice(0, c);
          var lineStart = before.lastIndexOf('\n') + 1;
          var line = ta.value.slice(lineStart, c);
          var indent = (line.match(/^[ \t]*/) || [''])[0];
          if (/:[ \t]*$/.test(line)) indent += '    ';
          e.preventDefault();
          replaceRange(c, c, '\n' + indent);
          return;
        }

        // 退格：行首只有空格时，一次删掉最多 4 个
        if (e.key === 'Backspace') {
          var p = ta.selectionStart;
          if (p !== ta.selectionEnd) return;
          var ls = ta.value.lastIndexOf('\n', p - 1) + 1;
          var prefix = ta.value.slice(ls, p);
          if (prefix.length >= 4 && /^[ ]+$/.test(prefix)) {
            e.preventDefault();
            var cut = prefix.length % 4 === 0 ? 4 : prefix.length % 4;
            replaceRange(p - cut, p, '');
          }
        }
      });

      var saveTimer = null;
      ta.addEventListener('input', function () {
        autosize();
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          store[key] = ta.value;
          saveStore(store);
        }, 400);
      });

      bar.querySelector('.js-sb-reset').addEventListener('click', function () {
        ta.value = starter;
        delete store[key];
        saveStore(store);
        out.hidden = true;
        state.className = 'sb-state';
        state.textContent = '已还原成初始代码';
        autosize();
        ta.focus();
      });

      function doRun() {
        if (!configuredOk()) {
          state.className = 'sb-state bad';
          state.textContent = 'Python 运行环境没加载成功（vendor/skulpt 缺失）';
          return;
        }
        if (!ta.value.replace(/#[^\n]*/g, '').trim()) {
          state.className = 'sb-state warn';
          state.textContent = '先写点代码，再点运行';
          ta.focus();
          return;
        }
        state.className = 'sb-state';
        state.textContent = '运行中…';
        runBtn.disabled = true;
        var full = checkCode ? (ta.value + '\n\n' + checkCode) : ta.value;
        runCode(full).then(function (r) {
          runBtn.disabled = false;
          out.hidden = false;

          if (!r.ok) {
            out.textContent = (r.out ? r.out : '') + '\n' + friendlyError(r.err);
            out.className = 'sb-out bad';
            state.className = 'sb-state bad';
            state.textContent = '报错了，看下面的说明';
            return;
          }

          // 作者写了行为校验：按 __PASS__ / __FAIL__ 判定
          if (checkCode) {
            var cr = checkResult(r.out);
            var userOut = String(r.out).replace(/__PASS__[^\n]*/g, '').replace(/__FAIL__[^\n]*/g, '').replace(/\n{2,}/g, '\n').trim();
            out.textContent = userOut || '（你的程序没有 print 出内容）';
            out.className = 'sb-out';
            state.className = 'sb-state ' + (cr.pass ? 'good' : 'warn');
            state.textContent = cr.pass ? '✅ 要求达成，过' : ('⚠️ 还没达成：' + (cr.why || '再读一遍要求'));
            block.classList.toggle('is-pass', cr.pass);
            return;
          }

          out.textContent = r.out || '（程序跑完了，但没有输出。想看到东西就用 print(...)）';
          out.className = 'sb-out';
          if (expect) {
            var pass = norm(r.out) === norm(expect);
            state.className = 'sb-state ' + (pass ? 'good' : 'warn');
            state.textContent = pass ? '✅ 和预期一致，过' : '⚠️ 能跑，但和预期输出不一样，再改改';
            block.classList.toggle('is-pass', pass);
          } else {
            state.className = 'sb-state good';
            state.textContent = '跑通了';
          }
        });
      }

      runBtn.addEventListener('click', doRun);
      ta.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); doRun(); }
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
