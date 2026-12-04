import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { applyEdits } from '../document/commands';
import { createWorkingDoc } from '../document/working-doc';
import { createProject } from '../document/project';
import { getDefinition } from '../gallery/registry';
import { DocumentPreview } from '../document/DocTree';
import type { StudioProject } from '../document/types';
import { acceptCandidateBatch, generateCandidates } from '../layouts/generate';
import { fixtureA, fixtureD } from '../layouts/fixtures';
import { StudioSelectionWorkbench } from '../cart/StudioSelectionWorkbench';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import { StudioEditor } from './StudioEditor';

function candidateDraft(): StudioProject {
  const base = fixtureA();
  const batch = generateCandidates(base, 1);
  const withBatch = acceptCandidateBatch(base, batch);
  return createWorkingDoc(withBatch, withBatch.candidates[0]!.id);
}

function freeAssemblyDraft(): StudioProject {
  return createWorkingDoc(fixtureD(), null);
}

/** Free container with two overlapping buttons (later child on top) and a mobile-only clip. */
function overlapDraft(): StudioProject {
  const project = createWorkingDoc(fixtureD(), null);
  const button = project.cart.find(item => item.componentId === 'Button')!;
  const doc = applyEdits(project.workingDoc!, [
    { type: 'insert-container', pageId: 'website', parentId: 'root-0', index: 0, mode: 'free', style: { widthMode: 'fixed', width: 900, heightMode: 'fixed', height: 420, padding: 0 } },
    { type: 'insert', pageId: 'website', parentId: 'root-0-container', index: 0, item: button },
    { type: 'insert', pageId: 'website', parentId: 'root-0-container', index: 1, item: button },
    { type: 'set-style', nodeId: 'item-4-node', device: 'base', patch: { position: 'free', x: 40, y: 40, widthMode: 'fixed', width: 260, heightMode: 'fixed', height: 80 } },
    { type: 'set-style', nodeId: 'item-4-node-2', device: 'base', patch: { position: 'free', x: 180, y: 96, widthMode: 'fixed', width: 260, heightMode: 'fixed', height: 80 } },
    { type: 'set-style', nodeId: 'item-4-node-2', device: 'mobile', patch: { position: 'free', x: 300, y: 60 } },
    { type: 'set-style', nodeId: 'root-0-container', device: 'mobile', patch: { width: 360 } },
    { type: 'set-props', nodeId: 'item-4-node-2', patch: { label: '上层按钮' } },
  ]);
  return { ...project, workingDoc: doc };
}

/** A legacy desktop override must stay visible, editable and resettable — never silently cleared. */
function desktopOverrideDraft(): StudioProject {
  const project = candidateDraft();
  const doc = applyEdits(project.workingDoc!, [
    { type: 'set-style', nodeId: Object.keys(project.workingDoc!.nodes).find(id => project.workingDoc!.nodes[id]!.componentId === 'Hero')!, device: 'desktop', patch: { padding: 96, widthMode: 'fixed', width: 400 } },
  ]);
  return { ...project, workingDoc: doc };
}

function dragDraft(): StudioProject {
  const project = overlapDraft();
  return { ...project, workingDoc: applyEdits(project.workingDoc!, [
    { type: 'set-style', nodeId: 'root-0-container', device: 'base', patch: { width: 600, height: 220, padding: 24 } },
    { type: 'insert-container', pageId: 'website', parentId: 'root-0', index: 1, mode: 'column', style: { widthMode: 'fixed', width: 600, heightMode: 'fixed', height: 180, padding: 24 } },
    { type: 'insert', pageId: 'website', parentId: 'root-0-container-2', index: 0, item: project.cart.find(item => item.componentId === 'Button')! },
  ]) };
}

function runtimeDraft(): StudioProject {
  const project = createProject('编辑与运行分离');
  project.cart = ['Tabs', 'EditDialog', 'Hero', 'Progress', 'TextInput', 'Button'].map((componentId, i) => ({
    id: `runtime-${i}`, componentId, variantId: 'default', props: structuredClone(getDefinition(componentId)!.variants[0]!.props),
  }));
  project.pagePlan = { pages: [{ id: 'runtime', title: '运行交互', kind: 'detail' }], assignments: { runtime: project.cart.map(item => item.id) } };
  project.planConfirmed = true;
  const draft = createWorkingDoc(project, null);
  return { ...draft, workingDoc: applyEdits(draft.workingDoc!, project.cart.map((item, index) => ({ type: 'insert' as const, pageId: 'runtime', parentId: 'root-0', index, item }))) };
}

const meta = { id: 'studio-editor', title: 'Studio/编辑器', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Interactive({ initial }: { initial: StudioProject }) {
  const [project, setProject] = useState(initial);
  return <StudioPreviewProvider presetId={project.workingDoc?.presetId ?? 'minimal-saas'}>
    <StudioEditor project={project} onChange={setProject} />
    <details><summary>验收数据 · 当前项目</summary><pre data-testid="editor-project">{JSON.stringify(project, null, 2)}</pre></details>
  </StudioPreviewProvider>;
}

export const CandidateEdit: Story = { render: () => <Interactive initial={candidateDraft()} /> };
export const FreeAssembly: Story = { render: () => <Interactive initial={freeAssemblyDraft()} /> };
export const FreeOverlapAndMobileClip: Story = { render: () => <Interactive initial={overlapDraft()} /> };
export const LegacyDesktopOverride: Story = { render: () => <Interactive initial={desktopOverrideDraft()} /> };
export const CrossContainerDrag: Story = { render: () => <Interactive initial={dragDraft()} /> };
export const RuntimeInteractions: Story = { render: () => <Interactive initial={runtimeDraft()} /> };
export const FrozenRuntime: Story = { render: () => <DocumentPreview doc={runtimeDraft().workingDoc!} device="desktop" runtime={{ active: false, reducedMotion: true }} /> };
export const JourneyFromComparison: Story = { render: () => <StudioSelectionWorkbench initialProject={fixtureD()} /> };
