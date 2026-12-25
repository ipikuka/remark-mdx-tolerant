import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";
import gfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeFormat from "rehype-format";
import rehypeStringify from "rehype-stringify";
import { evaluate } from "@mdx-js/mdx";
import { createElement } from "react";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import type { MDXComponents } from "mdx/types";
import type { Root } from "mdast";
import type { VFileCompatible, Value } from "vfile";

import plugin, { type Options } from "../../src/index.js";

/**
 * MDX with `@mdx-js/mdx`, rendered to HTML with React.
 */
export const processMdx = async (
  source: string,
  components?: MDXComponents,
  withPlugin = true,
  options?: Options,
): Promise<string> => {
  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: withPlugin ? [[plugin, options]] : [],
  });

  return renderToStaticMarkup(createElement(Content, { components }));
};

/**
 * The mdast of MDX with `remark-mdx`, without positions.
 */
export const parseMdx = (source: string, options?: Options): Root => {
  const tree = unified().use(remarkParse).use(remarkMdx).use(plugin, options).parse(source);

  return JSON.parse(
    JSON.stringify(tree, (key, value: unknown) => (key === "position" ? undefined : value)),
  );
};

const compiler = (withPlugin: boolean) =>
  unified()
    .use(remarkParse)
    .use(gfm)
    .use(withPlugin ? [plugin] : [])
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeFormat)
    .use(rehypeStringify, { allowDangerousHtml: true });

/**
 * Markdown, without `remark-mdx`.
 */
export const processMd = async (
  contents: VFileCompatible,
  withPlugin = true,
): Promise<Value> => {
  return compiler(withPlugin)
    .process(contents)
    .then((file) => file.value);
};
