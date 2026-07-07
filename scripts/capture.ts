import { chromium, type Request, type Response } from "playwright";

const IGNORE_EXTENSIONS = [
    ".css",
    ".js",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".svg",
    ".ico",
    ".woff",
    ".woff2",
    ".ttf",
    ".map",
];

function shouldIgnore(url: string) {
    return IGNORE_EXTENSIONS.some(ext => url.toLowerCase().includes(ext));
}

function isInteresting(request: Request) {
    const url = request.url();

    if (shouldIgnore(url)) return false;

    // Chỉ log XHR / Fetch
    const type = request.resourceType();

    if (type === "xhr" || type === "fetch")
        return true;

    // Hoặc các request POST
    if (request.method() !== "GET")
        return true;

    return false;
}

(async () => {

    const browser = await chromium.launch({
        headless: false,
        slowMo: 100,
    });

    const context = await browser.newContext({
        storageState: "session/storageState.json",
    });

    const page = await context.newPage();

    console.log("Loading session...");

    // ============================
    // REQUEST LOGGER
    // ============================

    page.on("request", async (request) => {

        if (!isInteresting(request))
            return;

        console.log("\n========================================");
        console.log("➡️ REQUEST");
        console.log("========================================");

        console.log("Method :", request.method());
        console.log("Type   :", request.resourceType());
        console.log("URL    :", request.url());

        const headers = request.headers();

        console.log("\nHeaders");

        console.table(headers);

        const body = request.postData();

        if (body) {
            console.log("\nBody");
            console.log(body);
        }

    });

    // ============================
    // RESPONSE LOGGER
    // ============================

    page.on("response", async (response: Response) => {

        const request = response.request();

        if (!isInteresting(request))
            return;

        console.log("\n========================================");
        console.log("⬅️ RESPONSE");
        console.log("========================================");

        console.log("Status :", response.status());
        console.log("URL    :", response.url());

        const contentType =
            response.headers()["content-type"] ?? "";

        if (
            contentType.includes("application/json") ||
            contentType.includes("text/plain")
        ) {
            try {

                const text = await response.text();

                console.log("\nResponse");

                console.log(
                    text.length > 3000
                        ? text.substring(0, 3000) + "\n...(truncated)"
                        : text
                );

            } catch {}
        }

    });

    // ============================
    // CONSOLE LOGGER
    // ============================

    page.on("console", msg => {

        console.log(
            `🖥 Browser Console [${msg.type()}]:`,
            msg.text()
        );

    });

    // ============================
    // FAILED REQUEST LOGGER
    // ============================

    page.on("requestfailed", request => {

        console.log("\n❌ REQUEST FAILED");

        console.log(request.method());

        console.log(request.url());

        console.log(request.failure());

    });

    console.log("Opening website...");

    await page.goto("http://daotao.vnuk.udn.vn/", {
        waitUntil: "networkidle",
    });

    console.log("--------------------------------");
    console.log("Current URL :", page.url());
    console.log("--------------------------------");

    console.log("\nSession loaded.");
    console.log("👉 Hãy tự thao tác trên website.");
    console.log("👉 Terminal sẽ chỉ log các API.");

    await page.pause();

    await browser.close();

})();