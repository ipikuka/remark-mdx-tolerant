import { describe, it, expect } from "vitest";

import { processMdx } from "./util/index.js";

const render = (source: string, keepBracesInImageAlt?: boolean) =>
  processMdx(source, undefined, true, { keepBracesInImageAlt });

describe("the option `keepBracesInImageAlt`", () => {
  // ******************************************
  it.each([
    ["![{a}](x.png)", "a", "{a}"],
    ["![{a.b}](x.png)", "a.b", "{a.b}"],
    ["![{a.b.c}](x.png)", "a.b.c", "{a.b.c}"],
    ["![logo of {a.b}](x.png)", "logo of a.b", "logo of {a.b}"],
    ["![{a.b}][x]\n\n[x]: x.png", "a.b", "{a.b}"],
    // it has braces already
    ["![{{a}}](x.png)", "{a}", "{a}"],
    ["![{{_:a.b}}](x.png)", "{_:a.b}", "{_:a.b}"],
  ])("%j", async (source, off, on) => {
    // React adds the preload link for an image
    const html = (alt: string) =>
      `<link rel="preload" as="image" href="x.png"/><p><img src="x.png" alt="${alt}"/></p>`;

    expect(await render(source)).toBe(html(off));
    expect(await render(source, false)).toBe(html(off));
    expect(await render(source, true)).toBe(html(on));
    expect(await processMdx(source, undefined, false)).toBe(html(off));
  });

  // ******************************************
  it("changes nothing else", async () => {
    const source = '[{1 + 1}](x "{a}") ![a *b*](x "{a}") `{a}` {1 + 1} a << b';

    expect(await render(source, true)).toBe(await render(source));
  });

  // ******************************************
  it.each(["![{two words}](x)", "![{{a.b}}](x)", "![{#x y}](x)"])(
    "is still an error, %j",
    async (source) => {
      await expect(render(source, true)).rejects.toThrow(/Could not parse expression/);
    },
  );
});
