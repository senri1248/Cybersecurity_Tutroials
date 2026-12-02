/* 静态站点生成器：content/*.json → courses.html + lessons/*.html
   运行： node build.mjs
   —— 内容与模板分离，之后加课只要往 content/ 里放 JSON 再跑一次。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.join(ROOT, 'content');
const LESSONS_DIR = path.join(ROOT, 'lessons');

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const enc = (s = '') => encodeURIComponent(String(s));

/* ── 极简 Python 语法着色（先分词再转义，避免 HTML 注入） ── */
const KW = 'print|def|return|if|elif|else|for|while|in|not|and|or|import|from|as|with|open|try|except|finally|raise|class|self|None|True|False|break|continue|lambda|yield|global|assert|pass|del|is|len|range|int|float|str|list|dict|set|tuple|sorted|sum|enumerate|zip|json|random|math|datetime';
const TOKEN = new RegExp(
  `(#[^\\n]*)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|\\b(${KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`,
  'g'
);

function codeHtml(code = '') {
  let out = '';
  let last = 0;
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code)) !== null) {
    out += esc(code.slice(last, m.index));
    if (m[1]) out += `<span class="cmt">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="str">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="kw">${esc(m[3])}</span>`;
    else if (m[4]) out += `<span class="num">${esc(m[4])}</span>`;
    last = m.index + m[0].length;
  }
  out += esc(code.slice(last));
  return out;
}

const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#58cc02"/><path d="M5.6 10.4l3 3 5.8-6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TICK_SM = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#dbf8c5"/><path d="M5.6 10.4l3 3 5.8-6" stroke="#58a700" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <ellipse cx="20" cy="30" rx="13" ry="7" fill="#58cc02"/>
  <ellipse cx="20" cy="29" rx="10" ry="5" fill="#89e219"/>
  <circle cx="20" cy="15" r="11" fill="#58cc02"/>
  <circle cx="16" cy="13" r="3.6" fill="#fff"/><circle cx="24" cy="13" r="3.6" fill="#fff"/>
  <circle cx="16.6" cy="13.4" r="1.9" fill="#3c3c3c"/><circle cx="23.4" cy="13.4" r="1.9" fill="#3c3c3c"/>
  <path d="M17 19.5c1.8 1.8 4.2 1.8 6 0" stroke="#2f6b00" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  <path d="M20 23v3m0 0l-2 2m2-2l2 2" stroke="#ff4b4b" stroke-width="1.6" stroke-linecap="round" fill="none"/>
</svg>`;

function nav(active, root = '') {
  const item = (href, label, key) =>
    `<a href="${root}${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<header class="nav"><div class="nav-in">
  <a class="brand" href="${root}index.html" aria-label="Python 启航 首页">${LOGO}<span>Python <b>启航</b></span></a>
  <nav class="nav-links" aria-label="主导航">
    ${item('index.html', '首页', 'home')}
    ${item('courses.html', '课程目录', 'courses')}
    ${item('index.html#faq', '常见问题', 'faq')}
  </nav>
  <div class="nav-right">
    <span class="chip"><span class="dot"></span>22 课 · 624 题</span>
    <a class="btn btn-primary btn-sm" href="${root}lessons/L01.html">开始学习</a>
  </div>
</div></header>`;
}

const footer = (root = '') => `<footer><div class="wrap foot-in">
  <span>Python 启航 · 基础篇 12 课 + 中级篇 10 课 · 624 道练习 · 22 个课末项目</span>
  <span><a href="${root}index.html">首页</a> · <a href="${root}courses.html">课程目录</a> · <a href="${root}index.html#faq">常见问题</a></span>
</div></footer>`;

function shell({ title, desc, active, root = '', body }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body>
${nav(active, root)}
${body}
${footer(root)}
<script src="${root}assets/lesson.js"></script>
</body>
</html>
`;
}

/* ── 练习题渲染 ── */
function renderEx(ex, no) {
  const type = ex.type;
  const badge = {
    predict: ['t-predict', '预测输出'],
    choice: ['t-choice', '选择题'],
    fill: ['t-fill', '填空题'],
    fix: ['t-fix', '找错题'],
  }[type] || ['t-fill', '练习'];

  const codeBlock = ex.code
    ? `<pre class="ex-code"><code>${codeHtml(ex.code)}</code></pre>`
    : '';

  let body = '';
  if (type === 'choice') {
    body = `<div class="opts">${(ex.options || []).map((o, i) => {
      const looksCode = /[=()[\]]/.test(o.text);
      return `<button class="opt" data-ok="${i === ex.answer ? '1' : '0'}" data-why="${enc(o.why || '')}">
        <span class="k">${'ABCDEFGH'[i] || i + 1}</span>
        <span${looksCode ? ' class="mono"' : ''}>${esc(o.text)}</span>
      </button>`;
    }).join('')}</div>`;
  } else if (type === 'fix') {
    body = `<div class="fixbox">
      <button class="btn-ghost js-reveal">看正确写法</button>
      <div class="goodcode">
        <div class="cap">正确写法</div>
        <pre class="ex-code"><code>${codeHtml(ex.good || '')}</code></pre>
      </div>
      <label class="accept" style="margin-top:14px">
        <input type="checkbox" class="js-selfcheck">
        <span>我照正确写法改好了，并且跑通了</span>
      </label>
    </div>`;
  } else {
    const placeholder = type === 'predict' ? '把你认为的输出写在这里' : '填入空格处的代码';
    body = `<div class="ans-row">
      ${type === 'predict'
        ? `<textarea class="js-input" rows="2" placeholder="${placeholder}" aria-label="你的答案"></textarea>
           <button class="btn btn-primary btn-sm js-check">检查</button>`
        : `<input class="js-input" type="text" placeholder="${placeholder}" aria-label="你的答案" autocomplete="off" spellcheck="false">
           <button class="btn btn-primary btn-sm js-check">检查</button>`}
    </div>`;
  }

  const hint = ex.hint ? `<div class="hint"><b>提示：</b>${esc(ex.hint)}</div>` : '';
  const dataAccept = type === 'fill' ? ` data-accept="${enc(JSON.stringify(ex.accept || []))}"` : '';
  const dataExpected = type === 'predict' ? ` data-expected="${enc(ex.expected || '')}"` : '';

  return `<article class="ex" data-type="${type}"${dataAccept}${dataExpected} data-explain="${enc(ex.explain || '')}">
  <div class="ex-top">
    <span class="ex-no">题 ${no}</span>
    <span class="ex-type ${badge[0]}">${badge[1]}</span>
    <span class="ex-state">未完成</span>
  </div>
  <div class="ex-q">${esc(ex.q)}</div>
  ${codeBlock}
  ${body}
  ${hint}
  <div class="fb"></div>
</article>`;
}

function renderPractice(list, startNo) {
  let n = startNo;
  return list.map((ex) => renderEx(ex, n++)).join('\n');
}

/* ── 课时页 ── */
function renderLesson(d, all) {
  const idx = all.findIndex((x) => x.id === d.id);
  const no = idx + 1;
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx < all.length - 1 ? all[idx + 1] : null;
  const trackName = d.track === 'basic' ? '基础篇' : '中级篇';

  const total = d.sections.reduce((a, s) => a + s.exercises.length, 0) + d.review.length;

  let noCounter = 1;
  const sections = d.sections.map((sec, i) => {
    const exHtml = renderPractice(sec.exercises, noCounter);
    noCounter += sec.exercises.length;
    const demo = sec.demo && sec.demo.code
      ? `<div class="demo codecard">
          <div class="codecard-bar"><i></i><i></i><i></i><span>${esc(sec.demo.caption || 'demo.py')}</span></div>
          <pre class="code"><code>${codeHtml(sec.demo.code)}</code></pre>
          ${sec.demo.output ? `<div class="output"><span class="label">运行结果</span><code>${esc(sec.demo.output)}</code></div>` : ''}
        </div>`
      : '';
    return `<section class="sec" id="s${i + 1}">
  <div class="sec-head"><span class="sec-no">${i + 1}</span><span class="sec-kind">知识点</span><h2>${esc(sec.title)}</h2></div>
  ${(sec.body || []).map((p) => `<p class="prose">${esc(p)}</p>`).join('\n  ')}
  ${(sec.points || []).length ? `<ul class="points">${sec.points.map((p) => `<li>${TICK_SM}<span>${esc(p)}</span></li>`).join('')}</ul>` : ''}
  ${demo}
  <div class="practice" data-practice>
    <div class="practice-head"><h3>动手练</h3><span class="cnt js-practice-cnt">0 / ${sec.exercises.length}</span><span class="note">答对才算过，答错会告诉你为什么</span></div>
    ${exHtml}
  </div>
</section>`;
  }).join('\n');

  const reviewHtml = `<section class="sec" id="review">
  <div class="sec-head"><span class="sec-no">✦</span><span class="sec-kind">综合练习</span><h2>把本课的 ${d.review.length} 道综合题都做掉</h2></div>
  <p class="prose">这些题混了本课所有知识点，也夹着一点前面课程的内容。全部答对，这一课才算真的会了。</p>
  <div class="practice" data-practice>
    <div class="practice-head"><h3>综合练习</h3><span class="cnt js-practice-cnt">0 / ${d.review.length}</span><span class="note">做完再看课末项目</span></div>
    ${renderPractice(d.review, noCounter)}
  </div>
</section>`;

  const p = d.project;
  const project = `<div class="proj">
  <div class="proj-head"><span class="proj-tag">课末项目</span><h2>${esc(p.name)}</h2></div>
  <p class="brief">${esc(p.brief)}</p>
  <div class="proj-grid">
    <div class="proj-box"><h3>要实现的功能</h3><ul>${(p.requirements || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
    <div class="proj-box"><h3>分步做法</h3><ol>${(p.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
  </div>
  ${p.starter ? `<div class="demo codecard">
      <div class="codecard-bar"><i></i><i></i><i></i><span>起始骨架 · 从这里开始写</span></div>
      <pre class="code"><code>${codeHtml(p.starter)}</code></pre>
    </div>` : ''}
  <details>
    <summary>卡住了？看参考解法（建议先自己写 20 分钟）</summary>
    <div class="inner"><div class="codecard">
      <div class="codecard-bar"><i></i><i></i><i></i><span>solution.py</span></div>
      <pre class="code"><code>${codeHtml(p.solution || '')}</code></pre>
    </div></div>
  </details>
  <div class="proj-box" style="margin-top:18px">
    <h3>验收标准 · 自己打勾</h3>
    <ul class="accept">${(p.acceptance || []).map((a) => `<li><input type="checkbox"><span>${esc(a)}</span></li>`).join('')}</ul>
  </div>
  ${(p.extend || []).length ? `<div class="extend"><h3>还有余力就试试</h3><ul>${p.extend.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
</div>`;

  const body = `<div class="lesson-bar"><div class="wrap">
  <div class="crumb"><a href="../courses.html">课程目录</a><span>/</span><span>${trackName}</span><span>/</span><span>第 ${no} 课</span></div>
  <div class="bar-right">
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-label="本课练习进度"><i class="js-bar"></i></div>
    <span class="n"><span class="js-done">0</span> / <span class="js-total">${total}</span> 题</span>
  </div>
</div></div>

<main class="wrap">
  <div class="lesson-head">
    <h1>${esc(d.title)}</h1>
    <p class="tagline">${esc(d.tagline)}</p>
    <div class="meta-row">
      <span class="pill">${d.minutes} 分钟</span>
      <span class="pill xp">${d.xp} XP</span>
      <span class="pill blue">${total} 道练习</span>
      <span class="pill green">项目：${esc(p.name)}</span>
      ${d.prereq ? `<span class="pill">${esc(d.prereq)}</span>` : ''}
    </div>
    <div class="goals">
      <h2>学完这一课，你会</h2>
      <ul>${(d.goals || []).map((g) => `<li>${TICK}<span>${esc(g)}</span></li>`).join('')}</ul>
    </div>
  </div>

  ${sections}

  ${reviewHtml}

  ${project}

  <div class="finish">
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#58cc02"/><path d="M11 20.5l6 6 12-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div><h3>本课 ${total} 道练习全部完成！</h3><p>别忘了把课末项目写出来 —— 那才是真正装进你脑子里的部分。</p></div>
  </div>

  <div class="lesson-nav">
    <div class="side">
      <a class="btn btn-secondary" href="../courses.html">← 课程目录</a>
      ${prev ? `<a class="btn btn-secondary" href="${prev.id}.html">← 第 ${idx} 课：${esc(prev.title)}</a>` : ''}
    </div>
    <div class="side">
      ${next ? `<a class="btn btn-primary" href="${next.id}.html">第 ${idx + 2} 课：${esc(next.title)} →</a>` : `<a class="btn btn-primary" href="../courses.html">全部学完，回到目录 →</a>`}
    </div>
  </div>
</main>`;

  return shell({
    title: `第 ${no} 课 · ${d.title} · Python 启航`,
    desc: d.tagline,
    active: 'courses',
    root: '../',
    body,
  });
}

/* ── 课程目录页 ── */
function renderCourses(all) {
  const totalEx = all.reduce((a, d) => a + d.sections.reduce((x, s) => x + s.exercises.length, 0) + d.review.length, 0);
  const totalMin = all.reduce((a, d) => a + d.minutes, 0);

  const track = (key, name, cls, range, desc) => {
    const list = all.filter((d) => d.track === key);
    const exSum = list.reduce((a, d) => a + d.sections.reduce((x, s) => x + s.exercises.length, 0) + d.review.length, 0);
    return `<section class="track" id="${key}">
  <div class="track-head">
    <span class="track-tag ${cls}">${name}</span>
    <h2>${desc.title}</h2>
    <span class="cnt">${range} · ${exSum} 道练习</span>
  </div>
  <p class="track-desc">${desc.text}</p>
  <div class="lessons">
    ${list.map((d) => {
      const no = all.findIndex((x) => x.id === d.id) + 1;
      const exn = d.sections.reduce((a, s) => a + s.exercises.length, 0) + d.review.length;
      return `<a class="lesson" href="lessons/${d.id}.html">
      <span class="node">${no}</span>
      <div class="l-main">
        <h3>${esc(d.title)}</h3>
        <p>${esc(d.tagline)}</p>
        <div class="l-meta">
          <span>${d.minutes} 分钟</span>
          <span class="xp">${d.xp} XP</span>
          <span class="cnt">${exn} 道练习</span>
          <span class="proj">项目：${esc(d.project.name)}</span>
        </div>
      </div>
      <span class="l-arrow">→</span>
    </a>`;
    }).join('\n')}
  </div>
</section>`;
  };

  const body = `<main class="wrap">
  <div class="page-head">
    <h1>22 节课，624 道练习，22 个项目</h1>
    <p class="sub">编程不是听会的，是练会的。每一课都按「讲一个知识点 → 立刻练 4 道 → 讲下一个」推进，最后用一个能跑起来的小项目收尾。</p>
    <div class="stats">
      <div class="stat">
        <span class="k">学习进度</span>
        <div class="progress" role="progressbar" aria-label="课程进度"><i style="width:0"></i></div>
        <span class="note">0 / 22 课完成 · 从第 1 课开始</span>
      </div>
      <div class="stat"><span class="k">练习总数</span><div class="v">${totalEx}<small>道</small></div></div>
      <div class="stat"><span class="k">课末项目</span><div class="v">${all.length}<small>个</small></div></div>
      <div class="stat"><span class="k">预计总时长</span><div class="v">${(totalMin / 60).toFixed(1)}<small>小时</small></div></div>
    </div>
  </div>

  ${track('basic', '基础篇', 'basic', '第 1–12 课', { title: '从第一行代码到能写小系统', text: '这一篇解决「写出能跑的东西」。语法、数据结构、函数、文件、异常，每学一个立刻用练习题砸实，课末做一个能交给朋友的小工具。' })}
  ${track('inter', '中级篇', 'inter', '第 13–22 课', { title: '从能写代码到写得像工程师', text: '这一篇解决「代码写得对不对、好不好改」。推导式、JSON、类与继承、生成器、装饰器、正则、标准库，最后用 OOP 重做记账 App。' })}
</main>`;

  return shell({
    title: '课程目录 · 22 课 · Python 启航',
    desc: 'Python 基础篇 12 课 + 中级篇 10 课，624 道练习，每课一个可运行项目。',
    active: 'courses',
    root: '',
    body,
  });
}

/* ── 主流程 ── */
const files = fs.readdirSync(CONTENT).filter((f) => /^L\d\d\.json$/.test(f)).sort();
if (!files.length) throw new Error('content/ 里没有找到课时 JSON');

const all = files.map((f) => {
  const d = JSON.parse(fs.readFileSync(path.join(CONTENT, f), 'utf8'));
  d.__file = f;
  // 篇别按课号推导，不信 JSON 里的 track 字段（内容可被人手改错）
  d.track = parseInt(d.id.slice(1), 10) <= 12 ? 'basic' : 'inter';
  return d;
}).sort((a, b) => a.id.localeCompare(b.id));

fs.mkdirSync(LESSONS_DIR, { recursive: true });

let totalEx = 0;
for (const d of all) {
  const html = renderLesson(d, all);
  fs.writeFileSync(path.join(LESSONS_DIR, `${d.id}.html`), html, 'utf8');
  const n = d.sections.reduce((a, s) => a + s.exercises.length, 0) + d.review.length;
  totalEx += n;
  console.log(`${d.id}  第 ${all.indexOf(d) + 1} 课  ${d.title}  —  ${n} 题  → lessons/${d.id}.html`);
}

fs.writeFileSync(path.join(ROOT, 'courses.html'), renderCourses(all), 'utf8');
console.log(`\n课程目录 → courses.html`);
console.log(`合计 ${all.length} 课 / ${totalEx} 道练习 / ${all.length} 个项目`);
