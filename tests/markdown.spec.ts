import { describe, it, expect } from "vitest";
import dedent from "dedent";

import { processMd } from "./util/index.js";

describe("without remark-mdx", () => {
  // ******************************************
  it("does nothing, markdown is the same as without the plugin", async () => {
    const input = dedent`
      a << b, c <= d, e<-f, I <3 you

      line<br>next

      <br>

      <hr>

      <div>html</div>

      ## Usage {#custom}
    `;

    expect(await processMd(input)).toBe(await processMd(input, false));
    expect(await processMd(input)).toMatchInlineSnapshot(`
      "
      <p>a &#x3C;&#x3C; b, c &#x3C;= d, e&#x3C;-f, I &#x3C;3 you</p>
      <p>line<br>next</p><br>
      <hr>
      <div>html</div>
      <h2>Usage {#custom}</h2>
      "
    `);
  });
});
