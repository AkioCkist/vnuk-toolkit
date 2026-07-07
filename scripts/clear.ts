import fs from "fs";

const sessionFile = "session/storageState.json";

if (fs.existsSync(sessionFile)) {
    fs.unlinkSync(sessionFile);
    console.log("✅ Session deleted.");
} else {
    console.log("ℹ️ No session file found.");
}