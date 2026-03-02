import type { ConfigFieldSchema } from '../../types';
import { BaseSkill, type SkillContext, type SkillEvent, type ValidationResult, type CostEstimate } from '../base-skill';

export class ImapSkill extends BaseSkill {
  slug = 'imap';
  displayName = 'IMAP';

  configSchema: Record<string, ConfigFieldSchema> = {
    host: { type: 'string', label: 'Host', required: true }
  };

  validate(): ValidationResult {
    return { ok: true, errors: [] };
  }

  estimateCost(): CostEstimate {
    return { estimatedTokens: 5000, estimatedUsd: 0.0 };
  }

  async *execute(_context: SkillContext): AsyncGenerator<SkillEvent> {
    yield { type: 'done', summary: { chunksCreated: 0, fieldsUpdated: 0, relationshipsFound: 0 } };
  }
}

