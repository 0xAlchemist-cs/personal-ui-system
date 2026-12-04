import { cva } from 'class-variance-authority';
// Fixed upstream dock.tsx constant, split only to preserve its public export
// without mixing Fast Refresh component and non-component declarations.
export const dockVariants = cva('supports-backdrop-blur:bg-white/10 supports-backdrop-blur:dark:bg-black/10 mx-auto mt-8 flex h-[58px] w-max items-center justify-center gap-2 rounded-2xl border p-2 backdrop-blur-md');
