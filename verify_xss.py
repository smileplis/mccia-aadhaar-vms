import asyncio
from playwright.async_api import async_playwright
import time

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        context = await browser.new_context(
            record_video_dir="/home/jules/verification/videos",
            record_video_size={"width": 1280, "height": 720}
        )
        page = await context.new_page()

        # We handle page dialogs natively (e.g. alert)
        page.on("dialog", lambda dialog: asyncio.create_task(dialog.accept()))

        # Listen for console logs
        page.on("console", lambda msg: print(f"Browser Console: {msg.text}"))

        try:
            print("Navigating to http://localhost:3000/")
            await page.goto("http://localhost:3000/")

            print("Waiting for page load...")
            await page.wait_for_selector("#preCheckinSection", state="visible")

            print("Filling form...")
            await page.select_option("#branchSelect", value="tilak-road")
            await page.select_option("#hostSelect", value="emp020")
            await page.fill("#companyInput", "Acme Corp")
            await page.select_option("#purposeSelect", value="Business Visit")

            print("Submitting form to go to verification screen...")
            await page.click("button[type='submit']")

            print("Waiting for verification section...")
            await page.wait_for_selector("#verificationSection", state="visible")

            # Wait for QR generation to finish so state.txnId is available
            print("Waiting for QR code generation...")
            await page.wait_for_selector("#qrCode img", state="visible", timeout=10000)

            # Additional wait to make sure long polling has kicked in
            await asyncio.sleep(2)

            print("Fetching txnId from DOM...")
            txn_id = await page.evaluate("state.txnId")
            print(f"Transaction ID is: {txn_id}")

            print("Triggering mock verify via evaluate with photo payload...")
            # Using custom POST payload to inject a photo string for rendering
            # We want to see what /api/mock-callback returns!
            await page.evaluate('''async () => {
                const photoData = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="; // 1x1 red pixel
                const response = await fetch('/api/mock-callback', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ txnId: state.txnId, name: 'Test Visitor', mobile: '9876543210', photo: photoData })
                });
                const data = await response.text();
                console.log("Mock callback response:", response.status, data);
            }''')

            print("Waiting for success screen to be visible...")
            await page.wait_for_selector("#successSection", state="visible", timeout=15000)

            # Additional sleep to let animation finish and photo to be drawn
            await asyncio.sleep(2)

            print("Taking screenshot...")
            await page.screenshot(path="/home/jules/verification/screenshots/verification.png")
            print("Success!")
        except Exception as e:
            print(f"Error: {e}")
            await page.screenshot(path="/home/jules/verification/screenshots/error.png")
        finally:
            await context.close()
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
