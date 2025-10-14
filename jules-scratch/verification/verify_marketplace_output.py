import re
from playwright.sync_api import sync_playwright, expect

def run(playwright):
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context()
    page = context.new_page()

    try:
        # 1. Start the application
        page.goto("http://localhost:3000")

        # Wait for the main content to be loaded
        expect(page.get_by_role("heading", name="Catalog AI")).to_be_visible(timeout=10000)


        # 2. Set up input values
        # Upload a dummy image
        page.set_input_files('input[type="file"]', [
            dict(
                name='test_image.jpg',
                mimeType='image/jpeg',
                buffer=b'\x00\x01\x02\x03' # Dummy image data
            )
        ])

        # Input keywords
        keywords_input = page.get_by_placeholder("例：オーガニック、ハンドメイド")
        expect(keywords_input).to_be_visible(timeout=10000)
        keywords_input.fill("エコフレンドリー, 再利用可能, スタイリッシュ")
        page.keyboard.press("Enter")

        # Select marketplace
        page.select_option('select[aria-label="Marketplace"]', 'Amazon')

        # 3. Generate the catalog
        page.get_by_role("button", name="生成する").click()

        # 4. Wait for the result and take a screenshot
        # Wait for the results to be displayed. We can look for the generated title.
        # The timeout is increased because the AI generation can be slow.
        generated_title = page.locator('h3')
        expect(generated_title).to_be_visible(timeout=60000)

        page.screenshot(path="jules-scratch/verification/verification.png")

    finally:
        context.close()
        browser.close()

with sync_playwright() as p:
    run(p)