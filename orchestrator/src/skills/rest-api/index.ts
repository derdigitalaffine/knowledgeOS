import type { ConfigFieldSchema } from '../../types';
import { BaseSkill, type SkillContext, type SkillEvent, type ValidationResult, type CostEstimate } from '../base-skill';

export class RestApiSkill extends BaseSkill {
  slug = 'rest-api';
  displayName = 'REST API';

  configSchema: Record<string, ConfigFieldSchema> = {
    base_url: { type: 'string', label: 'Base URL', required: true }
  };

  validate(): ValidationResult {
    return { ok: true, errors: [] };
  }

  estimateCost(): CostEstimate {
    return { estimatedTokens: 1000, estimatedUsd: 0.0 };
  }

  async *execute(_context: SkillContext): AsyncGenerator<SkillEvent> {
    yield { type: 'done', summary: { chunksCreated: 0, fieldsUpdated: 0, relationshipsFound: 0 } };
  }
}

