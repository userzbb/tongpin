/**
 * 内容审核抽象。
 * 默认实现是规则引擎（可解释、零依赖），线上应换成云厂商文本审核并以规则做兜底。
 */
export type Verdict = 'pass' | 'review' | 'block';

export type ModerationResult = {
  verdict: Verdict;
  labels: string[];
  score: number;
};

export interface ModerationProvider {
  readonly name: string;
  classify(text: string): Promise<ModerationResult>;
  /** 图片审核：默认实现只做类型/大小校验，真实机审需接厂商 */
  classifyImage(meta: { key: string; bytes: number }): Promise<ModerationResult>;
}

type Rule = {
  label: string;
  pattern: RegExp;
  verdict: Verdict;
  score: number;
};

const RULES: Rule[] = [
  { label: 'sexual', pattern: /裸聊|约炮|包夜|一夜情/i, verdict: 'block', score: 0.95 },
  { label: 'minor', pattern: /未成年|初中生|高中生.*约/i, verdict: 'block', score: 0.9 },
  { label: 'fraud', pattern: /刷单|代开发票|返利|投资群|稳赚不赔/i, verdict: 'block', score: 0.9 },
  { label: 'contact_solicit', pattern: /微信|vx|威信|加我qq|电话是/i, verdict: 'review', score: 0.6 },
  { label: 'link', pattern: /https?:\/\/|www\./i, verdict: 'review', score: 0.55 },
  { label: 'phone_number', pattern: /(?<!\d)1[3-9]\d{9}(?!\d)/, verdict: 'review', score: 0.6 },
];

class RuleModeration implements ModerationProvider {
  readonly name = 'rule-v1';

  async classifyImage(meta: { key: string; bytes: number }): Promise<ModerationResult> {
    if (meta.bytes > 8 * 1024 * 1024) return { verdict: 'block', labels: ['too_large'], score: 1 };
    // 没有图片模型时进入人工队列；本地开发默认放行，便于自测
    const strict = process.env.IMAGE_MODERATION === 'review';
    return strict
      ? { verdict: 'review', labels: ['no_image_model'], score: 0.5 }
      : { verdict: 'pass', labels: ['no_image_model'], score: 0.1 };
  }

  async classify(text: string): Promise<ModerationResult> {
    const labels: string[] = [];
    let verdict: Verdict = 'pass';
    let score = 0;
    const rank = { pass: 0, review: 1, block: 2 } as const;

    for (const rule of RULES) {
      if (!rule.pattern.test(text)) continue;
      labels.push(rule.label);
      score = Math.max(score, rule.score);
      if (rank[rule.verdict] > rank[verdict]) verdict = rule.verdict;
    }
    return { verdict, labels, score };
  }
}

export function moderationProvider(): ModerationProvider {
  const name = process.env.MODERATION_PROVIDER ?? 'rule';
  if (name === 'rule') return new RuleModeration();
  throw new Error(`MODERATION_PROVIDER=${name} 未实现：请在 server/src/moderation.ts 添加对应适配器`);
}
