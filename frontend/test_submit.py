import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        
        errors = []
        page.on("pageerror", lambda err: errors.append(err.message))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        
        await page.goto("http://localhost:3000/schedule.html")
        await page.fill("#fullName", "Test Name")
        await page.fill("#phone", "9876543210")
        await page.fill("#addr-flat", "Flat 1")
        await page.fill("#addr-area", "Area 1")
        await page.fill("#addr-city", "Vizag")
        await page.fill("#addr-pincode", "530001")
        
        await page.click("#submit-btn")
        
        # Wait for review modal
        await page.wait_for_selector("#review-confirm-btn", state="visible")
        
        await page.click("#review-confirm-btn")
        
        # Wait a bit
        await asyncio.sleep(2)
        
        print("ERRORS:")
        for e in errors:
            print(e)
            
        success_visible = await page.is_visible("#success-overlay")
        print(f"SUCCESS VISIBLE: {success_visible}")
        
        await browser.close()

asyncio.run(main())
