// Packs the finished build into Scramble.html (one file) and Scramble.exe (Windows).
// Run it with: npm run build:offline
import { execFileSync } from "child_process";
import { createHash } from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
// A short path, because the compiler can't handle long ones
const temp = path.join(os.tmpdir(), "scramble-build");
const read = (file) => fs.readFileSync(path.join(dist, file), "utf8");

// Put the styles, script and icon inside the page so it works without a server
const icon = Buffer.from(read("img/logo.svg")).toString("base64");
const html = read("index.html")
	.replace(/\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, "")
	.replace(/href="[^"]*logo\.svg"/, `href="data:image/svg+xml;base64,${icon}"`)
	.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => `<style>${read(file)}</style>`)
	.replace(/<script type="module"[^>]*src="([^"]+)"><\/script>/, (_, file) =>
		`<script type="module">${read(file).replaceAll("</script", "<\\/script")}</script>`);
if (/(src|href)="(?!data:|https?:)[^"{$]+\.(js|css|svg|png|json)"/.test(html)) throw new Error("Scramble.html still needs other files");
fs.writeFileSync(path.join(root, "Scramble.html"), html);
console.log("Scramble.html done");

if (process.platform !== "win32") {
	console.log("Scramble.exe can only be built on Windows, skipped");
	process.exit();
}

// The exe shows the page with WebView2, the browser engine that comes with Windows
const VERSION = "1.0.4443.33";
const SHA256 = "a570cb0767db31c525040c4f889aa32cedbd71ff92d5fc2e0e98b85f9530d44b";
const sdk = path.join(temp, `webview2-${VERSION}`);
if (!fs.existsSync(sdk)) {
	const url = `https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/${VERSION}/microsoft.web.webview2.${VERSION}.nupkg`;
	const data = Buffer.from(await (await fetch(url)).arrayBuffer());
	const hash = createHash("sha256").update(data).digest("hex");
	if (hash !== SHA256) throw new Error(`WebView2 download has the wrong checksum: ${hash}`);
	fs.mkdirSync(temp, { recursive: true });
	fs.writeFileSync(`${sdk}.zip`, data);
	execFileSync("powershell", ["-NoProfile", "-Command", `Expand-Archive -LiteralPath '${sdk}.zip' -DestinationPath '${sdk}'`]);
}
fs.copyFileSync(path.join(sdk, "LICENSE.txt"), path.join(root, "desktop", "WEBVIEW2_LICENSE.txt"));
const core = path.join(sdk, "lib", "net462", "Microsoft.Web.WebView2.Core.dll");
const forms = path.join(sdk, "lib", "net462", "Microsoft.Web.WebView2.WinForms.dll");
const loader = path.join(sdk, "runtimes", "win-x64", "native", "WebView2Loader.dll");
const embed = (file) => `/resource:${file},${path.basename(file)}`;

// This compiler is part of Windows
execFileSync(path.join(process.env.WINDIR, "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe"), [
	"/nologo", "/target:winexe", "/platform:x64", "/optimize",
	`/out:${path.join(root, "Scramble.exe")}`,
	`/win32icon:${path.join(root, "desktop", "icon.ico")}`,
	`/reference:${core}`, `/reference:${forms}`,
	"/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll",
	embed(core), embed(forms), embed(loader), embed(path.join(root, "Scramble.html")),
	path.join(root, "desktop", "Program.cs"),
], { stdio: "inherit" });
console.log("Scramble.exe done");
