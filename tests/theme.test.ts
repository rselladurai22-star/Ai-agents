// The look can be changed in one place only if nothing outside of theme/tokens.css holds a colour or a font of its own.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { getPaper } from "../lib/theme.ts";

const files = ["app", "components", "lib", "theme"].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).map((f) => `${dir}/${f}`))
  .filter((f) => /\.(tsx?|css)$/.test(f) && f !== "theme/tokens.css" && !f.includes("generated"));
const text = (f: string) => readFileSync(f, "utf8").replace(/&#\w+;/g, "");

test("colours stand in theme/tokens.css and nowhere else", () => {
  assert.ok(files.length > 50);
  for (const f of files) {
    // The editor's package names its own colours, and components/Editor.tsx says which of ours stands for each.
    const found = text(f).split("\n").filter((l) => !(f === "components/Editor.tsx" && /^  "#/.test(l))).join("\n").match(/["'\s:(,]#[0-9a-f]{3,8}\b(?!\/)|\b(rgba?|hsla?|oklch)\(/gi);
    assert.deepEqual(found, null, f);
  }
});
test("lesson pages and things to try bring no style of their own", () => {
  for (const f of files.filter((f) => f.endsWith(".tsx"))) assert.ok(!/fontFamily|fontSize|font-family/.test(text(f)), f);
  for (const f of files.filter((f) => f.startsWith("components/demos/lessons/"))) assert.ok(!/style=\{|<style/.test(text(f)), `${f}: use a class from theme/demos.css`);
});
test("every token that is used exists", () => {
  const tokens = new Set([...readFileSync("theme/tokens.css", "utf8").matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  for (const f of files) for (const [, name] of text(f).matchAll(/var\((--[\w-]+)[),]/g)) assert.ok(tokens.has(name), `${f} uses ${name}`);
});
test("the browser's bar gets the colour of the page", () => {
  const { light, dark } = getPaper();
  assert.ok(light.length === 7 && dark.length === 7 && light !== dark);
});
