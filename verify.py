from playwright.sync_api import sync_playwright
import os

def run_cuj(page):
    print("Navigating to http://localhost:3000")
    page.goto("http://localhost:3000")
    page.wait_for_timeout(1000)

    # Use evaluate to trigger the success view with an XSS payload
    print("Triggering showSuccess with XSS payload...")
    page.evaluate('''() => {
        window.showSuccess({
            name: "Test Security",
            company: "Defense Inc",
            mobile: "1234567890",
            photo: '"><img src=x onerror=alert("XSS")>'
        });
    }''')

    # Wait to see if any alert fires (we have an alert handler to catch it)
    page.wait_for_timeout(2000)

    # Take screenshot of the result
    os.makedirs("/home/jules/verification/screenshots", exist_ok=True)
    screenshot_path = "/home/jules/verification/screenshots/verification.png"
    page.screenshot(path=screenshot_path)
    print(f"Screenshot saved to {screenshot_path}")
    page.wait_for_timeout(1000)

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            record_video_dir="/home/jules/verification/videos"
        )
        page = context.new_page()

        # Catch unhandled dialogs (like alerts) which would prove XSS exists
        alert_fired = False
        def handle_dialog(dialog):
            global alert_fired
            print(f"Dialog triggered: {dialog.message}")
            alert_fired = True
            dialog.dismiss()

        page.on("dialog", handle_dialog)

        try:
            run_cuj(page)
            if alert_fired:
                print("FAILED: XSS payload executed!")
            else:
                print("SUCCESS: XSS payload did not execute (safe DOM manipulation used).")
        finally:
            context.close()
            browser.close()
