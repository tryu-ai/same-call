"""Browser smoke test. Accept a deployed URL or default to the local offline page."""

from pathlib import Path
from tempfile import TemporaryDirectory
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = sys.argv[1] if len(sys.argv) > 1 else (ROOT / "index.html").as_uri()
if not URL.startswith(("file:", "https://", "http://127.0.0.1")):
    raise ValueError("page URL")


def run(browser, w, lang):
    ctx = browser.new_context(
        viewport={"width": w, "height": 860}, accept_downloads=True
    )
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )
    seen = []
    page.on("request", lambda r: seen.append(r.url.split("#")[0]))

    def get(n):
        return page.locator("#" + n)

    def content(n):
        return get(n).inner_text()

    def fit():
        overflow = page.evaluate(
            """()=>Array.from(document.querySelectorAll('main,header,.paper,.rrow,.chapter,.filters,.duo,.work,.matrix,.hero,.plots,.blended,.print,.top,.intro,.answer,.label')).filter(x=>x.offsetWidth&&x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollWidth,x.clientWidth])"""
        )
        assert not overflow, (w, lang, overflow)
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth"), (
            w,
            lang,
            "root",
        )

    def give(txt):
        get("file").set_input_files(
            dict(name="private-case.csv", mimeType="text/csv", buffer=txt.encode())
        )
        page.wait_for_function(
            "()=>!document.querySelector('#status').textContent.match(/Reading|读取中/)"
        )

    def download(id_):
        with page.expect_download() as pending:
            get(id_).click()
        with TemporaryDirectory() as temp:
            path = Path(temp) / "sample.csv"
            pending.value.save_as(path)
            return path.read_bytes()

    page.goto(URL + "#" + lang, wait_until="load")
    assert page.evaluate("document.documentElement.lang").startswith(lang)
    assert page.evaluate("window.scrollY") == 0
    assert seen == [URL], seen
    ctx.set_offline(True)
    assert [
        e.strip().split("/")[0].strip()
        for e in page.locator("#gallery .num").all_inner_texts()
    ] == ["338", "88"]
    for k in ["scope", "blended", "matrixNote", "review-answer"]:
        assert len(content(k)) > 2, k
    assert (
        "60%" in content("percent")
        and "9.52%" in content("blended")
        and "9.89%" in content("blended")
    )
    assert "100" in content("review-answer") and "300" in content("review-answer")
    assert len(page.locator(".scopeLinks .warn").all()) == 3
    assert "80" in content("duo") and "49" in content("duo")
    assert page.locator(".rrow.data").count() == 6
    fit()
    get("solo").click()
    assert content("gallery").count("786") == 2 and "67" in content("explain")
    get("joint").click()
    get("share").fill("100")
    assert "6.00%" in content("blended")
    get("focus").select_option("en")
    assert "28.67%" in content("blended")
    get("locale").select_option("zh")
    get("area").select_option("airline")
    assert "50" in content("scope")
    for r in ["T", "I", "G", "TI", "TG", "IG", "TIG"]:
        get("rule").select_option(r)
        assert sum(int(x) for x in page.locator("#duo td").all_text_contents()) == 50
        if r == "T":
            assert page.locator(".scopeLinks .warn").count() == 0
    get("reset").click()
    page.locator("#all summary").first.click()
    page.locator("#vs .warn").first.click()
    assert get("old").input_value() == "2" and get("new").input_value() == "4"
    get("flip").click()
    assert get("old").input_value() == "4" and get("new").input_value() == "2"
    get("old").select_option("2")
    assert get("new").input_value() != "2"
    get("back").click()
    get("review-flag").select_option("interruption")
    assert "93" in content("review-answer")
    get("review-min").fill("-1")
    assert get("review-answer").evaluate('e=>e.classList.contains("invalid")')
    get("review-min").fill("2")
    get("review-times").fill("2")
    assert "372" in content("review-answer")
    get("headers").locator("summary").click()
    get("example").click()
    assert "12" in content("status") and "3" in content("localReview-answer")
    assert (
        download("download").decode().replace("\r\n", "\n")
        == (ROOT / "example.csv").read_text()
    )
    q = download("queue").decode().splitlines()
    assert [x.split(",")[1] for x in q[1:]] == ["lost", "unknown", "tool"]
    fit()
    get("langZh" if lang == "en" else "langEn").click()
    assert "12" in content("status")
    fit()
    get("mine").select_option("T")
    assert "8,lost" in download("queue").decode()
    give("case,task,interaction,generation\n1,1,1,1\n")
    assert (
        get("queue").is_disabled()
        and "private-case" not in page.locator("body").inner_text()
    )
    give("case,task,interaction,generation\n1,1,1,1\n2,1,0,1\n")
    get("mine").select_option("TIG")
    assert "2,fail" in download("queue").decode()
    for bad in [
        "case,task,interaction,generation\n1,1,0,1,EXTRA",
        "case,task,interaction,generation\n2,1,0,1",
        "case,task,interaction,generation\n1,1,0,=bad",
        "case,task,interaction,generation\n",
        "x" * 3000001,
    ]:
        give(bad)
        assert get("localResult").is_hidden() and get("queue").is_disabled()
        assert get("status").evaluate('el=>el.classList.contains("caution")')
        assert "EXTRA" not in page.locator("body").inner_text()
    get("example").click()
    get("clear").click()
    assert get("localResult").is_hidden() and not get("file").input_value()
    assert content("localMatrix") == "" and not get("localReview").text_content()
    assert (
        not page.evaluate("localStorage.length+sessionStorage.length")
        if URL.startswith("file:")
        else True
    )
    fit()
    assert not errors, errors[:1]
    assert seen == [URL], seen
    print(
        "OK",
        w,
        lang,
        "offline navigation, filters, matching, CSV and no further requests",
        flush=True,
    )
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        for w in [1360, 820, 390, 320]:
            for lang in ("en", "zh"):
                run(browser, w, lang)
        ctx = browser.new_context(viewport=dict(width=390, height=750))
        page = ctx.new_page()
        for part in ("own", "moves", "all"):
            page.goto(URL + "#" + part + "-zh")
            page.wait_for_function(
                "id=>Math.abs(document.getElementById(id).getBoundingClientRect().top)<2",
                arg=part,
                timeout=4500,
            )
        print("OK direct links", flush=True)
        browser.close()
