import type { Plugin } from "unified";
import type { Root } from "mdast";
import type {} from "remark-parse";
import { mdxTolerant } from "micromark-extension-mdx-tolerant";
import { mdxTolerantFromMarkdown } from "mdast-util-mdx-tolerant";

/**
 *
 * This plugin, for MDX only, keeps the MDX parser from crashing on input that
 * can never be JSX or an expression:
 *
 * - `<<` (or longer), `<=`, `<-`, `<` + digit become plain text;
 * - unclosed, lowercase `<br>` and `<hr>` become the same elements MDX makes
 *   for `<br />` and `<hr />`;
 * - a heading id, `{#id}`, becomes plain text, for the plugins that read it.
 *
 * Everything else is left to MDX: self-closing tags, any uppercase name
 * (`<Br />` is a component reference), `<br></br>`, attributes, real JSX.
 *
 * It registers the syntax extension `micromark-extension-mdx-tolerant` and the
 * mdast extension `mdast-util-mdx-tolerant`. Use it after `remark-mdx`, as
 * `@mdx-js/mdx` does (its `remarkPlugins` come after it). Without `remark-mdx`
 * it does nothing.
 *
 * for example:
 *
 * a << b, c <= d<br>e
 *
 */
const plugin: Plugin<void[], Root> = function () {
  const data = this.data();

  (data.micromarkExtensions ??= []).push(mdxTolerant());
  (data.fromMarkdownExtensions ??= []).push(mdxTolerantFromMarkdown());
};

export default plugin;
