# -*- coding: utf-8 -*-
"""专项检查：项目代码（starter / solution）是否语法可编译。

示例代码、predict、fix 的正确解法已被 validate_content.py 真实执行过，
但课末项目的 starter / solution 之前没人管 —— 这里补上：
  1) compile() 检查语法（不执行，避免 input() 阻塞、文件依赖）
  2) 顺带扫一遍代码里的全角标点（中文引号/逗号/冒号/括号），这是新手最常踩的坑
"""
import json
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "content")
FULLWIDTH = {
    "“": '"', "”": '"', "‘": "'", "’": "'",
    "，": ",", "：": ":", "；": ";", "（": "(", "）": ")",
    "！": "!", "？": "?", "＝": "=", "＋": "+", "－": "-",
}

def code_fields(data):
    """产出 (位置描述, 代码) —— 只针对「必须能跑」的代码字段。

    刻意不检查 choice / fix 的 code：那两类题就是让学生找错的，
    语法错误是题目本身，不是缺陷。fix 的正确写法(good)仍然要检查。
    """
    for i, sec in enumerate(data.get("sections") or [], 1):
        demo = sec.get("demo") or {}
        if demo.get("code"):
            yield ("section%d.demo" % i, demo["code"])
        for j, ex in enumerate(sec.get("exercises") or [], 1):
            t = ex.get("type")
            if t == "predict" and ex.get("code"):
                yield ("section%d.ex%d.code" % (i, j), ex["code"])
            if ex.get("good"):
                yield ("section%d.ex%d.good" % (i, j), ex["good"])
    for j, ex in enumerate(data.get("review") or [], 1):
        if ex.get("type") == "predict" and ex.get("code"):
            yield ("review%d.code" % j, ex["code"])
        if ex.get("good"):
            yield ("review%d.good" % j, ex["good"])
    proj = data.get("project") or {}
    for key in ("starter", "solution"):
        if proj.get(key):
            yield ("project." + key, proj[key])

def main():
    files = sorted(f for f in os.listdir(ROOT) if re.match(r"^L\d\d\.json$", f))
    problems = []
    for fn in files:
        with open(os.path.join(ROOT, fn), encoding="utf-8") as f:
            data = json.load(f)
        for where, code in code_fields(data):
            # 1) 语法编译
            try:
                compile(code, "<%s>" % where, "exec")
            except SyntaxError as e:
                line = (code.split("\n")[e.lineno - 1] if e.lineno and e.lineno <= len(code.split("\n")) else "")
                problems.append((fn, where, "语法错误", "line %s: %s | %s" % (e.lineno, e.msg, line.strip()[:80])))
            # 2) 全角标点：只在「不可能合法」的位置报错（注释和字符串里的中文标点不算问题）
            for line_no, line in enumerate(code.split("\n"), 1):
                stripped = line.strip()
                if stripped.startswith("#"):
                    continue                                   # 注释里的全角标点无所谓
                # 去掉字符串字面量后再看，避免把 print("加：") 误判
                no_str = re.sub(r'"[^"]*"|\'[^\']*\'', '""', line)
                bad = [c for c in ("“", "”", "‘", "’", "（", "）", "：", "；") if c in no_str]
                if bad:
                    problems.append((fn, where, "全角标点", "第 %d 行含 %s —— %s" % (
                        line_no, "".join(bad), stripped[:70])))
        # 项目必需字段
        proj = data.get("project") or {}
        for k in ("name", "brief", "requirements", "steps", "solution", "acceptance"):
            if not proj.get(k):
                problems.append((fn, "project", "缺字段", k))

    if not problems:
        print("项目代码检查：全部可编译，未发现全角标点 ✅")
        return
    seen = set()
    for p in problems:
        key = (p[0], p[1], p[2])
        if key in seen:
            continue
        seen.add(key)
        print("[%s] %s @ %s — %s" % (p[2], p[0], p[1], p[3]))
    print("\n合计 %d 类问题" % len(seen))

if __name__ == "__main__":
    main()
