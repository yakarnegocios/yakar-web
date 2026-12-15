"""Check local paths, HTML anchors and duplicate IDs without contacting send endpoints."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse, unquote
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://yakarnegocios.github.io/yakar-web/"
PREFIX = urlparse(SITE).path

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.links = []
        self.canonicals = []
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if "id" in values:
            self.ids.append(values["id"])
        if tag == "link" and values.get("rel") == "canonical":
            self.canonicals.append(values.get("href"))
        if tag == "meta":
            key = values.get("name") or values.get("property")
            if key:
                self.meta[key] = values.get("content") or ""
        for attr in ("href", "src"):
            if values.get(attr):
                self.links.append(values[attr])

pages = {}
for file in sorted([*ROOT.glob("*.html"), *(ROOT / "perspectiva").glob("*.html")]):
    name = file.relative_to(ROOT).as_posix()
    page = Page()
    page.feed((ROOT / name).read_text())
    pages[name] = page
errors, external, count = [], set(), 0
for name, page in pages.items():
    if len(page.ids) != len(set(page.ids)):
        errors.append(f"{name}: ID duplicado")
    for link in page.links:
        url = urlparse(urljoin(SITE + name, link))
        if url.scheme not in ("https", "http"):
            continue
        if url.netloc != urlparse(SITE).netloc or not url.path.startswith(PREFIX):
            external.add(link)
            continue
        target = unquote(url.path[len(PREFIX):])
        if not target or target.endswith("/"):
            target += "index.html"
        if not (ROOT / target).is_file():
            errors.append(f"{name}: no existe {link}")
        elif url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
            errors.append(f"{name}: ancla inexistente {link}")
        count += 1

namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
sitemap = ET.parse(ROOT / "sitemap.xml")
locations = [node.text.strip() for node in sitemap.findall("s:url/s:loc", namespace) if node.text]
if not locations or len(set(locations)) != len(locations):
    errors.append("sitemap.xml: URLs vacías o duplicadas")
for address in locations:
    url = urlparse(address)
    if not address.startswith(SITE) or url.query or url.fragment:
        errors.append(f"sitemap.xml: URL fuera del sitio o con parámetros: {address}")
        continue
    target = unquote(url.path[len(PREFIX):])
    if not target or target.endswith("/"):
        target += "index.html"
    page = pages.get(target)
    if not page:
        errors.append(f"sitemap.xml: página no disponible: {target}")
        continue
    if page.canonicals != [address]:
        errors.append(f"{target}: canonical distinto del sitemap o duplicado")
    if not page.meta.get("description", "").strip():
        errors.append(f"{target}: falta meta descripción")
    if "noindex" in page.meta.get("robots", "").lower().replace(",", " ").split():
        errors.append(f"{target}: noindex incompatible con sitemap")
    if page.meta.get("og:url") and page.meta["og:url"] != address:
        errors.append(f"{target}: og:url distinto del canonical")
    share_url = page.meta.get("og:image", "")
    if share_url.startswith(SITE) and not (ROOT / unquote(urlparse(share_url).path[len(PREFIX):])).is_file():
        errors.append(f"{target}: imagen para compartir inexistente")
print(json.dumps({"internal_references_checked": count, "sitemap_urls_checked": len(locations), "errors": errors, "external_urls": sorted(external)}, ensure_ascii=False, indent=2))
raise SystemExit(bool(errors))
