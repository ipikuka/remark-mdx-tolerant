import { describe, it, expect } from "vitest";
import { createElement, type ReactNode } from "react";

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";

import plugin from "../src/index.js";
import { parseMdx, processMdx } from "./util/index.js";

const Comp = ({ children }: { children?: ReactNode }) => createElement("span", null, children);
const Line = () => createElement("i", null, "component");

const render = (source: string) => processMdx(source, { Comp });

describe("without the plugin", () => {
  // ******************************************
  it.each([
    "a << b",
    "a <= b",
    "a<-b",
    "I <3 you",
    "line<br>next",
    "<br>",
    "<hr>",
    "## a {#x}",
  ])("MDX crashes, %j", async (source) => {
    await expect(processMdx(source, undefined, false)).rejects.toThrow();
  });
});

describe("the order of the plugins", () => {
  const options = { tolerateCustomIdInBraces: true };

  // ******************************************
  it.each(["a << b", "a <= b", "a<br>b", "## a {#x}"])(
    "must be after remark-mdx, %j",
    (source) => {
      expect(() =>
        unified().use(remarkParse).use(remarkMdx).use(plugin, options).parse(source),
      ).not.toThrow();
      expect(() =>
        unified().use(remarkParse).use(plugin, options).use(remarkMdx).parse(source),
      ).toThrow();
    },
  );
});

describe("sequences that can never be JSX", () => {
  // ******************************************
  it.each([
    ["a << b", "<p>a &lt;&lt; b</p>"],
    ["<<russian>>", "<p>&lt;&lt;russian&gt;&gt;</p>"],
    ["a <= b and c >= d", "<p>a &lt;= b and c &gt;= d</p>"],
    ["a<-b", "<p>a&lt;-b</p>"],
    ["I <3 you", "<p>I &lt;3 you</p>"],
    ["<<<", "<p>&lt;&lt;&lt;</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  it("a line starting with a literal sequence continues the paragraph", async () => {
    expect(await render("x\n<< y")).toBe("<p>x\n&lt;&lt; y</p>");
    expect(await render("- a\n<= b")).toBe("<ul>\n<li>a\n&lt;= b</li>\n</ul>");
  });

  // ******************************************
  it("inside JSX children and blockquotes", async () => {
    expect(await render("<Comp>a << b</Comp>")).toBe("<span>a &lt;&lt; b</span>");
    expect(await render("> a << b")).toBe("<blockquote>\n<p>a &lt;&lt; b</p>\n</blockquote>");
  });

  // ******************************************
  it("is one text node in the tree", () => {
    expect(parseMdx("a << b <= c")).toEqual({
      type: "root",
      children: [{ type: "paragraph", children: [{ type: "text", value: "a << b <= c" }] }],
    });
  });
});

describe("unclosed void elements", () => {
  // ******************************************
  it.each([
    ["line<br>next", "<p>line<br/>next</p>"],
    ["a <br > b", "<p>a <br/> b</p>"],
    ["<br>", "<br/>"],
    ["<br  >", "<br/>"],
    ["<hr>", "<hr/>"],
    ["<hr>  ", "<hr/>"],
    ["<br> text", "<p><br/> text</p>"],
  ])("%j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  it.each([
    ["<br>", "<br />"],
    ["<hr>", "<hr />"],
    ["line<br>next", "line<br />next"],
    ["<br> <br>", "<br /> <br />"],
    ["<hr> <br>", "<hr /> <br />"],
    ["<br> <Comp>x</Comp>", "<br /> <Comp>x</Comp>"],
    ["x\n<br>", "x\n<br />"],
    ["- a\n<br>", "- a\n<br />"],
    ["x\n<br> <br>", "x\n<br /> <br />"],
    ["x  \n  <br>   <hr>  ", "x  \n  <br />   <hr />  "],
    ["<br> {1}", "<br /> {1}"],
    ["<br> <hr> text", "<br /> <hr /> text"],
  ])("is the same as the self-closing form, %j", async (source, selfClosing) => {
    expect(await render(source)).toBe(await render(selfClosing));
  });

  // ******************************************
  it("a line of tags ends the paragraph before it, as MDX does", async () => {
    expect(await render("x\n<br> <br>")).toBe("<p>x</p>\n<br/>\n<br/>");
  });

  // ******************************************
  it("is the same element as the self-closing form in the tree", () => {
    expect(parseMdx("a<br>b\n\n<hr>")).toEqual(parseMdx("a<br />b\n\n<hr />"));
    expect(parseMdx("x\n<br> <hr>")).toEqual(parseMdx("x\n<br /> <hr />"));
  });
});

describe("custom id, with the option `tolerateCustomIdInBraces`", () => {
  const options = { tolerateCustomIdInBraces: true };
  const render = (source: string) => processMdx(source, { Comp }, true, options);

  // ******************************************
  it.each([
    ["## Usage {#custom}", "<h2>Usage {#custom}</h2>"],
    ["## Usage {#custom} ##", "<h2>Usage {#custom}</h2>"],
    ["Usage {#custom}\n---", "<h2>Usage {#custom}</h2>"],
    ["## *Usage* {1 + 1} {#custom}", "<h2><em>Usage</em> 2 {#custom}</h2>"],
    ["text {#custom}", "<p>text {#custom}</p>"],
    ["`{#custom}`", "<p><code>{#custom}</code></p>"],
  ])("is text, %j", async (source, expected) => {
    expect(await render(source)).toBe(expected);
  });

  // ******************************************
  it("is one text node in the tree, for the plugins that read it", () => {
    expect(parseMdx("## Usage {#custom}", options)).toEqual({
      type: "root",
      children: [
        { type: "heading", depth: 2, children: [{ type: "text", value: "Usage {#custom}" }] },
      ],
    });
  });

  // ******************************************
  it.each(["{#x}", "## a {#x y}", "## a {#}"])("is still an error, %j", async (source) => {
    await expect(render(source)).rejects.toThrow(/Could not parse expression/);
  });

  // ******************************************
  it.each([undefined, {}, { tolerateCustomIdInBraces: false }, { keepBracesInImageAlt: true }])(
    "is off by default, options: %j",
    async (options) => {
      await expect(processMdx("## Usage {#custom}", undefined, true, options)).rejects.toThrow(
        /Could not parse expression/,
      );

      expect(await processMdx("a << b<br>", undefined, true, options)).toBe(
        "<p>a &lt;&lt; b<br/></p>",
      );
    },
  );
});

describe("what is left to MDX", () => {
  // ******************************************
  it("a void tag with its closing tag", async () => {
    expect(await render("<br></br>")).toBe("<br/>");
    expect(await render("<hr> </hr>")).toBe("<hr/>");
    expect(await render("a <br></br> b")).toBe("<p>a <br/> b</p>");
  });

  // ******************************************
  it("self-closing forms", async () => {
    expect(await render("<br/>")).toBe("<br/>");
    expect(await render("a <br /> b")).toBe("<p>a <br/> b</p>");
    expect(await render("<hr />")).toBe("<hr/>");
  });

  // ******************************************
  it("an uppercase name is a component reference", async () => {
    const components = { BR: Line, Br: Line, HR: Line, Hr: Line };

    expect(await processMdx("<BR />", components)).toBe("<i>component</i>");
    expect(await processMdx("a <Br /> b", components)).toBe("<p>a <i>component</i> b</p>");
    expect(await processMdx("<HR />", components)).toBe("<i>component</i>");
    expect(await processMdx("<Hr>x</Hr>", components)).toBe("<i>component</i>");
  });

  // ******************************************
  it.each(["<BR>", "<Hr>", "a <bR> b"])(
    "an unclosed uppercase tag is an error, %j",
    async (source) => {
      await expect(render(source)).rejects.toThrow(/Expected a closing tag/);
    },
  );

  // ******************************************
  it("a line of only JSX tags, with an unclosed `<br>` in it, is an error", async () => {
    await expect(render("<Comp /> <br>")).rejects.toThrow(/Expected a closing tag for `<br>`/);
    expect(await render("<Comp /> <br />")).toBe("<span></span>\n<br/>");
    expect(await render("<Comp /> <br> text")).toBe("<p><span></span> <br/> text</p>");
    expect(await render("<b>bold</b> <br>")).toBe(await render("<b>bold</b> <br />"));
    expect(await render("<Comp />\n<br>")).toBe("<span></span>\n<br/>");
  });

  // ******************************************
  it("a void tag with attributes", async () => {
    expect(await render('<br className="x" />')).toBe('<br class="x"/>');
    expect(await render('a <hr id="y"/> b')).toBe('<p>a <hr id="y"/> b</p>');
  });

  // ******************************************
  it("code fences and inline code", async () => {
    expect(await render("```js\ny << 2 && a <= b\n```")).toBe(
      '<pre><code class="language-js">y &lt;&lt; 2 &amp;&amp; a &lt;= b\n</code></pre>',
    );
    expect(await render("`x << 1`")).toBe("<p><code>x &lt;&lt; 1</code></p>");
  });

  // ******************************************
  it("expressions", async () => {
    expect(await render("{1 <= 2 ? 'yes' : 'no'}")).toBe("yes");
  });

  // ******************************************
  it("real JSX", async () => {
    expect(await render("<Comp>x</Comp>")).toBe("<span>x</span>");
    expect(await render("<>frag</>")).toBe("frag");
    expect(await render("a <b>bold</b>")).toBe("<p>a <b>bold</b></p>");
  });

  // ******************************************
  it("an unclosed tag is still an error", async () => {
    await expect(render("a <b")).rejects.toThrow(/Unexpected end of file/);
    await expect(render("a <b>bold")).rejects.toThrow(/Expected a closing tag/);
  });
});
