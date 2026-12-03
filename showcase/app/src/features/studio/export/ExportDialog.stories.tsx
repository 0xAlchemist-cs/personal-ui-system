import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from 'antd';
import { useState } from 'react';
import { DocumentPreview } from '../document/DocTree';
import { referenceProject, styledFreeProject } from './frontend-fixtures';
import { ExportDialog } from './ExportDialog';

function ExportStory({ multiPage = false, free = false }: { multiPage?: boolean; free?: boolean }) {
  const [project, setProject] = useState(() => { const result = referenceProject(multiPage); if (free) { result.candidates = []; result.sourceVariantId = null; } return result; });
  const [open, setOpen] = useState(true);
  return <div><Button onClick={() => setOpen(true)}>打开导出</Button><DocumentPreview doc={project.workingDoc!} device="desktop" />
    {open && <ExportDialog project={project} onProjectChange={setProject} onClose={() => setOpen(false)} />}</div>;
}
function RendererStory({ flow = false }: { flow?: boolean }) {
  const [project, setProject] = useState(() => styledFreeProject(flow));
  const [open, setOpen] = useState(false);
  return <div><Button onClick={() => setOpen(true)}>导出样式代表稿</Button><DocumentPreview doc={project.workingDoc!} device="desktop" runtime={{ active: false, reducedMotion: true }} />
    {open && <ExportDialog project={project} onProjectChange={setProject} onClose={() => setOpen(false)} />}</div>;
}
const meta = { id: 'studio-export', title: 'Studio/导出参考', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Final: Story = { render: () => <ExportStory /> };
export const MultiPage: Story = { render: () => <ExportStory multiPage /> };
export const FreeDraft: Story = { render: () => <ExportStory free /> };
export const StyledFree: Story = { render: () => <RendererStory /> };
export const StyledFlow: Story = { render: () => <RendererStory flow /> };
