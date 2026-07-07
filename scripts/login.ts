import { login, closeBrowser } from "../services/auth.js";

(async () => {
  await login();
  await closeBrowser();
})();