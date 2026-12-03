import { confirmationIssues, groupingInput } from '../cart/transitions';
import type { NavigationAlternatives } from '../cart/transitions';
import type { Candidate, StudioProject } from '../document/types';
import { enumerateLayouts, decisionDistance, isPrimaryNavigation } from './rules';
import { structuralSignature } from './signature';

export type GenerationOptions = { alternatives?: NavigationAlternatives };

export function generateCandidates(project: StudioProject, seed: number, options: GenerationOptions = {}): Candidate[] {
  const alternatives = options.alternatives ?? {};
  if (!Number.isSafeInteger(seed)) throw new Error('seed 必须是安全整数。');
  if (!project.planConfirmed) throw new Error('请先确认页面分组。');
  for (const [pageId, ids] of Object.entries(alternatives)) {
    if (!project.pagePlan.pages.some(page => page.id === pageId) || ids.some(id => !project.pagePlan.assignments[pageId]?.includes(id) || !project.cart.some(item => item.id === id && isPrimaryNavigation(item)))) throw new Error('备选导航归属已变化，请重新确认分组。');
    const active = project.cart.filter(item => project.pagePlan.assignments[pageId]?.includes(item.id) && isPrimaryNavigation(item) && !ids.includes(item.id));
    if (ids.length && active.length !== 1) throw new Error('请为备选导航保留一个启用的主导航，再重新确认。');
  }
  const issues = confirmationIssues(project, alternatives);
  if (issues.length) throw new Error(`${issues.join(' ')} 请重新确认分组（备选导航需传入本次确认元数据）。`);
  const inputKey = groupingInput(project, alternatives);
  // Candidate origins must not alias a later batch generated for changed input.
  let inputIdentity = 14695981039346656037n;
  for (const character of inputKey) inputIdentity = BigInt.asUintN(64, (inputIdentity ^ BigInt(character.codePointAt(0)!)) * 1099511628211n);
  const seen = new Set(project.generationHistory.filter(entry => entry.inputKey === inputKey).flatMap(entry => entry.signatures));
  const pool = enumerateLayouts(project, alternatives).flatMap((assembly, ordinal) => {
    const signature = structuralSignature(assembly.doc);
    if (seen.has(signature)) return [];
    seen.add(signature);
    return [{ ...assembly, signature, ordinal }];
  });
  // Seeded Fisher-Yates: randomness selects legal structures, never coordinates.
  let state = seed >>> 0;
  for (let i = pool.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  // Find a triple, rather than letting a greedy first choice falsely report scarcity.
  let selected = pool.slice(0, 1);
  search: for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      if (decisionDistance(pool[i]!, pool[j]!) < 2) continue;
      if (selected.length < 2) selected = [pool[i]!, pool[j]!];
      for (let k = j + 1; k < pool.length; k++) {
        if (decisionDistance(pool[i]!, pool[k]!) >= 2 && decisionDistance(pool[j]!, pool[k]!) >= 2) {
          selected = [pool[i]!, pool[j]!, pool[k]!]; break search;
        }
      }
    }
  }
  // A one-decision input may still offer two genuinely different structures, but never three.
  if (selected.length < 2 && pool.length > 1) selected = pool.slice(0, 2);
  return selected.map(assembly => {
    const id = `${project.id}-candidate-${inputIdentity.toString(36)}-${seed}-${assembly.ordinal}`;
    return { id, seed, inputKey, signature: assembly.signature,
      explanation: [assembly.explanation.slice(0, -1).join('\n'), assembly.explanation.at(-1)!],
      doc: { ...assembly.doc, id: `${id}-doc` } };
  });
}

/** Call only after accepting the displayed batch; exhaustion preserves all existing drafts. */
export function acceptCandidateBatch(project: StudioProject, batch: Candidate[]): StudioProject {
  if (!batch.length) return project;
  const inputKey = batch[0]!.inputKey;
  if (batch.some(candidate => candidate.inputKey !== inputKey)) throw new Error('不能将不同输入的候选混为一批。');
  const previous = project.generationHistory.find(entry => entry.inputKey === inputKey);
  const entry = { inputKey, signatures: [...new Set([...(previous?.signatures ?? []), ...batch.map(candidate => candidate.signature)])] };
  return { ...project, candidates: structuredClone(batch), generationHistory: [...project.generationHistory.filter(history => history.inputKey !== inputKey), entry] };
}

export function candidateCountMessage(batch: Candidate[]): string {
  return batch.length === 0 ? '当前规则下没有更多方案；已有候选和工作稿保留，可自行拼装。'
    : batch.length < 3 ? `当前可比较 ${batch.length} 套：剩余有效组合无法提供三套彼此至少两项适用决策不同的结构，可自行拼装。`
      : '三套方案保持相同页面、组件需求与风格，可比较结构差异。';
}
