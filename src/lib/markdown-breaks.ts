// Models write `<br>` inside Markdown table cells, because a cell cannot hold
// a real new line. Raw HTML is never rendered in an answer (safety), so the
// `<br>` showed as text. This turns exactly that tag into a line break and
// leaves every other piece of HTML as plain text.
// No value imports, so the unit tests can load this file on its own.

type Node = {
  type: string;
  value?: string;
  children?: Node[];
};

const BR = /^<br\s*\/?>$/i;

/** remark plugin: `<br>`, `<br/>`, `<br />` become line breaks. */
export function remarkBreakTags() {
  return (tree: Node) => {
    replaceBreaks(tree);
  };
}

/** Exported for the unit tests. */
export function replaceBreaks(node: Node): void {
  if (!node.children) return;
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (
      child.type === "html" &&
      child.value !== undefined &&
      BR.test(child.value.trim())
    ) {
      node.children[i] = { type: "break" };
    } else {
      replaceBreaks(child);
    }
  }
}
