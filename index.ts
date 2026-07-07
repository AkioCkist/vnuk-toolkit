import dotenv from "dotenv";
import { main } from "./app/main.js";

dotenv.config();

main().catch((e) => {
  console.error(e);
  process.exit(1);
});