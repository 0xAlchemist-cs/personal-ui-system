import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { GalleryPage } from './GalleryPage';
import { ComponentDetail } from './ComponentDetail';
import type { GallerySelection } from './ComponentDetail';
import { getDefinition } from './registry';
import { PreviewStage } from './PreviewStage';
import type { PresetId } from '../document/types';

function GalleryExample({ broken = false }: { broken?: boolean }) {
  const [event, setEvent] = useState<GallerySelection | null>(null);
  return <><GalleryPage onAdd={setEvent} coverBase={broken ? '/missing-covers' : '/studio-covers'} /><aside className="sg-story-event" aria-label="实际加入事件" aria-live="polite"><strong>M03 事件记录</strong><pre>{event ? JSON.stringify(event, null, 2) : '尚未触发加入事件'}</pre></aside></>;
}
function DetailExample() {
  const [open, setOpen] = useState(true);
  const [event, setEvent] = useState<GallerySelection | null>(null);
  return <div className="sg-gallery"><button onClick={() => setOpen(true)}>打开 Switch 详情</button>{open && <ComponentDetail componentId="Switch" onClose={() => {}} onAfterClose={() => setOpen(false)} onAdd={setEvent} />}<pre aria-label="实际加入事件">{event ? JSON.stringify(event) : '尚未触发加入事件'}</pre></div>;
}
function Capture() {
  const params = new URLSearchParams(window.location.search);
  const componentId = params.get('component') ?? 'Button';
  const definition = getDefinition(componentId);
  const presetId = (params.get('preset') ?? 'minimal-saas') as PresetId;
  const variant = definition?.variants.find(v => v.id === (params.get('variant') ?? 'default'));
  if (!definition || !variant) return <p role="alert">未知组件或变体</p>;
  return <div data-capture-props={JSON.stringify(variant.props)}><PreviewStage definition={definition} props={variant.props} presetId={presetId} capture /></div>;
}
const meta = { id: 'studio-gallery', title: 'Studio/组件图库', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Gallery: Story = { render: () => <GalleryExample /> };
export const BrokenCover: Story = { render: () => <GalleryExample broken /> };
export const Detail: Story = { render: () => <DetailExample /> };
export const CoverCapture: Story = { render: () => <Capture /> };
