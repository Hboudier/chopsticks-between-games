"""Browser integration test on desktop Chromium and iPhone-emulated WebKit.

Install: python -m pip install playwright
Then: python -m playwright install chromium webkit
Run: python tests/browser_smoke.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import re

URL = (Path(__file__).resolve().parents[1] / "docs" / "index.html").as_uri()


def check(browser, options, touch=False):
    context = browser.new_context(**options)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    def press(locator):
        if touch:
            locator.tap()
        else:
            locator.click()
    def click_id(id):
        press(page.locator("#"+id))
    def hand(player, index):
        return page.locator(("#human" if player==1 else "#opponent") + f' [data-index="{index}"]')
    def start(mode, limit=5, splits="balanced", difficulty="perfect"):
        click_id("play-friend" if mode=="local" else "play-computer")
        page.locator("#limit").select_option(str(limit))
        page.locator("#splits").select_option(splits)
        if mode=="computer":
            page.locator(f'input[name=difficulty][value={difficulty}]').check()
        click_id("new")
        expect(page.locator("#arena")).to_be_visible()
    def move(n,source,target,expected):
        press(hand(n,source))
        press(hand(3-n,target))
        expect(page.locator("#turn-count")).to_have_text(f"{expected} move"+("" if expected==1 else "s"))
    def reach_odd():
        for i,(source,target) in enumerate([(0,0),(1,0),(1,0),(1,0)]):
            move(1+i%2,source,target,i+1)
    def no_overflow():
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    expect(page.locator("#home")).to_be_visible()
    expect(page.locator("#arena")).to_be_hidden()
    no_overflow()
    click_id("sound")
    expect(page.locator("#sound")).to_have_attribute("aria-pressed","true")
    click_id("sound")
    click_id("open-lab")
    expect(page.locator("#graph-stats")).to_contain_text("202 positions")
    expect(page.locator("#lab-result")).to_contain_text("draw under perfect play")
    canvas=page.locator("#graph-canvas")
    before=canvas.evaluate("(el) => el.toDataURL()")
    click_id("zoom-in")
    assert canvas.evaluate("(el) => el.toDataURL()") != before
    click_id("graph-current")
    expect(page.locator("#graph-outcome")).to_contain_text("current position")
    press(page.locator("#graph-moves button").first)
    expect(page.locator("#graph-outcome")).not_to_contain_text("current position")
    page.locator("#lab-limit").select_option("10")
    assert page.locator("#graph-select option").count()>100
    no_overflow()
    click_id("graph-close")
    for difficulty in ("easy","medium","perfect"):
        start("computer", difficulty=difficulty)
        expect(page.locator("#match-rule")).to_contain_text(difficulty)
        expect(hand(2,0)).to_be_disabled()
        press(hand(1,0));expect(hand(1,0)).to_have_attribute("aria-pressed","true")
        expect(hand(2,0)).to_be_enabled()
        press(hand(2,0))
        expect(page.locator("#turn-count")).to_have_text("2 moves")
        click_id("undo")
        expect(page.locator("#turn-count")).to_have_text("0 moves")
        if difficulty=="perfect":
            click_id("hint");expect(page.locator("#hint-text")).to_contain_text("draw can be guaranteed")
        click_id("arena-home")
    start("local")
    if touch:
        # All core play controls should be above the fold at iPhone 13 size.
        assert page.locator("#arena .board").evaluate("(el) => el.getBoundingClientRect().bottom <= window.innerHeight+2")
    reach_odd()
    expect(hand(1,0)).to_be_disabled()
    press(hand(1,1));expect(hand(1,0)).to_be_enabled()
    expect(hand(1,0)).to_have_attribute("aria-label",re.compile("tap to split"))
    press(hand(1,0))
    expect(page.locator("#turn-count")).to_have_text("5 moves")
    expect(hand(1,0)).to_have_attribute("aria-label",re.compile("1 fingers"))
    expect(hand(1,1)).to_have_attribute("aria-label",re.compile("2 fingers"))
    click_id("undo")
    expect(page.locator("#turn-count")).to_have_text("4 moves")
    click_id("graph-open")
    expect(page.locator("#graph-current")).to_have_text("Current position")
    expect(page.locator("#graph-outcome")).to_contain_text("0,3 | 2,4")
    page.locator("#lab-limit").select_option("4")
    expect(page.locator("#lab-match")).to_be_visible()
    expect(page.locator("#graph-current")).to_have_text("Starting position")
    click_id("lab-match")
    expect(page.locator("#graph-outcome")).to_contain_text("0,3 | 2,4")
    click_id("graph-close")
    expect(page.locator("#turn-count")).to_have_text("4 moves")
    click_id("arena-home");click_id("resume")
    expect(page.locator("#turn-count")).to_have_text("4 moves")
    click_id("arena-home")
    for splits in ("even","none"):
        start("local",splits=splits)
        reach_odd();press(hand(1,1));expect(hand(1,0)).to_be_disabled()
        click_id("arena-home")
    start("local",limit=2)
    for i in range(3):move(1+i%2,1,1,i+1)
    expect(page.locator("#result")).to_be_visible()
    expect(page.locator("#result-title")).to_have_text("Player 1 wins!")
    click_id("undo");expect(page.locator("#result")).to_be_hidden()
    move(1,1,1,3)
    click_id("rematch");expect(page.locator("#turn-count")).to_have_text("0 moves")
    click_id("draw");expect(page.locator("#result-title")).to_have_text("Draw!")
    click_id("rematch");expect(page.locator("#result")).to_be_hidden()
    no_overflow()
    assert not errors,errors
    context.close()


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch();check(browser,{"viewport":{"width":1200,"height":900}});browser.close()
        browser=p.webkit.launch();check(browser,p.devices["iPhone 13"],touch=True);browser.close()
        print("Desktop Chromium and iPhone-emulated WebKit passed.")
