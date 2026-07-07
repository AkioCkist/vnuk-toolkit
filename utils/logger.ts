const timestamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);

export function info(msg: string) {
  console.log(`[${timestamp()}] INFO  ${msg}`);
}

export function warn(msg: string) {
  console.warn(`[${timestamp()}] WARN  ${msg}`);
}

export function error(msg: string) {
  console.error(`[${timestamp()}] ERROR ${msg}`);
}

export function success(msg: string) {
  console.log(`[${timestamp()}] ✅ ${msg}`);
}

export function step(msg: string) {
  console.log(`[${timestamp()}] ➡️  ${msg}`);
}