/* ============================================================
   app.js —— 全站通用引擎
   1) 学习进度持久化（localStorage）
   2) 经验 XP / 等级
   3) 皮肤（主题）购买与切换 + 特效层
   4) 导航栏数值同步、课程目录进度回填、全局 toast
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'pystart.v1';
  var XP_PER_EX = 5;      // 每答对一题
  var XP_LESSON = 50;     // 整课练习完成
  var XP_PROJECT = 40;    // 项目自检完成

  var THEMES = [
    { id: 'classic', name: '经典绿', price: 0, desc: '本站原生皮肤， Owl Green 亮色调', fx: false, sw: ['#58cc02', '#dbf8c5', '#ffffff'] },
    { id: 'glitch', name: '故障艺术', price: 0, desc: '免费：纯黑底 + CMY 三色 RGB 分离，等宽全大写、零圆角、扫描线与丢帧抖动', fx: true, sw: ['#00ffff', '#ff00ff', '#0a0a0a'] },
    { id: 'sakura', name: '樱花漫游', price: 200, desc: '浅粉配色，飘落花瓣粒子特效', fx: true, sw: ['#ff6b9d', '#ffe3ee', '#fff7fa'] },
    { id: 'terminal', name: '终端绿', price: 500, desc: '黑底绿字，CRT 扫描线与光标扫过', fx: true, sw: ['#2bff88', '#0a1210', '#05080a'] },
    { id: 'cyber', name: '赛博蓝', price: 800, desc: '深蓝底，透视网格向前滚动', fx: true, sw: ['#33d6ff', '#0b1428', '#050a18'] },
    { id: 'neon', name: '暗夜霓虹', price: 1200, desc: '霓虹三色辉光，卡片带发光描边', fx: true, sw: ['#39ff88', '#ff4fd8', '#0a0713'] },
    { id: 'aurora', name: '极光', price: 1600, desc: '三色极光光带缓慢流动', fx: true, sw: ['#4ade80', '#60a5fa', '#c084fc'] },
    { id: 'matrix', name: '矩阵雨', price: 2200, desc: '竖向字符流下坠，黑客终端感', fx: true, sw: ['#22ff88', '#061109', '#02060a'] },
    { id: 'royal', name: '黄金限定', price: 3000, desc: '黑金配色，斜向扫光不断掠过', fx: true, sw: ['#ffc84a', '#14100a', '#0b0906'] },
    { id: 'lantern', name: '璃月龙灯', price: 3200, desc: '中国风：宣纸米底配朱红鎏金，红灯笼摇曳、云龙游走', fx: true, sw: ['#c1272d', '#d4af37', '#fdf6ea'] },
    { id: 'pixel', name: '像素艺术', price: 120, desc: '8-bit 质感：纸白面板 + 深靛 4px 硬边框与硬阴影，状态硬切无过渡', fx: true, sw: ['#ff004d', '#29adff', '#1a1c2c'] },
    { id: 'mecha', name: '机甲仪表', price: 180, desc: '座舱面板：海军蓝装甲、切角、警告黄边条与警示条纹', fx: true, sw: ['#fbbf24', '#4a5c3a', '#1a2744'] },
    /* ── 设计风格系列（design (3)–(12).md）：一律低价，几节课就能攒出来 ── */
    { id: 'dense', name: '数据密集', price: 40, desc: '白底操作台密度：十行看得见、1px 分隔线、10px 全大写标签、零阴影', fx: true, sw: ['#3b82f6', '#f8fafc', '#1e293b'] },
    { id: 'shell', name: '终端会话', price: 50, desc: '近黑蓝底 + 磷光绿等宽字符，底部 tmux 状态栏，全站只有字符', fx: true, sw: ['#4af626', '#0f141a', '#0a0e12'] },
    { id: 'cyberneon', name: '赛博朋克霓虹', price: 60, desc: '近黑底只用发光表达纵深：青色骨架、品红对抗，4px 扫描线', fx: true, sw: ['#00ffff', '#ff00ff', '#0a0a0f'] },
    { id: 'comic', name: '漫画格', price: 60, desc: '纸白 + 4px 墨线 + 网点背景，漫画体标题，hover 100ms 硬切放大', fx: false, sw: ['#ff3333', '#ffcc00', '#ffffff'] },
    { id: 'retro', name: '复古怀旧', price: 80, desc: '棕褐奶油纸：全大写宽字距衬线、2px 边框，元素静止不位移', fx: true, sw: ['#8b4513', '#c94c4c', '#f5e6d3'] },
    { id: 'construct', name: '构成主义', price: 80, desc: '红黑旧纸三色 + 4px 硬阴影，斜切色块与粗条分隔', fx: true, sw: ['#cc0000', '#1a1a1a', '#f2e8d5'] },
    { id: 'gothic', name: '哥特式', price: 100, desc: '深紫血黄金线：装饰衬线标题、尖拱与手抄本页边、首字下沉', fx: true, sw: ['#c9a227', '#8b1a1a', '#2d1b4e'] },
    { id: 'broadcast', name: '故障广播', price: 100, desc: 'CRT 黑 + 三支信号色：滚动扫描线、SMPTE 彩条、通道分离标题', fx: true, sw: ['#ff2e4c', '#00e5d8', '#0b0b0e'] },
    { id: 'cubist', name: '立体主义', price: 120, desc: '大地色碎面 + 切角面板：倾斜的卡片、内容反向扶正、多视角叠字', fx: true, sw: ['#9b3d25', '#3d5c6e', '#e8dcc8'] }
  ];

  var memory = null;   // localStorage 不可用时的兜底
  var storageBroken = false;
  var state;

  function blank() {
    return { v: 1, xp: 0, solved: {}, bonus: {}, projects: {}, unlocked: ['classic'], theme: 'classic' };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return blank();
      d.solved = d.solved || {}; d.bonus = d.bonus || {}; d.projects = d.projects || {};
      d.unlocked = d.unlocked && d.unlocked.length ? d.unlocked : ['classic'];
      d.xp = Number(d.xp) || 0;
      return d;
    } catch (e) {
      storageBroken = true;
      return memory || blank();
    }
  }

  /* 浏览器禁止本地存储时，明确告诉用户，而不是静默丢进度 */
  function warnNoStorage() {
    if (document.getElementById('storage-warn')) return;
    var el = document.createElement('div');
    el.id = 'storage-warn';
    el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9998;background:#3c3c3c;color:#fff;' +
      'font-family:var(--font-display);font-weight:800;font-size:13px;padding:10px 16px;text-align:center';
    el.textContent = '当前打开方式不允许本地存储，学习进度与经验不会保存。用 http(s) 访问（如部署后的网址）即可正常保存。';
    document.body.appendChild(el);
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      storageBroken = true;
      memory = state;
      warnNoStorage();
    }
    paint();
  }

  /* ── 等级曲线：xp 越多，升级越慢 ── */
  function levelInfo(xp) {
    xp = xp || 0;
    var lv = 1 + Math.floor(Math.sqrt(xp / 60));
    var cur = 60 * Math.pow(lv - 1, 2);
    var next = 60 * Math.pow(lv, 2);
    var pct = next > cur ? Math.round(((xp - cur) / (next - cur)) * 100) : 0;
    return { level: lv, cur: cur, next: next, pct: Math.max(0, Math.min(100, pct)) };
  }

  function themeMeta(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  /* ── 把状态刷到界面上 ── */
  function paint() {
    var info = levelInfo(state.xp);
    var q = function (sel) { return document.querySelectorAll(sel); };

    q('[data-xp]').forEach(function (el) { el.textContent = state.xp; });
    q('[data-level]').forEach(function (el) { el.textContent = info.level; });
    q('[data-xpbar]').forEach(function (el) { el.style.width = info.pct + '%'; });
    q('[data-xp-next]').forEach(function (el) { el.textContent = Math.max(0, info.next - state.xp); });

    // 已答对题数 / 已完成课数（全站统计）
    var solvedCount = 0, lessons = 0;
    Object.keys(state.solved).forEach(function (k) {
      var arr = state.solved[k] || [];
      solvedCount += arr.length;
      if (state.bonus[k]) lessons++;
    });
    q('[data-solved-total]').forEach(function (el) { el.textContent = solvedCount; });
    q('[data-lessons-done]').forEach(function (el) { el.textContent = lessons; });

    // 课程目录里的逐课进度
    q('[data-lesson-id]').forEach(function (row) {
      var id = row.getAttribute('data-lesson-id');
      var total = Number(row.getAttribute('data-total-ex') || 0);
      var done = (state.solved[id] || []).length;
      var pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
      var bar = row.querySelector('[data-pct]');
      if (bar) bar.style.width = pct + '%';
      var num = row.querySelector('[data-pct-num]');
      if (num) num.textContent = pct + '%';
      if (total && done >= total) row.classList.add('is-done');
    });
  }

  /* ── 皮肤 ── */
  function applyTheme(id) {
    var meta = themeMeta(id);
    document.documentElement.setAttribute('data-theme', meta.id);
    var fx = document.querySelector('.fx');
    if (!fx) {
      fx = document.createElement('div');
      fx.className = 'fx';
      document.body.appendChild(fx);
    }
    if (meta.fx) {
      fx.classList.add('on');
    } else {
      fx.classList.remove('on');
    }
  }

  var toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
      var st = document.createElement('style');
      st.textContent = '#toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);z-index:9999;' +
        'background:var(--fg);color:var(--bg);font-family:var(--font-display);font-weight:800;font-size:14px;' +
        'padding:12px 20px;border-radius:9999px;opacity:0;transition:opacity .25s ease,transform .25s ease;' +
        'pointer-events:none;max-width:86vw;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.25)}' +
        '#toast.show{opacity:1;transform:translate(-50%,0)}';
      document.head.appendChild(st);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ── 对外 API ── */
  var App = {
    THEMES: THEMES,
    XP_PER_EX: XP_PER_EX,
    get xp() { return state.xp; },
    level: function () { return levelInfo(state.xp); },
    theme: function () { return state.theme; },
    owned: function (id) { return themeMeta(id).price === 0 || state.unlocked.indexOf(id) !== -1; },

    solvedList: function (lessonId) { return (state.solved[lessonId] || []).slice(); },
    isSolved: function (lessonId, idx) { return (state.solved[lessonId] || []).indexOf(idx) !== -1; },
    solvedCount: function (lessonId) { return (state.solved[lessonId] || []).length; },
    lessonComplete: function (lessonId) { return !!state.bonus[lessonId]; },
    projectDone: function (lessonId) { return !!state.projects[lessonId]; },

    /* 记录一道题答对：首次才给经验 */
    solve: function (lessonId, idx, totalEx) {
      state.solved[lessonId] = state.solved[lessonId] || [];
      var fresh = state.solved[lessonId].indexOf(idx) === -1;
      if (fresh) {
        state.solved[lessonId].push(idx);
        state.xp += XP_PER_EX;
      }
      var done = state.solved[lessonId].length;
      if (totalEx && done >= totalEx && !state.bonus[lessonId]) {
        state.bonus[lessonId] = 1;
        state.xp += XP_LESSON;
        toast('本课练习全部完成 +' + XP_LESSON + ' XP');
      } else if (fresh) {
        toast('+' + XP_PER_EX + ' XP');
      }
      save();
      return { fresh: fresh, xp: state.xp, done: done };
    },

    /* 项目自检完成 */
    completeProject: function (lessonId) {
      if (state.projects[lessonId]) { toast('这个项目的经验已经领过了'); return false; }
      state.projects[lessonId] = 1;
      state.xp += XP_PROJECT;
      save();
      toast('项目完成 +' + XP_PROJECT + ' XP');
      return true;
    },

    buyTheme: function (id) {
      var meta = themeMeta(id);
      if (this.owned(id)) { this.equipTheme(id); return { ok: true, owned: true }; }
      if (state.xp < meta.price) {
        toast('经验不够：还差 ' + (meta.price - state.xp) + ' XP');
        return { ok: false, reason: 'xp' };
      }
      state.xp -= meta.price;
      state.unlocked.push(id);
      state.theme = id;
      applyTheme(id);
      save();
      toast('已购买并换上「' + meta.name + '」');
      return { ok: true, bought: true };
    },

    equipTheme: function (id) {
      if (!this.owned(id)) { toast('还没拥有这个皮肤'); return false; }
      state.theme = id;
      applyTheme(id);
      save();
      toast('已切换皮肤：' + themeMeta(id).name);
      return true;
    },

    reset: function () {
      state = blank();
      applyTheme('classic');
      save();
      toast('学习进度已重置');
    },

    toast: toast,
    refresh: paint
  };

  state = load();
  window.App = App;

  function boot() {
    applyTheme(state.theme);
    paint();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
