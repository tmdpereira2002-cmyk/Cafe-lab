// Makes the pages for the old web address (tmdpereira2002-cmyk.github.io) in old-www/: one folder per app that sends people
// on to the new address, and brings a guest's data along. They live in the public repository tmdpereira2002-cmyk.github.io,
// because the code of the apps is private. Run: npm run old-address, then copy old-www/ there.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const root = new URL("..", import.meta.url).pathname, out = process.argv[2] || join(root, "old-www"), src = join(root, "old-address");
const env = process.env; // the test uses local addresses
const APPS = [
  { dir: ["Cafe-lab", "cafe-lab"], kind: "home", app: "Café Lab", to: env.NEW_HOME || "https://cafe-lab-6fd23.web.app/", prefix: "bica-", icon: "icon-v6-192.png", pages: ["privacy", "terms", "contact", "licenses"] },
  { dir: ["cafe-lab-business", "Cafe-lab/business", "cafe-lab/business"], kind: "business", app: "Café Lab Business", to: env.NEW_BIZ || "https://cafe-lab-business.web.app/", prefix: "clbiz-", icon: "old-address/business-icon.png", pages: ["privacy", "terms", "contact", "licenses", "processing-agreement"] }];
const fill = (f, a) => readFileSync(join(src, f), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => a[k]);
const stub = to => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'"><title>Café Lab</title><link rel="canonical" href="${to}"><script src="/go.js" data-to="${to}"></script><meta http-equiv="refresh" content="1; url=${to}"></head><body><p><a href="${to}">${to}</a></p></body></html>\n`;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const a of APPS) for (const d of a.dir) {
  const to = join(out, d); mkdirSync(to, { recursive: true });
  writeFileSync(join(to, "index.html"), fill("page.html", a)); writeFileSync(join(to, "sw.js"), fill("sw.js", a));
  cpSync(join(src, "moved.js"), join(to, "moved.js")); cpSync(join(root, a.icon), join(to, "icon.png"));
  for (const p of a.pages) writeFileSync(join(to, p + ".html"), stub(a.to + p + ".html"));
}
writeFileSync(join(out, "go.js"), '// keeps the language part (#nl) of a link to a legal page\nlocation.replace(document.currentScript.dataset.to+location.hash);\n');
writeFileSync(join(out, "index.html"), stub(APPS[0].to)); writeFileSync(join(out, "404.html"), stub(APPS[0].to)); writeFileSync(join(out, ".nojekyll"), "");
writeFileSync(join(out, "README.md"), "# Old web address\n\nThese pages only send visitors on to the new addresses of Café Lab and Café Lab Business. They are generated; the apps themselves are not in this repository.\n");
console.log("old address pages in " + out);
