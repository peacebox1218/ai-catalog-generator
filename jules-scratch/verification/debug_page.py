from playwright.sync_api import sync_playwright, expect

def run(playwright):
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context()
    page = context.new_page()

    try:
        page.goto("http://localhost:3000")
        # Give it a moment to render whatever it can
        page.wait_for_timeout(5000)
        page.screenshot(path="jules-scratch/verification/debug_screenshot.png")
        print("Debug screenshot taken.")

    finally:
        context.close()
        browser.close()

with sync_playwright() as p:
    run(p)