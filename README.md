# Python 启航 · 零基础到中级 Python 练习课

一个纯静态的中文 Python 学习站点：**22 节课 / 624 道练习 / 22 个课末项目**。

编程不是听会的，是练会的 —— 每一课都按「讲一个知识点 → 立刻练 4 道 → 讲下一个」推进，
最后用一个能真正跑起来的小项目收尾（计算器、猜数字、待办清单、记账本……）。

## 在线访问

部署在 GitHub Pages 上，仓库根目录即为站点根目录：

```
https://<你的用户名>.github.io/<仓库名>/](https://senri1248.github.io/Cybersecurity_Tutroials/
```

## 内容结构

| 部分 | 课号 | 主题 |
|---|---|---|
| 基础篇 | L01–L12 | print/变量 → 数字运算 → 条件 → 循环 → 列表 → 字典 → 字符串 → 函数 → 文件 → 异常 → 标准库 → 成绩管理系统 |
| 中级篇 | L13–L22 | 列表推导式 → JSON → 类与对象 → 继承/魔法方法 → 生成器 → 装饰器 → 自定义异常 → 正则 → 标准库进阶 → OOP 记账 App |

练习四种题型：**预测输出 / 选择题 / 填空题 / 找错题**，每题都有解析，选择题每个错项单独说明「为什么错」。

## 目录

```
index.html          首页（练习驱动定位、课程体系、题型说明）
courses.html        课程目录（22 课全量，含练习数与项目名）
lessons/L01–L22.html 22 个课时页（自动生成）
assets/
  style.css         全站共用样式（Duolingo 设计体系 token）
  landing.css       首页专用样式
  lesson.js         练习判分引擎（选择/填空/预测输出/找错）
content/L01–L22.json 课程内容源数据（讲解 / 练习 / 项目）
build.mjs           静态生成器：读 content/ 生成 courses.html 与 lessons/
scripts/
  validate_content.py    真实执行示例代码，核对「运行结果」是否属实
  check_project_code.py  检查项目骨架/参考解法可编译、无全角标点
```

## 本地预览

直接双击 `index.html` 即可（全部为相对路径，无需服务器）。

## 修改与加课

内容与模板分离：改文案/加练习 → 改 `content/Lxx.json`；加一整课 → 新增 `content/L23.json`。

```bash
node build.mjs          # 重新生成 courses.html 与 lessons/*.html
```

改样式只动 `assets/*.css`，不需要重新生成页面。

## 内容校验

```bash
python scripts/validate_content.py       # 执行每段示例代码，比对预期输出
python scripts/check_project_code.py     # 项目代码可编译性检查
```

## 说明与限制

- 页面**不执行 Python**：判分基于预校验答案 + 浏览器端比对；「写代码」类任务提供参考解法与自检清单。
- 学习进度**不持久化**（无账号体系），刷新后练习状态归零。
- 字体使用 Google Fonts（Nunito / JetBrains Mono），离线时回退系统字体。
- 设计语言参考 Duolingo 公开设计体系文档，吉祥物「小蟒」为本站自绘。
