import { readFileSync } from 'node:fs';
import { defineConfig } from 'fumadocs-mdx/config';

type Node = {
  type: string;
  name?: string | null;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: Node[];
};

/**
 * `<Example name="bar-chart-stacked" />` in a docs page gets the code of components/examples/bar-chart-stacked.tsx
 * as its child, so a page names an example once and its code block always matches the file.
 */
function remarkExampleCode() {
  return (tree: Node) => {
    const visit = (node: Node) => {
      if (node.type === 'mdxJsxFlowElement' && node.name === 'Example' && !node.children?.length) {
        const name = node.attributes?.find((attribute) => attribute.name === 'name')?.value;
        if (typeof name !== 'string') throw new Error('<Example> needs a name');
        const value = readFileSync(`components/examples/${name}.tsx`, 'utf8').trimEnd();
        node.children = [{ type: 'code', lang: 'tsx', value } as Node];
        return;
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [remarkExampleCode],
  },
});
