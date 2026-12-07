"""Check a built site: local links/assets, search index, feeds, and metadata.
Usage: python scripts/check_site.py [--url https://example.com] [--baseurl /blog]
"""
import argparse
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.refs, self.ids, self.canonical = [], set(), []
        self.feed(text)
    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical.append(attrs.get("href", ""))
        for attr in ("href", "src"):
            if attrs.get(attr) and tag in ("a", "img", "script", "link"):
                self.refs.append((tag, attrs[attr]))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="https://cevalokas.github.io")
    parser.add_argument("--baseurl", default="")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1] / "_site"
    origin = args.url.rstrip("/")
    base = args.baseurl.rstrip("/")
    errors = []
    pages = {p: Page(p.read_text(encoding="utf-8")) for p in root.rglob("*.html")}
    def resolve(raw, source_url):
        parsed = urlsplit(urljoin(source_url, raw.replace(chr(92), "/")))
        if parsed.scheme not in ("http", "https") or parsed.netloc != urlsplit(origin).netloc:
            return None, None
        path = unquote(parsed.path)
        if base and not (path == base or path.startswith(base + "/")):
            return None, "outside baseurl: " + raw
        target = root / path[len(base):].lstrip("/")
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            return None, "missing: " + raw
        return target, None

    for path, page in pages.items():
        source = origin + base + "/" + path.relative_to(root).as_posix()
        if path.name == "index.html":
            source = source[:-10]
        if not page.canonical or any(not c.startswith(origin + base + "/") for c in page.canonical):
            errors.append(str(path.relative_to(root)) + ": incorrect canonical")
        for tag, raw in page.refs:
            target, error = resolve(raw, source)
            if error:
                errors.append(str(path.relative_to(root)) + ": " + error)
            # Validate table-of-contents links without judging historical external anchors.
            if raw.startswith("#") and len(raw) > 1 and unquote(raw[1:]) not in page.ids:
                errors.append(str(path.relative_to(root)) + ": missing anchor " + raw)

    posts = json.loads((root / "search.json").read_text(encoding="utf-8"))
    if not posts or len({p["url"] for p in posts}) != len(posts):
        errors.append("Search index is empty or contains duplicate URLs")
    for post in posts:
        _, error = resolve(post["url"], origin + base + "/")
        if error:
            errors.append("Search index: " + error)
    for name in ("feed.xml", "sitemap.xml"):
        tree = ElementTree.parse(root / name)
        for element in tree.iter():
            if element.tag.split("}")[-1] in ("loc", "link", "guid") and element.text:
                if not element.text.startswith(origin + base + "/"):
                    errors.append(name + ": incorrect absolute URL " + element.text)
    for name in ("AGENTS.md", "README.md", "Gemfile", "tools", "scripts", "vendor"):
        if (root / name).exists():
            errors.append("Build leaked source-only path: " + name)
    if errors:
        for error in sorted(set(errors)):
            print(error)
        return 1
    print(f"PASS: {len(pages)} HTML pages, {len(posts)} searchable posts, local links/assets, anchors, RSS, sitemap, source exclusions; baseurl={base or '/'}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
