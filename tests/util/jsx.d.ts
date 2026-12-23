import type { JSX as ReactJSX } from "react";

// `@types/mdx` uses the global `JSX` namespace, which `@types/react` 19 no longer declares
declare global {
  namespace JSX {
    type Element = ReactJSX.Element;
    type ElementClass = ReactJSX.ElementClass;
    type ElementType = ReactJSX.ElementType;
    type IntrinsicElements = ReactJSX.IntrinsicElements;
  }
}
