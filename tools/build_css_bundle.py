"""Build the shared stylesheet bundle and fingerprint its URL in static pages."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [
    ROOT / "vendor/fa/css/all.min.css",
    ROOT / "vendor/aos.css",
    ROOT / "css/style.css",
    ROOT / "css/animations.css",
]
OUTPUT = ROOT / "css/bundle.css"

parts = []
for source in SOURCES:
    text = source.read_text(encoding="utf-8")
    if source.name == "all.min.css":
        # The bundle lives under /css; point Font Awesome fonts back to /vendor.
        text = text.replace("../webfonts/", "/vendor/fa/webfonts/")
    parts.append(f"/* Source: {source.relative_to(ROOT)} */\n{text.strip()}\n")
bundle = "\n\n".join(parts)
OUTPUT.write_text(bundle, encoding="utf-8")
fingerprint = hashlib.sha256(bundle.encode("utf-8")).hexdigest()[:12]

for page in ROOT.glob("*.html"):
    html = page.read_text(encoding="utf-8")
    updated = re.sub(r"/css/bundle\.css\?v=[^\"']+", f"/css/bundle.css?v={fingerprint}", html)
    if updated != html:
        page.write_text(updated, encoding="utf-8")

print(f"Built {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size:,} bytes); URL fingerprint {fingerprint}")
