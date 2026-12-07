# 璃月实验室 · Python 与网络安全学习平台

一个黑(网)客(安)学习站点，有100 节课，3871 道练习，78 个动手实验，全部离线可看，双击 "index.html" 就能启动。

编程与安全都需要亲自动手练的，所以每节课按「讲一个知识点 → 立刻做几道手写练习题 → 课末做一个小型项目」推进。

## 课程体系

六个模块，按学习路线编号：

| # | 模块 | 课时 | 题量 | 动手实验 |
|---|---|---|---|---|
| 1 | **Python 基础启航** | 12 | 350 | — |
| 2 | **Python 中级启航** | 10 | 276 | — |
| 3 | **SQL 启航** | 14 | 586 | 14 |
| 4 | **网络启航**（Network+） | 16 | 694 | 16 |
| 5 | **Linux 启航** | 18 | 733 | 18 |
| 6 | **安全启航**（渗透测试基础） | 14 | 567 | 14 |
| 7 | **Web 安全启航**（OWASP） | 16 | 665 | 16 |
| | **合计** | **100** | **3871** | **78** |

练习四种题型轮换：**预测输出 / 选择题 / 填空题 / 找错题**。每题都有解析，选择题的每个错项都单独说明「为什么错」。

## 功能

- **学习进度自动保存**：答题进度、经验、已购皮肤存在浏览器 localStorage，关掉页面再回来还在。
- **经验（XP）与等级**：答对一题 +5、整课练习做完 +50、课末项目自检 +40；导航栏常驻 `Lv.N · XP` 胶囊。
- **经验商店 · 12 套皮肤**：用经验解锁主题，皮肤只改外观与特效，不影响学习内容。免费两套（经典绿、故障艺术），其余 120–3200 XP。
- **全站统一导航**：学习路线 / Python / 经验商店 + 带编号的模块下拉切换，任意页面都能互相跳转；每个课时页都有「← 返回学习路线」。
- **动手实验**：每个非 Python 课程都带实验块（任务清单 / 参考命令 / 验收打勾 / 卡住提示）。
- **合规提示**：安全类模块顶部固定声明「仅限自有实验环境 / CTF / 明确授权靶场」。

## 目录

```
index.html              首页
roadmap.html            学习路线（7 张编号卡片 + 模块进度）
courses.html            Python 课程目录（基础篇 / 中级篇）
shop.html               经验商店
lessons/L01–L22.html    Python 课时页
modules/<模块>/          其余 5 个模块：index.html + 课时页
  sql/ S01–S14   network/ N01–N16   linux/ X01–X18
  security/ W01–W14   websec/ B01–B16
assets/
  style.css             全站基础样式（设计 token）
  landing.css           首页样式
  ui-extra.css          导航 / 课程卡 / 实验块 / 商店组件
  themes.css            12 套皮肤（[data-theme] 覆盖变量）
  app.js                进度持久化 + XP/等级 + 皮肤购买与切换
  lesson.js             练习判分 + 已答对状态恢复
  china-dragon.svg      璃月龙灯皮肤的特效素材
content/                课程源数据（唯一内容真相源）
  L01–L22.json  +  sql/ network/ linux/ security/ websec/
scripts/                校验与测试脚本
build.mjs               静态生成器
_templates/             首页正文模板
HANDOFF.md              交接文档（架构、坑、待办）
```

## 本地使用

双击 `index.html` 即可，全部相对路径，不需要服务器。

> 若用 `file://` 打开时浏览器禁止本地存储，页面底部会出现一条明确提示，告诉你进度不会保存；用 http 访问（或部署后的网址）即可正常保存。

## 开发

```bash
# 改完 content/ 或 build.mjs 后重建站点
node build.mjs

# 引擎单测：进度、经验、商店、皮肤清单（28 条断言）
node scripts/test_app_engine.mjs

# 内容校验：真实执行 Python 示例，核对「运行结果」是否属实
python scripts/validate_content.py

# 项目代码可编译性检查
python scripts/check_project_code.py
```

内容与模板分离：改文案/加练习 → 改 `content/` 下的 JSON；加一整课 → 新增一个 JSON 再重建；加一个模块 → 改 `build.mjs` 顶部的 `MODULES` 与 `NAV`。数据结构与约定见 [HANDOFF.md](HANDOFF.md)。

改样式只动 `assets/*.css`，不需要重新生成页面。

## 部署到 GitHub Pages

仓库根目录即站点根目录，已放 `.nojekyll`：

1. 推送后进入仓库 **Settings → Pages**
2. Source 选 **Deploy from a branch**，Branch 选 `main`，目录选 `/(root)`
3. 稍等片刻即得 `https://<用户名>.github.io/<仓库名>/`

站点全程使用相对路径，部署在 `/仓库名/` 子路径下不会白屏。

## 说明与限制

- **页面不执行 Python**：判分基于预校验的答案 + 浏览器端比对；「写代码」类任务提供参考解法与自检清单，不自动判对错。
- **进度存在本地浏览器**：换设备或清理浏览器数据会重置；商店页有「重置全部学习进度」按钮。
- **命令未逐条真机验证**：Linux / 网络 / 安全模块的命令示例做过静态规则审计（未发现真错误），但本机没有 Linux 环境（无 WSL 发行版、无 Docker），尚未逐条执行核对。`scripts/audit_commands.py` 已就绪，装好 WSL 后加 `--run` 即可跑。
- **字体来自 Google Fonts**：离线时回退系统字体；像素艺术皮肤依赖 `Press Start 2P`，离线会退化为等宽字体。

## 设计来源与署名

- 基础视觉语言参考 **Duolingo 公开设计体系文档**（色板、4px 厚底阴影、圆角与字重规则）。**未使用其吉祥物与专有字体**：吉祥物为本站自绘的绿色小蟒，字体以 Nunito / JetBrains Mono 替代。
- 「故障艺术」「像素艺术」「机甲仪表」三套皮肤按用户提供的 `design.md` 风格参考实现。
- 字体经 Google Fonts 加载（Nunito、JetBrains Mono、Press Start 2P 等），遵循其各自许可。
- 作者是 DeepSeek 4.1 flash
