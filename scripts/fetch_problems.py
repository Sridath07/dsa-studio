import json
import re
import html
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHEET_PATH = ROOT / "src" / "data" / "sheet.json"
OUT_PATH = ROOT / "src" / "data" / "fetched_problems.json"


def html_to_text(raw_html: str) -> str:
    if not raw_html:
        return ""
    s = raw_html
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"</p>", "\n\n", s, flags=re.I)
    s = re.sub(r"</li>", "\n", s, flags=re.I)
    s = re.sub(r"<li[^>]*>", "• ", s, flags=re.I)
    s = re.sub(r"</pre>", "\n", s, flags=re.I)
    s = re.sub(r"<sup[^>]*>(.*?)</sup>", r"^\1", s, flags=re.I | re.S)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def extract_slug(lc_url: str) -> str | None:
    if not lc_url:
        return None
    m = re.search(r"leetcode\.com/problems/([a-z0-9-]+)", lc_url, re.I)
    return m.group(1) if m else None


def parse_examples_and_constraints(text: str):
    examples = []
    constraints = []

    # Split off Constraints section if present
    main_part = text
    c_match = re.search(r"\nConstraints:\s*\n", text, flags=re.I)
    if c_match:
        main_part = text[: c_match.start()].strip()
        c_text = text[c_match.end() :].strip()
        for line in c_text.splitlines():
            line = line.strip("• \t")
            if line and not line.lower().startswith("follow-up") and not line.lower().startswith("follow up"):
                constraints.append(line)

    # Extract Example blocks
    ex_pattern = re.compile(
        r"Example\s*\d*:\s*\n(.*?)(?=\nExample\s*\d*:|\Z)",
        flags=re.I | re.S,
    )
    desc = main_part
    first_ex = re.search(r"\nExample\s*\d*:\s*\n", main_part, flags=re.I)
    if first_ex:
        desc = main_part[: first_ex.start()].strip()

    for m in ex_pattern.finditer(main_part):
        block = m.group(1).strip()
        inp_m = re.search(r"Input:\s*(.*?)(?=\nOutput:|\Z)", block, flags=re.I | re.S)
        out_m = re.search(r"Output:\s*(.*?)(?=\nExplanation:|\Z)", block, flags=re.I | re.S)
        exp_m = re.search(r"Explanation:\s*(.*)", block, flags=re.I | re.S)
        if inp_m or out_m:
            examples.append(
                {
                    "input": inp_m.group(1).strip() if inp_m else "",
                    "output": out_m.group(1).strip() if out_m else "",
                    **({"explanation": exp_m.group(1).strip()} if exp_m else {}),
                }
            )

    return desc, examples, constraints


def fetch_one(item):
    slug = extract_slug(item.get("lc", ""))
    if not slug:
        return item["id"], None
    query = (
        'query q($t: String!) { question(titleSlug: $t) '
        '{ title content hints } }'
    )
    payload = json.dumps({"query": query, "variables": {"t": slug}}).encode("utf-8")
    req = urllib.request.Request(
        "https://leetcode.com/graphql",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            "Referer": "https://leetcode.com/",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        q = (data.get("data") or {}).get("question")
        if not q or not q.get("content"):
            return item["id"], None
        text = html_to_text(q["content"])
        desc, examples, constraints = parse_examples_and_constraints(text)
        hints = [html_to_text(h) for h in (q.get("hints") or []) if h]
        return item["id"], {
            "description": desc or text,
            "examples": examples,
            "constraints": constraints,
            "hints": hints,
        }
    except Exception:
        return item["id"], None


def main():
    sheet = json.loads(SHEET_PATH.read_text(encoding="utf-8"))
    items = [x for x in sheet["items"] if x.get("lc")]
    print(f"Fetching {len(items)} LeetCode problems...")
    results = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(fetch_one, it) for it in items]
        for fut in as_completed(futures):
            pid, detail = fut.result()
            if detail:
                results[str(pid)] = detail
    OUT_PATH.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(results)} / {len(items)} problem statements to {OUT_PATH}")


if __name__ == "__main__":
    main()
