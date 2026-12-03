export type EffectSourceId = 'magicui' | 'react-bits';
export type EffectId = `${EffectSourceId}/${string}`;

export interface SourceRef {
  repository: string;
  commit: string;
  files: string[];
  license: string;
  licenseUrl: string;
}

export type PreviewMessage =
  | { type: 'library-preview-ready'; id: EffectId }
  | { type: 'library-preview-error'; id: string; message: string }
  | { type: 'library-preview-escape'; id: EffectId };
