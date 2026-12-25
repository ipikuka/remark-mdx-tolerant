import type { Plugin } from "unified";
import type { Root } from "mdast";
import type {} from "remark-parse";
import { mdxTolerant } from "micromark-extension-mdx-tolerant";
import { mdxTolerantFromMarkdown } from "mdast-util-mdx-tolerant";

export type Options = {
  /**
   * Keep a custom id, `{#id}`, as text instead of throwing an error.
   * It does not make it the id of the heading, it is up to other plugins.
   *
   * default is `false`
   */
  tolerateCustomIdInBraces?: boolean;

  /**
   * Keep the curly braces of the expressions in the alt of an image, as in markdown;
   * `![{a.b}](c)` has the alt `{a.b}`, instead of `a.b`.
   *
   * default is `false`
   */
  keepBracesInImageAlt?: boolean;
};

/**
 *
 * This plugin, for MDX only, keeps the MDX parser from crashing on input that
 * can never be JSX or an expression:
 *
 * - `<<` (or longer), `<=`, `<-`, `<` + digit become plain text;
 * - unclosed, lowercase `<br>` and `<hr>` become the same elements MDX makes
 *   for `<br />` and `<hr />`;
 * - a custom id, `{#id}`, becomes plain text, for the plugins that read it, only
 *   with the option `tolerateCustomIdInBraces`.
 *
 * With the option `keepBracesInImageAlt`, it also keeps the curly braces in the
 * alt of an image, which MDX removes.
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
const plugin: Plugin<[Options?], Root> = function (options) {
  const data = this.data();

  (data.micromarkExtensions ??= []).push(
    mdxTolerant({ tolerateCustomIdInBraces: options?.tolerateCustomIdInBraces }),
  );
  (data.fromMarkdownExtensions ??= []).push(
    mdxTolerantFromMarkdown({ keepBracesInImageAlt: options?.keepBracesInImageAlt }),
  );
};

export default plugin;
