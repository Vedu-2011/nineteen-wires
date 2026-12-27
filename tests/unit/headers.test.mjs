// The safety headers must be the same on both hosts, and strict.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const vercel = Object.fromEntries(JSON.parse(read("vercel.json")).headers.find((r) => r.source === "/(.*)").headers.map((h) => [h.key, h.value]));
const block = read("netlify.toml").split("[[headers]]").find((b) => b.includes('for = "/*"'));
const netlify = Object.fromEntries([...block.matchAll(/^\s+([A-Z][\w-]+) = "(.*)"$/gm)].map((m) => [m[1], m[2]]));

test("vercel.json and netlify.toml send the same safety headers", () => assert.deepEqual(netlify, vercel));

test("the content policy allows this site's own files only", () => {
  const policy = Object.fromEntries(vercel["Content-Security-Policy"].split("; ").map((p) => { const [name, ...values] = p.split(" "); return [name, values.join(" ")]; }));
  assert.equal(policy["default-src"], "'none'");
  for (const [name, value] of Object.entries(policy)) assert.match(value, /^'(none|self)'$/, name);
  assert.equal(policy["worker-src"], "'self'");
  for (const name of ["object-src", "base-uri", "form-action", "frame-ancestors"]) assert.equal(policy[name], "'none'", name);
  assert.equal(vercel["X-Content-Type-Options"], "nosniff");
  assert.equal(vercel["X-Frame-Options"], "DENY");
  assert.equal(vercel["Referrer-Policy"], "no-referrer");
  for (const part of vercel["Permissions-Policy"].split(", ")) assert.match(part, /^[a-z-]+=\(\)$/, "every device feature is off");
});

test("no page has inline script or style, and no page code writes HTML from text", () => {
  for (const page of ["index.html", "check/index.html", "how/index.html", "privacy/index.html", "404.html"]) {
    const html = read(`dist/${page}`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)|<style|\sstyle=|\son[a-z]+=|javascript:/i, page);
    for (const [, src] of html.matchAll(/<script[^>]*src="([^"]+)"/g)) assert.match(src, /^\/a\/[0-9a-f]{10}\/(app|tool)\.js$/);
  }
  for (const file of ["app.js", "trace.js", "eeg.js", "tool.js", "worker.js", "engine.js"]) assert.doesNotMatch(read(`src/js/${file}`), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|createContextualFragment/, file);
});

test("no browser may keep a file without asking again, so a short outage never sticks", () => {
  // These rules also land on "not found" answers. The offline helper keeps its own copies.
  const rule = JSON.parse(read("vercel.json")).headers.find((r) => r.source === "/a/(.*)").headers[0].value;
  assert.equal(rule, "public, max-age=0, must-revalidate");
  assert.ok(read("netlify.toml").includes(`Cache-Control = "${rule}"`));
  assert.doesNotMatch(read("vercel.json") + read("netlify.toml"), /immutable/);
});
