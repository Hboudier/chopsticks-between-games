"""Real browser smoke test on desktop Chromium and mobile-emulated WebKit.

Install with: python -m pip install playwright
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
    expect(page.locator("#status")).to_have_text("Your turn")
    def press(locator):
        if touch:
            locator.tap()
        else:
            locator.click()

    own = page.get_by_role("button", name=re.compile(r"You hand 1:"))
    opponent = page.get_by_role("button", name=re.compile(r"Computer hand 1:"))
    expect(opponent).to_be_disabled()
    press(own)
    expect(own).to_have_attribute("aria-pressed", "true")
    expect(opponent).to_be_enabled()
    press(opponent)
    expect(page.locator("#turn-count")).to_have_text("2 moves")
    press(page.locator("#undo"))
    expect(page.locator("#turn-count")).to_have_text("0 moves")
    press(page.locator("#hint"))
    expect(page.locator("#hint-text")).to_contain_text("draw can be guaranteed")
    press(page.locator("#graph-open"))
    expect(page.locator("#graph-panel")).to_be_visible()
    expect(page.locator("#graph-stats")).to_contain_text("directed moves")
    expect(page.locator("#graph-outcome")).to_contain_text("Draw")
    canvas = page.locator("#graph-canvas")
    before = canvas.evaluate("(el) => el.toDataURL()")
    press(page.locator("#zoom-in"))
    assert canvas.evaluate("(el) => el.toDataURL()") != before
    press(page.locator("#graph-current"))
    expect(page.locator("#graph-outcome")).to_contain_text("current position")
    press(page.locator("#graph-moves button").first)
    expect(page.locator("#graph-outcome")).not_to_contain_text("current position")
    expect(page.locator("#turn-count")).to_have_text("0 moves")
    page.locator("#limit").select_option("10")
    expect(page.locator("#graph-stats")).to_contain_text("directed moves")
    assert page.locator("#graph-select option").count() > 100
    press(page.locator("#graph-close"))
    page.locator("#limit").select_option("2")
    press(page.get_by_role("button", name=re.compile(r"You hand 1:")))
    press(page.get_by_role("button", name=re.compile(r"Computer hand 1:")))
    # Local mode lets us test one-move undo and terminal win.
    page.locator("#mode").select_option("local")
    press(page.get_by_role("button", name=re.compile(r"Player 1 hand 1:")))
    press(page.get_by_role("button", name=re.compile(r"Player 2 hand 1:")))
    expect(page.locator("#turn-count")).to_have_text("1 move")
    press(page.locator("#undo"))
    expect(page.locator("#turn-count")).to_have_text("0 moves")
    # Reach (0,3) versus (2,4): the odd split is legal only with balanced rules.
    page.locator("#limit").select_option("5")
    def reach_odd_split():
        for move, (source, target) in enumerate([(0,0),(1,0),(1,0),(1,0)]):
            player, other = (1,2) if move % 2 == 0 else (2,1)
            press(page.get_by_role("button", name=re.compile(fr"Player {player} hand {source+1}:")))
            press(page.get_by_role("button", name=re.compile(fr"Player {other} hand {target+1}:")))
        expect(page.locator("#turn-count")).to_have_text("4 moves")

    reach_odd_split()
    empty = page.get_by_role("button", name=re.compile(r"Player 1 hand 1: 0 fingers"))
    live = page.get_by_role("button", name=re.compile(r"Player 1 hand 2: 3 fingers"))
    expect(empty).to_be_disabled()
    press(live)
    expect(empty).to_be_enabled()
    expect(empty).to_have_attribute("aria-label", re.compile("tap to split"))
    press(empty)
    expect(page.locator("#turn-count")).to_have_text("5 moves")
    expect(page.locator("#history")).to_contain_text("Split 3 → 1 + 2")
    expect(page.get_by_role("button", name=re.compile(r"Player 1 hand 1: 1 fingers"))).to_be_visible()
    expect(page.get_by_role("button", name=re.compile(r"Player 1 hand 2: 2 fingers"))).to_be_visible()
    press(page.locator("#undo"))
    expect(page.locator("#turn-count")).to_have_text("4 moves")
    expect(empty).to_be_disabled()
    page.locator("#splits").select_option("even")
    reach_odd_split()
    press(live)
    expect(empty).to_be_disabled()
    page.locator("#splits").select_option("none")
    reach_odd_split()
    press(live)
    expect(empty).to_be_disabled()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        check(browser, {"viewport": {"width": 1200, "height": 900}})
        browser.close()
        browser = p.webkit.launch()
        check(browser, p.devices["iPhone 13"], touch=True)
        browser.close()
        print("Desktop Chromium and iPhone-emulated WebKit passed.")
