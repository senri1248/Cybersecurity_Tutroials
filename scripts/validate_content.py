# -*- coding: utf-8 -*-
"""课程内容校验器：结构检查 + 真实执行代码核对预期输出。

用法:
  python validate_content.py            # 只报告
  python validate_content.py --fix      # 把确定性的输出不一致自动改回真实输出
"""
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "content")
PYEXE = sys.executable

# 含这些片段的代码输出不确定，跳过严格比对
NONDET = ("input(", "random.", "datetime.now", "datetime.today", "time.time", "uuid", "os.listdir", "glob.")

VALID_TYPES = {"predict", "choice", "fill", "fix"}


def run_code(code, timeout=10):
    """在独立进程执行代码，返回 (status, stdout, stderr)。"""
    fd, path = tempfile.mkstemp(suffix=".py")
    os.close(fd)
    with open(path, "w", encoding="utf-8") as f:
        f.write(code)
    env = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONDONTWRITEBYTECODE="1")
    try:
        p = subprocess.run(
            [PYEXE, path],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            env=env,
            stdin=subprocess.DEVNULL,
        )
        return ("ok" if p.returncode == 0 else "error", p.stdout, p.stderr)
    except subprocess.TimeoutExpired:
        return ("timeout", "", "执行超时")
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


def norm(text):
    text = (text or "").replace("\r\n", "\n")
    lines = [ln.rstrip() for ln in text.split("\n")]
    return "\n".join(lines).strip("\n")


def is_nondet(code):
    return any(k in code for k in NONDET)


def check_exercise(ex, where, issues, fixes, file, idx):
    if not isinstance(ex, dict):
        issues.append((file, where, "结构", "练习题不是对象"))
        return False
    t = ex.get("type")
    if t not in VALID_TYPES:
        issues.append((file, where, "结构", "type 非法: %r" % (t,)))
        return False
    ok = True
    if not (ex.get("q") or "").strip():
        issues.append((file, where, "结构", "缺少题干 q"))
        ok = False
    if not (ex.get("explain") or "").strip():
        issues.append((file, where, "结构", "缺少解析 explain"))
        ok = False

    code = ex.get("code") or ""
    nondet = is_nondet(code)

    if t == "choice":
        opts = ex.get("options") or []
        if len(opts) < 2:
            issues.append((file, where, "结构", "choice 选项少于 2 个"))
            ok = False
        for i, o in enumerate(opts):
            if not isinstance(o, dict) or not (o.get("text") or "").strip():
                issues.append((file, where, "结构", "选项 %d 缺 text" % i))
                ok = False
            elif not (o.get("why") or "").strip():
                issues.append((file, where, "结构", "选项 %d 缺 why" % i))
                ok = False
        a = ex.get("answer")
        if not isinstance(a, int) or not (0 <= a < max(1, len(opts))):
            issues.append((file, where, "结构", "answer 下标越界: %r" % (a,)))
            ok = False

    elif t == "fill":
        acc = ex.get("accept") or []
        if not isinstance(acc, list) or not acc:
            issues.append((file, where, "结构", "fill 缺少 accept"))
            ok = False
        elif not any(str(x).strip() for x in acc):
            issues.append((file, where, "结构", "fill 的 accept 全是空串"))
            ok = False
        blanks = code.count("____")
        if blanks == 0:
            issues.append((file, where, "结构", "fill 的 code 里没有 ____ 占位"))
            ok = False
        elif blanks > 1:
            issues.append((file, where, "提示", "fill 有 %d 个空，但 accept 只判一个" % blanks))

    elif t == "predict":
        if not code.strip():
            issues.append((file, where, "结构", "predict 缺少 code"))
            ok = False
        exp = norm(ex.get("expected"))
        if not exp:
            issues.append((file, where, "结构", "predict 缺少 expected"))
            ok = False
        elif code.strip() and not nondet:
            status, out, err = run_code(code)
            if status == "error":
                issues.append((file, where, "代码报错", (err.strip().split("\n")[-1] if err.strip() else "?")))
            elif status == "timeout":
                issues.append((file, where, "代码超时", ""))
            elif norm(out) != exp:
                issues.append((file, where, "输出不符", "预期=%r 实际=%r" % (exp[:90], norm(out)[:90])))
                fixes.append((file, idx, ex, norm(out)))

    elif t == "fix":
        good = ex.get("good") or ""
        if not (code.strip() and good.strip()):
            issues.append((file, where, "结构", "fix 缺少 code 或 good"))
            ok = False
        elif not is_nondet(good):
            status, out, err = run_code(good)
            if status != "ok":
                issues.append((file, where, "正确解法报错",
                               err.strip().split("\n")[-1] if err.strip() else "?"))
    return ok


def main():
    do_fix = "--fix" in sys.argv
    files = sorted(f for f in os.listdir(ROOT) if re.match(r"^L\d\d\.json$", f))
    issues = []
    fixes = []
    totals = {"exercises": 0, "lessons": 0}
    rows = []

    for fn in files:
        path = os.path.join(ROOT, fn)
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            issues.append((fn, "-", "JSON 解析失败", str(e)[:160]))
            continue

        totals["lessons"] += 1
        for key in ("id", "track", "title", "tagline", "minutes", "xp", "goals", "sections", "review", "project"):
            if key not in data:
                issues.append((fn, "-", "结构", "缺少顶层字段 %s" % key))
        proj = data.get("project") or {}
        for key in ("name", "brief", "requirements", "solution", "acceptance"):
            if not proj.get(key):
                issues.append((fn, "project", "结构", "缺少 project.%s" % key))

        types = {}
        n_ex = 0
        secs = data.get("sections") or []
        for si, sec in enumerate(secs, 1):
            for key in ("title", "body", "points", "demo", "exercises"):
                if key not in sec:
                    issues.append((fn, "section%d" % si, "结构", "缺少 %s" % key))
            demo = sec.get("demo") or {}
            dcode, dout = demo.get("code") or "", demo.get("output") or ""
            if dcode.strip() and dout.strip() and not is_nondet(dcode):
                status, out, err = run_code(dcode)
                if status != "ok":
                    issues.append((fn, "section%d.demo" % si, "示例代码报错",
                                   err.strip().split("\n")[-1] if err.strip() else "?"))
                elif norm(out) != norm(dout):
                    issues.append((fn, "section%d.demo" % si, "示例输出不符",
                                   "文档=%r 实际=%r" % (norm(dout)[:80], norm(out)[:80])))
                    fixes.append((fn, -si, None, norm(out), "demo", si))
            exs = sec.get("exercises") or []
            if len(exs) < 4:
                issues.append((fn, "section%d" % si, "数量不足", "本节只有 %d 题（要求≥4）" % len(exs)))
            for ei, ex in enumerate(exs, 1):
                n_ex += 1
                types[ex.get("type")] = types.get(ex.get("type"), 0) + 1
                check_exercise(ex, "section%d.ex%d" % (si, ei), issues, fixes, fn, None)
        rev = data.get("review") or []
        if len(rev) < 8:
            issues.append((fn, "review", "数量不足", "综合练习只有 %d 题（要求≥8）" % len(rev)))
        for ei, ex in enumerate(rev, 1):
            n_ex += 1
            types[ex.get("type")] = types.get(ex.get("type"), 0) + 1
            check_exercise(ex, "review%d" % ei, issues, fixes, fn, None)

        totals["exercises"] += n_ex
        rows.append((data.get("id", fn), len(secs), n_ex, len(rev),
                     " ".join("%s%d" % (k, v) for k, v in sorted(types.items()))))

    print("=" * 78)
    print("课程: %d 课 | 练习总数: %d" % (totals["lessons"], totals["exercises"]))
    print("=" * 78)
    print("%-5s %-8s %-7s %-6s %s" % ("课号", "知识点节", "总题数", "综合", "题型分布"))
    for r in rows:
        print("%-5s %-8s %-7s %-6s %s" % r)

    print("\n" + "=" * 78)
    if not issues:
        print("结构检查与代码执行核对：全部通过 ✅")
    else:
        print("发现 %d 个问题：" % len(issues))
        by_kind = {}
        for it in issues:
            by_kind[it[2]] = by_kind.get(it[2], 0) + 1
        print("分类: " + ", ".join("%s=%d" % kv for kv in sorted(by_kind.items())))
        print("-" * 78)
        for it in issues[:120]:
            print("[%s] %s @ %s\n    %s: %s" % (it[2], it[0], it[1], "", it[3]))
        if len(issues) > 120:
            print("... 还有 %d 条未显示" % (len(issues) - 120))

    if do_fix:
        by_file = {}
        for fx in fixes:
            by_file.setdefault(fx[0], []).append(fx)
        changed = 0
        for fn, items in by_file.items():
            path = os.path.join(ROOT, fn)
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            for it in items:
                if it[4] == "demo":
                    data["sections"][it[5] - 1]["demo"]["output"] = it[3]
                    changed += 1
                elif it[2] is not None:
                    it[2]["expected"] = it[3]
                    changed += 1
            with open(path, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        print("\n已按真实运行结果修正 %d 处预期输出。" % changed)


if __name__ == "__main__":
    main()
