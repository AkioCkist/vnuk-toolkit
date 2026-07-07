import { chromium } from "playwright";

const URL = "http://daotao.vnuk.udn.vn/dang-ky-tin-chi.html";

const CHECK_INTERVAL = 5000;

(async () => {

    const browser = await chromium.launch({
        headless: false
    });

    const context = await browser.newContext({
        storageState: "session/storageState.json"
    });

    const page = await context.newPage();

    while (true) {

        console.clear();

        console.log(new Date().toLocaleTimeString());

        console.log("Checking registration...");

        await page.goto(URL, {
            waitUntil: "networkidle"
        });

        const alert = page.locator(".alert.alert-danger");

        if (await alert.count()) {

            const text = (await alert.textContent())?.trim();

            console.log(text);

            if (
                text?.includes("Hiện tại chưa có đợt đăng ký")
            ) {

                console.log("❌ Registration has NOT opened.");

                await page.waitForTimeout(CHECK_INTERVAL);

                continue;
            }
        }

        console.log("================================");
        console.log("🎉 REGISTRATION IS OPEN");
        console.log("================================");

        await page.pause();

        break;
    }

})();