import { useState } from 'react';
import { StudioSelectionWorkbench } from './cart/StudioSelectionWorkbench';
import { ProjectLibrary } from './storage/ProjectLibrary';
import { ProjectSaveBoundary } from './storage/ProjectSaveBoundary';
import type { ProjectSession } from './storage/projects';

/**
 * Phase-1 consumption host: the real selection workbench wired to the real ProjectLibrary,
 * ProjectSaveBoundary and ExportDialog. Exactly one boundary saver per open project; the
 * confirmation event commits the sidecar ({alternatives, confirmedInputKey}), every other
 * complete edit keeps the loaded sidecar, and leaving always flushes first. App.tsx keeps
 * rendering the members page until the M08 gate switches the default entry.
 */
export function StudioWorkbenchHost() {
  const [session, setSession] = useState<ProjectSession | null>(null);
  if (!session) return <ProjectLibrary onOpen={next => setSession(next)} />;
  return <ProjectSaveBoundary
    session={session}
    onChange={next => setSession(current => (current ? { ...current, project: next } : current))}
    onLeave={() => setSession(null)}>
    {({ project, commit }) => <StudioSelectionWorkbench
      project={project}
      initialAlternatives={session.metadata?.alternatives}
      requiresReconfirmation={session.requiresReconfirmation}
      confirmationIssue={session.confirmationIssue}
      onConfirm={event => commit(event.project, { alternatives: event.alternatives, confirmedInputKey: event.inputKey })}
      onProjectChange={next => commit(next)}
    />}
  </ProjectSaveBoundary>;
}
