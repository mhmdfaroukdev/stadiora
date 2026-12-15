import { spawn } from "node:child_process";
export function listenLocal(server) {
  let port = Number(process.env.PORT || 3000);
  const listen = () => server.listen(port, "127.0.0.1");
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE" && port < 65535) {
      port++;
      listen();
      return;
    }
    throw error;
  });
  server.once("listening", () => {
    const url = "http://127.0.0.1:" + server.address().port + "/";
    console.log("Stadium 360    " + url + "    Ctrl+C to stop");
    if (process.platform === "win32" && process.argv.includes("--open")) {
      spawn("explorer.exe", [url], { stdio: "ignore" }).on("error", () =>
        console.log("Open " + url),
      );
    }
  });
  listen();
}
