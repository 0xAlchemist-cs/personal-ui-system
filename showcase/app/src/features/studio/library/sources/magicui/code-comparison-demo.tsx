import { CodeComparison } from '../../vendor/magicui/code-comparison';
const beforeCode = `export function title(name: string) { // [!code focus]
  const label = name.trim(); // [!code --]
  return "Hello, " + label; // [!code --]
}

const preview = title("Studio");
console.log(preview);`;
const afterCode = `export function title(name: string) { // [!code focus]
  const label = name.trim() || "灵感"; // [!code ++]
  return "你好，" + label; // [!code ++]
}

const preview = title("Studio");
console.log(preview);`;
export default function CodeComparisonDemo() {
  return <div className="s03-demo" data-s03="code-comparison"><CodeComparison beforeCode={beforeCode} afterCode={afterCode} language="typescript" filename="title.ts" lightTheme="github-light" darkTheme="github-dark" highlightColor="rgba(124,58,237,0.12)" /></div>;
}
