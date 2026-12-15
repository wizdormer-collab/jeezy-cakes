#!/usr/bin/env python3
"""
Build distribution artifacts for the Jeezy Cakes scroll-story site.

  dist/jeezy-cakes-preview.html  Single self-contained file: all CSS, JS,
                                 Lenis, the woff2 fonts and every image are
                                 inlined (data URIs). Opens and renders
                                 anywhere — even offline or in a sandboxed
                                 preview (e.g. a Claude artifact). Makes no
                                 network requests at all.
  dist/jeezy-cakes.zip           The plain source project for attaching.

Run:  python3 build-preview.py
"""
import base64
import mimetypes
import pathlib
import re
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent
DIST = ROOT / "dist"

# motion library is self-hosted in vendor/ (no CDN dependency at runtime)
VENDOR_LIBS = [
    "vendor/lenis-1.1.13.min.js",
]

MIME_BY_EXT = {
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".json": "application/json",
}


def to_data_uri(raw: bytes, suffix: str) -> str:
    mime = MIME_BY_EXT.get(suffix.lower()) or mimetypes.guess_type("x" + suffix)[0] \
        or "application/octet-stream"
    return "data:%s;base64,%s" % (mime, base64.b64encode(raw).decode("ascii"))


def file_data_uri(path: pathlib.Path) -> str:
    return to_data_uri(path.read_bytes(), path.suffix)


def inline_css(css: str) -> str:
    """Inline the local woff2 files referenced by styles.css (data URIs)."""
    def repl(m):
        rel = m.group(1)                     # e.g. ../fonts/italiana-400.woff2
        path = (ROOT / "css" / rel).resolve()
        if not path.is_file():
            print("  ! missing font: %s" % rel, file=sys.stderr)
            return m.group(0)
        return 'url("%s")' % file_data_uri(path)
    return re.sub(r'url\("(\.\./fonts/[^"]+)"\)', repl, css)


def build_preview() -> pathlib.Path:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
    js = (ROOT / "js" / "script.js").read_text(encoding="utf-8")

    # 1. favicon -> data URI
    html = html.replace('href="images/favicon.png"',
                        'href="%s"' % file_data_uri(ROOT / "images" / "favicon.png"))

    # 2. local stylesheet -> inlined <style> (fonts become data URIs)
    html = html.replace('<link rel="stylesheet" href="css/styles.css">',
                        "<style>\n%s\n</style>" % inline_css(css))

    # 3. content <img src="images/..."> -> data URIs
    def html_image(m):
        rel = m.group(1)
        path = ROOT / rel
        if not path.is_file():
            print("  ! missing image: %s" % rel, file=sys.stderr)
            return m.group(0)
        return 'src="%s"' % file_data_uri(path)
    html = re.sub(r'src="(images/[^"]+)"', html_image, html)

    # 4. drop the deferred vendor/site script tags from <head> (inlined below)
    for tag_src in VENDOR_LIBS + ["js/script.js"]:
        html = re.sub(r'\s*<script defer src="%s"></script>' % re.escape(tag_src),
                      "", html)

    # 5. image paths in script.js -> data URIs (skip non-files such as
    #    the 'images/' path prefix used to build sprite URLs)
    def js_image(m):
        rel = m.group(1)
        path = ROOT / rel
        if not path.is_file():
            return m.group(0)               # leave prefixes/missing files alone
        return "'%s'" % file_data_uri(path)
    js = re.sub(r"'(images/[^']+)'", js_image, js)

    # 6. inline all scripts, in order, just before </body>
    libs = []
    for rel in VENDOR_LIBS:
        src = (ROOT / rel).read_text(encoding="utf-8")
        src = src.replace("</script", "<\\/script")   # keep the HTML parser out
        libs.append("<script>\n/* inlined: %s */\n%s\n</script>"
                    % (rel, src))
    js = js.replace("</script", "<\\/script")
    libs.append("<script>\n/* inlined: js/script.js */\n%s\n</script>" % js)

    marker = "</body>"
    if marker not in html:
        print("error: no </body> in index.html", file=sys.stderr)
        sys.exit(1)
    html = html.replace(marker, "\n  " + "\n  ".join(libs) + "\n" + marker, 1)

    DIST.mkdir(exist_ok=True)
    out = DIST / "jeezy-cakes-preview.html"
    out.write_text(html, encoding="utf-8")
    return out


def build_zip() -> pathlib.Path:
    DIST.mkdir(exist_ok=True)
    out = DIST / "jeezy-cakes.zip"
    members = ["index.html", "README.md", "CREDITS.md", "REPORT.md",
               "build-preview.py",
               "css/styles.css", "js/script.js",
               "tools/prepare_assets.py"]
    for folder in ("images", "vendor", "fonts"):
        members += sorted(str(p.relative_to(ROOT))
                          for p in (ROOT / folder).iterdir() if p.is_file())
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in members:
            zf.write(ROOT / rel, arcname="jeezy-cakes/" + rel)
    return out


if __name__ == "__main__":
    print("building…")
    preview = build_preview()
    print("  preview: %s (%.0f KB)" % (preview, preview.stat().st_size / 1024))
    zf = build_zip()
    print("  zip:     %s (%.0f KB)" % (zf, zf.stat().st_size / 1024))
