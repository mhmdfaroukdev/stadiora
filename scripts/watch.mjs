import { watch } from "node:fs";
import { spawn } from "node:child_process";
let timer,
  running = false,
  pending = false;
function rebuild() {
  if (running) {
    pending = true;
    return;
  }
  running = true;
  spawn(process.execPath, [process.env.npm_execpath, "run", "build"], {
    stdio: "inherit",
  }).on("exit", (code) => {
    running = false;
    if (!code) console.log("Refresh your browser");
    if (pending) {
      pending = false;
      rebuild();
    }
  });
}
watch("client", { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 250);
});
