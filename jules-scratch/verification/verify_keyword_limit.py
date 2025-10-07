from playwright.sync_api import sync_playwright, expect

def run_verification():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            page.goto("http://localhost:3000")

            # Wait for the keyword input to be visible
            keyword_input = page.locator('input[placeholder="キーワードを入力してEnter"]')
            expect(keyword_input).to_be_visible(timeout=10000)

            # Add 10 keywords
            for i in range(10):
                keyword_input.fill(f"keyword{i+1}")
                keyword_input.press("Enter")

            # Check if all 10 tags are present
            tags = page.locator('.ReactTags__selected .ReactTags__tag')
            expect(tags).to_have_count(10)

            # Take a screenshot
            page.screenshot(path="jules-scratch/verification/keyword_limit_verification.png")
            print("Screenshot taken successfully.")

        except Exception as e:
            print(f"An error occurred: {e}")
            page.screenshot(path="jules-scratch/verification/error.png")

        finally:
            browser.close()

if __name__ == "__main__":
    run_verification()