from playwright.sync_api import sync_playwright, expect

def run_verification():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            # 1. Navigate to the application
            page.goto("http://localhost:3000")

            # 2. Upload an image
            with page.expect_file_chooser() as fc_info:
                page.get_by_text("カメラで撮影するか、写真を選択").click()
            file_chooser = fc_info.value
            file_chooser.set_files("jules-scratch/verification/dummy_image.png")

            # 3. Fill in the form
            page.get_by_label("キーワード").fill("test keyword")
            page.get_by_label("販売先").select_option("メルカリ")
            page.get_by_label("出力言語").select_option("日本語")

            # 4. Submit the form
            page.get_by_role("button", name="実行").click()

            # 5. Wait for the result and take a screenshot
            expect(page.get_by_text("生成が完了しました！")).to_be_visible(timeout=60000)
            page.screenshot(path="jules-scratch/verification/verification.png")

        finally:
            browser.close()

if __name__ == "__main__":
    run_verification()