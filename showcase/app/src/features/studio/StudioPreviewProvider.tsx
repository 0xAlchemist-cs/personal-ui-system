import { ConfigProvider, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { CSSProperties, PropsWithChildren } from 'react';
import primitives from '../../../../../design-system/tokens/primitives.json';
import semantic from '../../../../../design-system/tokens/semantic.json';
import minimal from '../../../../../design-system/styles/minimal-saas.json';
import editorial from '../../../../../design-system/styles/developer-editorial.json';
import enterprise from '../../../../../design-system/styles/enterprise-data.json';
import { resolveTokens } from '../../theme/resolve-tokens';
import { createAntdTheme } from '../../theme/antd-theme';
import type { PresetId } from './document/types';

const presets = { 'minimal-saas': minimal, 'developer-editorial': editorial, 'enterprise-data': enterprise };
const resolved = Object.fromEntries(Object.entries(presets).map(([id, preset]) => [id,
  resolveTokens(primitives.tokens, semantic.tokens, preset.tokens),
])) as Record<PresetId, Record<string, string>>;

export function StudioPreviewProvider({ presetId, children }: PropsWithChildren<{ presetId: PresetId }>) {
  const tokens = resolved[presetId];
  const variables = Object.fromEntries(Object.entries(tokens).map(([key, value]) => [
    `--pui-${key.replaceAll('.', '-').replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, value,
  ])) as CSSProperties;
  return <ConfigProvider locale={zhCN} button={{ autoInsertSpace: false }} theme={{ ...createAntdTheme(tokens), inherit: false,
    algorithm: presetId === 'developer-editorial' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    components: { Progress: { defaultColor: tokens['color.accent'] } } }}>
    <div className="studio-theme" data-preset={presetId} style={variables}>{children}</div>
  </ConfigProvider>;
}
