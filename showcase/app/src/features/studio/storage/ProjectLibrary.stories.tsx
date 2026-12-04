import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from 'antd';
import { useState } from 'react';
import { ProjectLibrary } from './ProjectLibrary';
import { ProjectSaveBoundary } from './ProjectSaveBoundary';
import { FavoriteButton } from './FavoriteButton';
import type { ProjectSession } from './projects';
import { ExportDialog } from '../export/ExportDialog';
import { Button } from 'antd';

export function LibraryJourney() {
  const [session, setSession] = useState<ProjectSession | null>(null);
  const [exporting, setExporting] = useState(false);
  return session ? <ProjectSaveBoundary session={session} onChange={project => setSession({ ...session, project })} onLeave={() => setSession(null)}>
    {({ project, commit }) => <section><h1>项目状态 · {project.title}</h1><p>此独立 Story 用完整表单提交验证保存，不替代 M05 编辑器。</p>
      <form onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); commit({ ...project, purpose: String(form.get('purpose')) }); }}>
        <label>项目用途<Input name="purpose" aria-label="项目用途" defaultValue={project.purpose} /></label><Button htmlType="submit">提交完整编辑</Button>
      </form><FavoriteButton componentId="Hero" variantId="default" /><Button onClick={() => setExporting(true)}>导出实施参考</Button>
      <pre data-testid="project-json">{JSON.stringify(project, null, 2)}</pre>
      <p data-testid="session-confirmation">{JSON.stringify({ metadata: session.metadata, requiresReconfirmation: session.requiresReconfirmation })}</p>
      {exporting && <ExportDialog project={project} onProjectChange={commit} onClose={() => setExporting(false)} />}
    </section>}
  </ProjectSaveBoundary> : <ProjectLibrary onOpen={setSession} />;
}
const meta = { id: 'studio-library', title: 'Studio/本机项目库', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Library: Story = { render: () => <LibraryJourney /> };
