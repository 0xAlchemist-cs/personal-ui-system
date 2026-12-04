import type { Meta, StoryObj } from '@storybook/react-vite';
import { StudioWorkbenchHost } from './StudioWorkbenchHost';

/** Real cross-module consumption: ProjectLibrary → SaveBoundary → Workbench → Editor → ExportDialog. */
const meta = { id: 'studio-integration', title: 'Studio/集成工作台', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const ConsumptionHost: Story = { render: () => <StudioWorkbenchHost /> };
