import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import type { StudioProject } from '../document/types';
import { StudioSelectionWorkbench } from '../cart/StudioSelectionWorkbench';
import { groupingInput } from '../cart/transitions';
import { createWorkingDoc } from '../document/working-doc';
import { acceptCandidateBatch, generateCandidates } from './generate';
import { fixtureA, fixtureB, fixtureC } from './fixtures';
import { CandidateComparison } from './CandidateComparison';
import type { ComparisonEvent } from './CandidateComparison';
import './layouts.css';

const confirmedEvent = (project: StudioProject): ComparisonEvent =>
  ({ project: structuredClone(project), inputKey: groupingInput(project), alternatives: {} });

/** Keeps the confirmed event snapshot stable while the live project evolves through the UI. */
function ComparisonHarness({ initial, preselect = false }: { initial: StudioProject; preselect?: boolean }) {
  const [event] = useState(() => confirmedEvent(initial));
  const [project, setProject] = useState(() => {
    const withBatch = acceptCandidateBatch(initial, generateCandidates(initial, 1));
    return preselect ? createWorkingDoc(withBatch, withBatch.candidates[1]?.id ?? null) : withBatch;
  });
  return <div className="sc-workbench"><CandidateComparison event={event} project={project} currentInputKey={groupingInput(project)} onChange={setProject} /></div>;
}

const meta = { id: 'studio-candidates', title: 'Studio/方案比较', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const JourneyA: Story = { render: () => <StudioSelectionWorkbench initialProject={fixtureA()} /> };
export const JourneyB: Story = { render: () => <StudioSelectionWorkbench initialProject={fixtureB()} /> };
export const JourneyC: Story = { render: () => <StudioSelectionWorkbench initialProject={fixtureC()} /> };
export const Comparison: Story = { render: () => <ComparisonHarness initial={fixtureB()} /> };
export const Handoff: Story = { render: () => <ComparisonHarness initial={fixtureA()} preselect /> };
