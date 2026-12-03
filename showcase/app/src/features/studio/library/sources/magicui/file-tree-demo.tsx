import { Tree, type TreeViewElement } from '../../vendor/magicui/file-tree';
const elements: TreeViewElement[] = [{ id: 'src', name: 'src', type: 'folder', children: [{ id: 'index', name: 'index.ts' }, { id: 'notes', name: 'notes.md' }, { id: 'components', name: 'components', type: 'folder', children: [{ id: 'button', name: 'button.tsx' }] }] }];
export default function FileTreeDemo() {
  return <div className="s03-demo" data-s03="file-tree"><div className="s03-file-tree"><h2>想法的目录。</h2><Tree elements={elements} initialSelectedId="notes" initialExpandedItems={['src']} className="h-64" /><p>可以展开、折叠和选择，不访问磁盘。</p></div></div>;
}
