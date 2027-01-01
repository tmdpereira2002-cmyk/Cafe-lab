// Copies the web app into www/, for the website (Firebase Hosting) and for the iPhone app (Capacitor's webDir).
// Allowlist only: tests, sources, build files, rules, docs and the repo's own config never ship.
// Run: npm run ios:www   (npm run ios:sync also copies www/ into the Xcode project)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "www");

// Every file the app needs at run time. A missing one stops the build.
const REQUIRED = [
  "index.html", "update.js", "lang.js", "lang", "rescue.js", "art.js", "dialin.js", "grind.js", "cups.js", "chart.js", "brewers.js", "pourover.js", "more-brewers.js", "beep.js", "app.js", "capsule.js", "guided.js", "setups.js", "read-bag.js", "reader", "scan.js", "scan", "find-coffee.js", "effects.js", "globe.js", "school.js", "listen.js", "native.js", "bring.js", "pwa.js", "compat.js", "keyboard.js", "chips.js", "dots.js",
  "knowledge.js", "library.js", "lib", "milk.js", "ui-kit.js", "config.js", "fb.js", "sw.js",
  "fonts.css", "fonts", "manifest.webmanifest",
  "theme.css", "icons.js", "ground.js", "logo.svg",
  "icon-v6-192.png", "icon-v6-512.png", "icon-v6-maskable-512.png", "apple-touch-icon-v6.png", "favicon-v6-48.png"
];
// Legal pages: copied when they exist.
const OPTIONAL = ["privacy.html", "terms.html", "contact.html", "licenses.html", "licenses"];
// Inside folders, only these kinds of file are copied.
const FOLDER_FILES = /\.(woff2|html|txt|css|png|svg|js|json|gz)$/i;

const missing = REQUIRED.filter(f => !existsSync(join(root, f)));
if (missing.length) { console.error("build-www: missing " + missing.join(", ")); process.exit(1); }

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const copied = [];
for (const f of [...REQUIRED, ...OPTIONAL.filter(f => existsSync(join(root, f)))]) {
  const src = join(root, f);
  if (statSync(src).isDirectory()) {
    cpSync(src, join(out, f), { recursive: true, filter: s => statSync(s).isDirectory() || FOLDER_FILES.test(s) });
  } else {
    cpSync(src, join(out, f));
  }
  copied.push(f);
}

// The page must load native.js, or the app has no native glue.
if (!/<script src="native\.js"><\/script>/.test(readFileSync(join(out, "index.html"), "utf8"))) {
  console.error("build-www: index.html does not load native.js"); process.exit(1);
}
console.log(`build-www: ${copied.length} entries copied to www/: ${copied.join(", ")}`);
