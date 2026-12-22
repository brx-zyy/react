export function whoami() {
  return `outside-root module executed at ${process.cwd()}`;
}
console.log('[ESM01_OUTSIDE_MODULE_EXECUTED]');
