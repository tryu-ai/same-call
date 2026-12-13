"""Optional thumbnail from the released page. Requires Playwright and Chromium."""

import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

D = Path(__file__).resolve().parent
STYLE = """
header.top{border:none;position:absolute;top:45px;left:46px;height:42px;width:auto}
header .word{font-size:26px}
.top nav,.top .switch,.intro .row,.strip,.chapter,footer,.print .switch{display:none}
.hero{margin:0 auto;padding:0;height:630px;width:1108px;grid-template-columns:1fr 1.16fr;gap:39px}
.hero .intro{padding-top:60px}
.print{padding:23px 24px}
.print .mini{font-size:14px}
.plots{margin:13px 0}
.dots{margin:9px 0}
.num{font-size:49px}
.num small{font-size:18px}
.plots figcaption{font-size:21px}
h1{font-size:81px;margin-top:27px}
.label{font-size:15px}
.lead{font-size:24px;margin:30px 0}
.intro .note{font-size:15px}
.keys,.miniCount,.legend{font-size:14px}
.keys{gap:7px 15px}
"""
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", default="chrome")
    with sync_playwright() as p:
        b = p.chromium.launch(channel=parser.parse_args().channel)
        page = b.new_page(
            viewport={"width": 1200, "height": 630}, reduced_motion="reduce"
        )
        page.goto((D / "index.html").as_uri() + "#en")
        page.add_style_tag(content=STYLE)
        assert "338" in page.locator("#gallery").inner_text()
        assert 0 <= page.locator(".print").bounding_box()["y"] <= 90
        page.screenshot(path=D / "preview.png")
        b.close()
