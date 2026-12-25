# remark-mdx-tolerant

**A robust Next.js newsletter `Next.js Weekly` is sponsoring me** 💖
[![NextjsWeekly banner](./assets/next-js-weekly.png)](https://nextjsweekly.com/)

A warm thanks 🙌 to [@ErfanEbrahimnia](https://github.com/ErfanEbrahimnia), [@avitorio](https://github.com/avitorio), [@recepkyk](https://github.com/recepkyk), and [@LSeaburg](https://github.com/LSeaburg) for the [support](https://github.com/sponsors/ipikuka) 💖

---

[![npm version][badge-npm-version]][url-npm-package]
[![npm downloads][badge-npm-download]][url-npm-package]
[![publish to npm][badge-publish-to-npm]][url-publish-github-actions]
[![code-coverage][badge-codecov]][url-codecov]
[![type-coverage][badge-type-coverage]][url-github-package]
[![typescript][badge-typescript]][url-typescript]
[![license][badge-license]][url-license]

This package is a [**unified**][unified] ([**remark**][remark]) plugin **for [MDX][mdx] to keep the parser from crashing on `<<`, `<=`, `<-`, `<3`, unclosed `<br>` and `<hr>`, and optionally the custom id `{#id}`.** It can also keep the curly braces in the alt of an image.

[**unified**][unified] is a project that transforms content with abstract syntax trees (ASTs) using the new parser [**micromark**][micromark]. [**remark**][remark] adds support for markdown to unified. [**mdast**][mdast] is the Markdown Abstract Syntax Tree (AST) which is a specification for representing markdown in a syntax tree.

**This plugin is a remark plugin that extends the MDX parser.**

## When should I use this?

In MDX, every `<` starts JSX. So text like `a << b`, `a <= b`, `a<-b` or `I <3 you` stops the compilation with an error, and so does an unclosed `<br>` or `<hr>`, which are common in markdown written for HTML. And every `{` starts an expression, so a heading with a custom id, `## Usage {#custom}`, stops it too. In the alt of an image, `![{a.b}](x.png)`, the curly braces are removed silently.

**`remark-mdx-tolerant`** is useful if you want MDX to read them as markdown does. It is for MDX only; in markdown, without MDX, it does nothing.

## Installation

This package is suitable for ESM only. In Node.js (version 16+), install with npm:

```bash
npm install remark-mdx-tolerant
```

or

```bash
yarn add remark-mdx-tolerant
```

## Usage

Say we have the following file, `example.mdx`:

```markdown
a << b, c <= d, e<-f, I <3 you<br>
next line

<hr>
```

And our module, `example.js`, looks as follows:

```javascript
import { read } from "to-vfile";
import { compile } from "@mdx-js/mdx";
import remarkMdxTolerant from "remark-mdx-tolerant";

main();

async function main() {
  const file = await compile(await read("example.mdx"), {
    remarkPlugins: [remarkMdxTolerant],
  });

  console.log(String(file));
}
```

The compiled MDX, when it is rendered, yields:

```html
<p>a &lt;&lt; b, c &lt;= d, e&lt;-f, I &lt;3 you<br/>
next line</p>
<hr/>
```

Without **`remark-mdx-tolerant`**, you’d get an error:

```text
Unexpected character `<` (U+003C) before name, expected a character that can start a name, such as a letter, `$`, or `_`
```

It works the same with the tools built on `@mdx-js/mdx`, like [`next-mdx-remote-client`][next-mdx-remote-client], with the plugin in the `remarkPlugins` of `mdxOptions`.

> [!IMPORTANT]
> With `unified` directly, use the plugin **after** `remark-mdx`, as `@mdx-js/mdx` does with the `remarkPlugins`:
>
> ```javascript
> unified().use(remarkParse).use(remarkMdx).use(remarkMdxTolerant)
> ```
>
> Before `remark-mdx`, MDX reads `<` first and the error is still there.

## What it tolerates

**1. Sequences that can never be JSX**, read as text:

| Input | Result |
| --- | --- |
| `a << b`, `a <<< b` | `a << b`, `a <<< b` |
| `a <= b` | `a <= b` |
| `a<-b` | `a<-b` |
| `I <3 you` | `I <3 you` |

**2. Unclosed, lowercase `<br>` and `<hr>`**, read as if they were self-closing:

| Input | Same as |
| --- | --- |
| `<br>`, `<br >` | `<br />` |
| `<hr>`, `<hr >` | `<hr />` |
| `a<br>b` | `a<br />b` |
| `<br> <hr>` | `<br /> <hr />` |
| `<br> <Comp />`, `<br> {1}` | `<br /> <Comp />`, `<br /> {1}` |

A line of tags is read as MDX reads it too: like `<br /> <hr />`, the line `<br> <hr>` ends the paragraph before it, and with text on it, `<br> text`, it is a paragraph.

One case is left to MDX: a line that has only JSX tags on it, like `<Comp /> <br>`. MDX reads all of its tags, so `<br>` there is an open tag without its closing tag. Write `<br />` in such a line, or put `<br>` on its own line. With any text on the line, it is a paragraph and `<br>` is fine:

| Input | Result |
| --- | --- |
| `<Comp /> <br>` | error, only tags on the line |
| `<Comp /> <br> text` | a paragraph, fine |
| `<b>bold</b> <br>` | fine, `bold` is text |
| `<Comp />` and `<br>` on the next line | fine |

**3. A custom id, `{#id}`**, read as text, only with the option [`tolerateCustomIdInBraces`](#toleratecustomidinbraces):

| Input | Result |
| --- | --- |
| `## Usage {#custom}` | a heading with the text `Usage {#custom}` |
| `text {#custom}` | a paragraph with the text `text {#custom}` |

`{#id}` can never be an expression, since `#` can not start one in JavaScript. The id has no spaces and no braces, and does not start with `!`. This plugin only keeps the text; to make it the `id` of the heading, add a plugin like [`remark-custom-header-id`][remark-custom-header-id], which does not work with `{#id}` in MDX on its own.

**Everything else is left to MDX**, as it is:

- self-closing tags, `<br />`, and tags with attributes, `<br className="x" />`;
- a tag with its closing tag, `<br></br>`;
- any uppercase name, `<BR />` or `<Hr>x</Hr>`, which is a component; an unclosed `<BR>` is still an error;
- real JSX, expressions `{1 <= 2}`, code and inline code;
- `{#id}` at the start of a line, and `{#a b}` or `{#}`, which are still errors, as any `{#id}` without the option;
- other syntax errors, like `a <b` or an unclosed `<b>`.

The typography, like `«` for `<<` or `≤` for `<=`, is not done here.

## Options

All options are optional, and `false` by default.

```typescript
export type Options = {
  tolerateCustomIdInBraces?: boolean;
  keepBracesInImageAlt?: boolean;
};
```

### tolerateCustomIdInBraces

It is a **boolean** option to keep a custom id, `{#id}`, as text instead of throwing an error.

```javascript
use(remarkMdxTolerant, { tolerateCustomIdInBraces: true });
```

Now, `## Usage {#custom}` is a heading with the text `Usage {#custom}`, as in markdown.

### keepBracesInImageAlt

It is a **boolean** option to keep the curly braces of the expressions in the alt of an image, as in markdown.

```javascript
use(remarkMdxTolerant, { keepBracesInImageAlt: true });
```

| Input | `alt` in MDX | `alt` with the option |
| --- | --- | --- |
| `![{a}](x.png)` | `a` | `{a}` |
| `![{a.b.c}](x.png)` | `a.b.c` | `{a.b.c}` |
| `![logo of {a.b}](x.png)` | `logo of a.b` | `logo of {a.b}` |
| `![{{a}}](x.png)` | `{a}` | `{a}`, it has braces already |

It does not evaluate the expression, it only keeps the braces, so another plugin can find it. Use it with [`recma-mdx-interpolate`][recma-mdx-interpolate] to have the value in the alt:

```javascript
await compile(source, {
  remarkPlugins: [[remarkMdxTolerant, { keepBracesInImageAlt: true }]],
  recmaPlugins: [recmaMdxInterpolate],
});
```

What is not an expression, like `![{two words}](x.png)`, is still an error of MDX.

## Syntax tree

This plugin extends the parser with [`micromark-extension-mdx-tolerant`][micromark-extension-mdx-tolerant] and [`mdast-util-mdx-tolerant`][mdast-util-mdx-tolerant]. The sequences and `{#id}` are text nodes, and `<br>` and `<hr>` are `mdxJsxTextElement` or `mdxJsxFlowElement` nodes, the same nodes MDX makes for `<br />` and `<hr />`.

## Types

This package is fully typed with [TypeScript][url-typescript]. The options are exported as `Options`.

## Compatibility

This plugin works with `unified` version 11+, `remark-mdx` version 3+ and `@mdx-js/mdx` version 3+.

## Security

Use of **`remark-mdx-tolerant`** does not involve rehype (hast) or user content so there are no openings for cross-site scripting (XSS) attacks.

## My Plugins

I like to contribute the Unified / Remark / MDX ecosystem, so I recommend you to have a look my plugins.

### Support My Work ([become a sponsor](https://github.com/sponsors/ipikuka) 🚀)

If you find **`remark-mdx-tolerant`** or any of my projects is useful and helpful, please consider supporting my work. Your sponsorship means a lot to me and keeps these projects alive and updated! 💖

My sponsors are going to be featured at the very top of the page and proudly displayed on my [Sponsor Wall](https://github.com/sponsors/ipikuka).

Thank you for supporting open source! 🙌

### My Remark Plugins

- [`remark-flexible-code-titles`](https://www.npmjs.com/package/remark-flexible-code-titles)
  – Remark plugin to add titles or/and containers for the code blocks with customizable properties
- [`remark-flexible-containers`](https://www.npmjs.com/package/remark-flexible-containers)
  – Remark plugin to add custom containers with customizable properties in markdown
- [`remark-ins`](https://www.npmjs.com/package/remark-ins)
  – Remark plugin to add `ins` element in markdown
- [`remark-flexible-paragraphs`](https://www.npmjs.com/package/remark-flexible-paragraphs)
  – Remark plugin to add custom paragraphs with customizable properties in markdown
- [`remark-flexible-markers`](https://www.npmjs.com/package/remark-flexible-markers)
  – Remark plugin to add custom `mark` element with customizable properties in markdown
- [`remark-flexible-toc`](https://www.npmjs.com/package/remark-flexible-toc)
  – Remark plugin to expose the table of contents via `vfile.data` or via an option reference
- [`remark-mdx-remove-esm`](https://www.npmjs.com/package/remark-mdx-remove-esm)
  – Remark plugin to remove import and/or export statements (mdxjsEsm)
- [`remark-mdx-remove-expressions`](https://www.npmjs.com/package/remark-mdx-remove-expressions)
  – Remark plugin to remove MDX expressions within curlybraces {} in MDX content
- [`remark-underline-u`](https://www.npmjs.com/package/remark-underline-u)
  – Remark plugin to add `u` element in markdown
- [`remark-mdx-tolerant`](https://www.npmjs.com/package/remark-mdx-tolerant)
  – Remark plugin to tolerate the `<` sequences that can never be JSX (`<<`, `<=`, `<-`, `<3`), the unclosed `<br>` and `<hr>`, and optionally the custom id `{#id}` in MDX, instead of throwing an error
- [`remark-guillemets`](https://www.npmjs.com/package/remark-guillemets)
  – Remark plugin to turn paired `<<` `>>` into guillemets `«` `»` with a customizable inner space, the same way in markdown and MDX

### My Rehype Plugins

- [`rehype-pre-language`](https://www.npmjs.com/package/rehype-pre-language)
  – Rehype plugin to add language information as a property to `pre` element
- [`rehype-highlight-code-lines`](https://www.npmjs.com/package/rehype-highlight-code-lines)
  – Rehype plugin to add line numbers to code blocks and allow highlighting of desired code lines
- [`rehype-code-meta`](https://www.npmjs.com/package/rehype-code-meta)
  – Rehype plugin to copy `code.data.meta` to `code.properties.metastring`
- [`rehype-image-toolkit`](https://www.npmjs.com/package/rehype-image-toolkit)
  – Rehype plugin to enhance Markdown image syntax `![]()` and Markdown/MDX media elements (`<img>`, `<audio>`, `<video>`) by auto-linking bracketed or parenthesized image URLs, wrapping them in `<figure>` with optional captions, unwrapping images/videos/audio from paragraph, parsing directives in title for styling and adding attributes, and dynamically converting images into `<video>` or `<audio>` elements based on file extension.

### My Recma Plugins

- [`recma-mdx-escape-missing-components`](https://www.npmjs.com/package/recma-mdx-escape-missing-components)
  – Recma plugin to set the default value `() => null` for the Components in MDX in case of missing or not provided so as not to throw an error
- [`recma-mdx-change-props`](https://www.npmjs.com/package/recma-mdx-change-props)
  – Recma plugin to change the `props` parameter into the `_props` in the `function _createMdxContent(props) {/* */}` in the compiled source in order to be able to use `{props.foo}` like expressions. It is useful for the `next-mdx-remote` or `next-mdx-remote-client` users in `nextjs` applications.
- [`recma-mdx-change-imports`](https://www.npmjs.com/package/recma-mdx-change-imports)
  – Recma plugin to convert import declarations for assets and media with relative links into variable declarations with string URLs, enabling direct asset URL resolution in compiled MDX.
- [`recma-mdx-import-media`](https://www.npmjs.com/package/recma-mdx-import-media)
  – Recma plugin to turn media relative paths into import declarations for both markdown and html syntax in MDX.
- [`recma-mdx-import-react`](https://www.npmjs.com/package/recma-mdx-import-react)
  – Recma plugin to ensure getting `React` instance from the arguments and to make the runtime props `{React, jsx, jsxs, jsxDev, Fragment}` is available in the dynamically imported components in the compiled source of MDX.
- [`recma-mdx-html-override`](https://www.npmjs.com/package/recma-mdx-html-override)
  – Recma plugin to allow selected raw HTML elements to be overridden via MDX components.
- [`recma-mdx-interpolate`](https://www.npmjs.com/package/recma-mdx-interpolate)
  – Recma plugin to enable interpolation of identifiers wrapped in curly braces within the `alt`, `src`, `href`, and `title` attributes of markdown link and image syntax in MDX.

### My Unist/Mdast Utils, Micromark Extensions and Unified Plugins

I also build low-level utilities and plugins for the Unified ecosystem that can be used across Remark, Rehype, Recma, and other unist-based abstract syntax trees (ASTs).

- [`unist-util-find-between`](https://www.npmjs.com/package/unist-util-find-between)
  – Unist utility to find the nodes between two nodes.
- [`unified-log-tree`](https://www.npmjs.com/package/unified-log-tree)
  – Unified plugin to log abstract syntax trees (ASTs) for debugging without mutating.
- [`mdast-util-compose`](https://www.npmjs.com/package/mdast-util-compose)
  – Mdast utility to compose multiple independent trees into a single mutable tree without mutating the original trees.
- [`micromark-extension-mdx-tolerant`](https://www.npmjs.com/package/micromark-extension-mdx-tolerant)
  – Micromark extension to parse the `<` sequences that can never be JSX (`<<`, `<=`, `<-`, `<3`) as text, the unclosed `<br>` and `<hr>` as JSX elements, and optionally the custom id `{#id}` as text in MDX.
- [`mdast-util-mdx-tolerant`](https://www.npmjs.com/package/mdast-util-mdx-tolerant)
  – Mdast utility to turn the tolerated MDX tokens into text and JSX element nodes, for `micromark-extension-mdx-tolerant`.

## License

[MIT License](./LICENSE) © ipikuka

[unified]: https://github.com/unifiedjs/unified
[micromark]: https://github.com/micromark/micromark
[remark]: https://github.com/remarkjs/remark
[remarkplugins]: https://github.com/remarkjs/remark/blob/main/doc/plugins.md
[mdast]: https://github.com/syntax-tree/mdast
[mdx]: https://mdxjs.com
[next-mdx-remote-client]: https://github.com/ipikuka/next-mdx-remote-client
[remark-custom-header-id]: https://www.npmjs.com/package/remark-custom-header-id
[recma-mdx-interpolate]: https://www.npmjs.com/package/recma-mdx-interpolate
[micromark-extension-mdx-tolerant]: https://www.npmjs.com/package/micromark-extension-mdx-tolerant
[mdast-util-mdx-tolerant]: https://www.npmjs.com/package/mdast-util-mdx-tolerant

[badge-npm-version]: https://img.shields.io/npm/v/remark-mdx-tolerant
[badge-npm-download]:https://img.shields.io/npm/dt/remark-mdx-tolerant
[url-npm-package]: https://www.npmjs.com/package/remark-mdx-tolerant
[url-github-package]: https://github.com/ipikuka/remark-mdx-tolerant

[badge-license]: https://img.shields.io/github/license/ipikuka/remark-mdx-tolerant
[url-license]: https://github.com/ipikuka/remark-mdx-tolerant/blob/main/LICENSE

[badge-publish-to-npm]: https://github.com/ipikuka/remark-mdx-tolerant/actions/workflows/publish.yml/badge.svg
[url-publish-github-actions]: https://github.com/ipikuka/remark-mdx-tolerant/actions/workflows/publish.yml

[badge-typescript]: https://img.shields.io/npm/types/remark-mdx-tolerant
[url-typescript]: https://www.typescriptlang.org/

[badge-codecov]: https://codecov.io/gh/ipikuka/remark-mdx-tolerant/graph/badge.svg
[url-codecov]: https://codecov.io/gh/ipikuka/remark-mdx-tolerant

[badge-type-coverage]: https://img.shields.io/badge/dynamic/json.svg?label=type-coverage&prefix=%E2%89%A5&suffix=%&query=$.typeCoverage.atLeast&uri=https%3A%2F%2Fraw.githubusercontent.com%2Fipikuka%2Fremark-mdx-tolerant%2Fmaster%2Fpackage.json
