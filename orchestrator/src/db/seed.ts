import { getDb } from './client';
import type { EntityType, PromptRecord, TaskType, ModelRoutingRule, SkillDefinition } from '../types';

const defaultEntityTypes: Array<Omit<EntityType, '_id'>> = [
  {
    slug: 'person',
    display_name: 'Person',
    description: '',
    icon: '👤',
    color: '#6366f1',
    schema_version: 1,
    fields: {
      full_name: { type: 'string' },
      email: { type: 'string' },
      phone: { type: 'string' },
      company: { type: 'reference', reference_to: 'company' },
      location: { type: 'string' },
      social_profiles: { type: 'object' },
      notes: { type: 'string' }
    },
    required_fields: [],
    auto_discovered_fields: [],
    confidence_threshold_stable: 0.8,
    created_by: 'agent',
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    slug: 'company',
    display_name: 'Firma',
    description: '',
    icon: '🏢',
    color: '#10b981',
    schema_version: 1,
    fields: {
      legal_name: { type: 'string' },
      website: { type: 'string' },
      industry: { type: 'string' },
      founded: { type: 'date' },
      headquarters: { type: 'string' },
      revenue: { type: 'string' },
      employees: { type: 'number' },
      description: { type: 'string' }
    },
    required_fields: [],
    auto_discovered_fields: [],
    confidence_threshold_stable: 0.8,
    created_by: 'agent',
    created_at: new Date(),
    updated_at: new Date()
  }
];

const defaultRouting: Array<Omit<ModelRoutingRule, '_id'>> = [
  {
    task_type: 'extraction',
    strategy: 'hybrid',
    hybrid_quality_weight: 0.7,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 4096,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'embedding',
    strategy: 'cost',
    hybrid_quality_weight: 0,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 2048,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'compression',
    strategy: 'quality',
    hybrid_quality_weight: 0,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 4096,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'schema_discovery',
    strategy: 'hybrid',
    hybrid_quality_weight: 0.5,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 4096,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'summarization',
    strategy: 'cost',
    hybrid_quality_weight: 0,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 2048,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'prompt_optimization',
    strategy: 'quality',
    hybrid_quality_weight: 0,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 4096,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'relationship_detection',
    strategy: 'hybrid',
    hybrid_quality_weight: 0.6,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 4096,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  },
  {
    task_type: 'entity_classification',
    strategy: 'cost',
    hybrid_quality_weight: 0,
    primary_model: null,
    fallback_chain: [],
    rotation_enabled: false,
    rotation_pool: [],
    max_tokens: 1024,
    temperature: 0,
    use_full_context: true,
    updated_at: new Date()
  }
];

function basePerf() {
  return {
    total_runs: 0,
    avg_fields_extracted: 0,
    avg_confidence: 0,
    avg_tokens_used: 0,
    avg_latency_ms: 0,
    success_rate: 0,
    cost_per_run_usd: 0
  };
}

function prompt(
  task_type: TaskType,
  version: string,
  version_number: number,
  system_prompt: string,
  template: string,
  variables: string[]
): Omit<PromptRecord, '_id'> {
  return {
    task_type,
    version,
    version_number,
    status: 'active',
    system_prompt,
    template,
    variables,
    performance: basePerf(),
    created_by: 'agent',
    created_at: new Date()
  };
}

const defaultPrompts: Array<Omit<PromptRecord, '_id'>> = [
  prompt(
    'extraction',
    '1.0',
    1,
    [
      'Du bist ein Wissens-Extraktions-Agent. Antworte NUR mit validem JSON ohne Markdown-Backticks.',
      'Extrahiere alle verfügbaren Informationen strukturiert. Sei präzise bei Konfidenzwerten: 1.0 = explizit genannt, 0.7 = klar impliziert, 0.4 = vermutet.'
    ].join('\n'),
    [
      'Analysiere den folgenden Inhalt und extrahiere alle Informationen über "{{ENTITY_NAME}}" (Typ: {{ENTITY_TYPE}}).',
      '',
      'Bekanntes Schema: {{CURRENT_SCHEMA}}',
      'Bekannte Felder: {{KNOWN_FIELDS}}',
      'Quelle: {{SOURCE_TYPE}}',
      'Sprach-Hint: {{LANGUAGE}}',
      '',
      'Inhalt:',
      '{{CONTENT}}',
      '',
      'Antworte exakt in diesem Format:',
      '{',
      '  "extracted_fields": {',
      '    "feldname": { "value": "...", "confidence": 0.0-1.0, "evidence": "kurzes Zitat" }',
      '  },',
      '  "new_field_suggestions": [',
      '    { "name": "...", "value": "...", "type": "string|number|date|boolean|array", "confidence": 0.0-1.0 }',
      '  ],',
      '  "relationships": [',
      '    { "entity_name": "...", "entity_type_hint": "...", "relationship_type": "...", "confidence": 0.0-1.0, "evidence": "..." }',
      '  ],',
      '  "keywords": ["..."],',
      '  "overall_confidence": 0.0-1.0,',
      '  "language": "de|en|..."',
      '}'
    ].join('\n'),
    ['ENTITY_NAME', 'ENTITY_TYPE', 'CURRENT_SCHEMA', 'KNOWN_FIELDS', 'SOURCE_TYPE', 'LANGUAGE', 'CONTENT']
  ),
  prompt(
    'schema_discovery',
    '1.0',
    1,
    'Du bist ein Schema-Lern-Agent. Analysiere Extraktionsmuster und schlage Schema-Optimierungen vor. Antworte NUR mit validem JSON.',
    [
      'Du hast {{N}} Extraktionen für Entitäten vom Typ "{{ENTITY_TYPE}}" durchgeführt.',
      'Häufigkeitsanalyse gefundener Felder:',
      '{{FIELD_FREQUENCY_DATA}}',
      '',
      'Aktuelles Schema (Version {{SCHEMA_VERSION}}):',
      '{{CURRENT_SCHEMA}}',
      '',
      'Schlage Verbesserungen vor:',
      '{',
      '  "add_fields": [',
      '    { "name": "...", "type": "...", "confidence": 0.0-1.0, "reason": "...", "seen_in_percent": 0-100 }',
      '  ],',
      '  "remove_fields": [',
      '    { "name": "...", "reason": "...", "last_seen_percent": 0-100 }',
      '  ],',
      '  "change_types": [',
      '    { "name": "...", "old_type": "...", "new_type": "...", "reason": "..." }',
      '  ],',
      '  "schema_version_bump": "minor|major",',
      '  "summary": "..."',
      '}'
    ].join('\n'),
    ['N', 'ENTITY_TYPE', 'FIELD_FREQUENCY_DATA', 'SCHEMA_VERSION', 'CURRENT_SCHEMA']
  ),
  prompt(
    'compression',
    '1.0',
    1,
    'Du bist ein Wissens-Komprimierungs-Agent. Ziel: maximale Informationsdichte, minimaler Token-Verbrauch. Entferne Duplikate vollständig. Behalte alle einzigartigen Fakten. Antworte NUR mit validem JSON.',
    [
      'Komprimiere die folgenden {{N}} Wissens-Chunks über "{{ENTITY_NAME}}" auf maximal {{COMPRESSION_TARGET}} Tokens.',
      '',
      'Chunks:',
      '{{CHUNKS}}',
      '',
      '{',
      '  "compressed_content": "...",',
      '  "removed_duplicates": N,',
      '  "information_loss_estimate": 0.0-1.0,',
      '  "keywords": ["..."],',
      '  "digest_summary": "Präzise 3-Satz-Zusammenfassung für LLM-Kontext",',
      '  "key_facts": ["Fakt 1", "Fakt 2", "..."]',
      '}'
    ].join('\n'),
    ['N', 'ENTITY_NAME', 'COMPRESSION_TARGET', 'CHUNKS']
  ),
  prompt(
    'prompt_optimization',
    '1.0',
    1,
    'Du bist ein Meta-Prompt-Optimierer. Analysiere Prompt-Performance und erstelle verbesserte Versionen. Antworte NUR mit validem JSON.',
    [
      'Optimiere diesen Prompt (Task: {{TASK_TYPE}}, Version: {{VERSION}}).',
      '',
      'AKTUELLER PROMPT SYSTEM:',
      '{{CURRENT_SYSTEM_PROMPT}}',
      '',
      'AKTUELLER PROMPT USER:',
      '{{CURRENT_PROMPT}}',
      '',
      'PERFORMANCE (letzte {{N}} Runs):',
      '- Ø Felder extrahiert: {{AVG_FIELDS}} (Ziel: maximieren)',
      '- Ø Konfidenz: {{AVG_CONFIDENCE}} (Ziel: >0.85)',
      '- Ø Tokens verwendet: {{AVG_TOKENS}}',
      '- Erfolgsrate: {{SUCCESS_RATE}}%',
      '- Häufigste Fehler: {{ERROR_PATTERNS}}',
      '',
      'Schlechte Beispiele (Input → schlechter Output):',
      '{{BAD_EXAMPLES}}',
      '',
      'Gute Beispiele (Input → guter Output):',
      '{{GOOD_EXAMPLES}}',
      '',
      '{',
      '  "improved_system_prompt": "...",',
      '  "improved_user_prompt": "...",',
      '  "changes_made": ["Änderung 1", "Änderung 2"],',
      '  "expected_improvements": { "fields": "+X%", "confidence": "+Y%", "reasoning": "..." },',
      '  "confidence_in_improvement": 0.0-1.0',
      '}'
    ].join('\n'),
    [
      'TASK_TYPE',
      'VERSION',
      'CURRENT_SYSTEM_PROMPT',
      'CURRENT_PROMPT',
      'N',
      'AVG_FIELDS',
      'AVG_CONFIDENCE',
      'AVG_TOKENS',
      'SUCCESS_RATE',
      'ERROR_PATTERNS',
      'BAD_EXAMPLES',
      'GOOD_EXAMPLES'
    ]
  ),
  prompt(
    'relationship_detection',
    '1.0',
    1,
    'Du bist ein Beziehungs-Erkennungs-Agent. Erkenne alle Verbindungen zwischen Personen, Firmen und anderen Entitäten. Antworte NUR mit validem JSON.',
    [
      'Analysiere den folgenden Inhalt auf Beziehungen zwischen Entitäten.',
      '',
      'Bekannte Entitäten im System: {{KNOWN_ENTITIES_LIST}}',
      'Fokus-Entität: {{ENTITY_NAME}}',
      '',
      'Inhalt:',
      '{{CONTENT}}',
      '',
      '{',
      '  "relationships": [',
      '    {',
      '      "from_entity": "...",',
      '      "to_entity": "...",',
      '      "relationship_type": "friend_of|works_at|owns|knows|family_of|colleague_of|investor_in|competitor_of|partner_of",',
      '      "confidence": 0.0-1.0,',
      '      "bidirectional": true|false,',
      '      "evidence": "...",',
      '      "strength": "strong|medium|weak"',
      '    }',
      '  ],',
      '  "new_entity_candidates": [',
      '    { "name": "...", "type_hint": "person|company|...", "evidence": "..." }',
      '  ]',
      '}'
    ].join('\n'),
    ['KNOWN_ENTITIES_LIST', 'ENTITY_NAME', 'CONTENT']
  ),
  prompt(
    'summarization',
    '1.0',
    1,
    'Du bist ein Summarization-Agent. Antworte NUR mit validem JSON.',
    [
      'Fasse den folgenden Inhalt knapp zusammen.',
      '',
      'Inhalt:',
      '{{CONTENT}}',
      '',
      '{ "summary": "...", "keywords": ["..."] }'
    ].join('\n'),
    ['CONTENT']
  )
];

export async function seedInitialData(): Promise<void> {
  const db = getDb();

  const entityTypes = db.collection<EntityType>('entity_types');
  if ((await entityTypes.estimatedDocumentCount()) === 0) {
    await entityTypes.insertMany(defaultEntityTypes as any);
  }

  const routing = db.collection<ModelRoutingRule>('model_routing');
  if ((await routing.estimatedDocumentCount()) === 0) {
    await routing.insertMany(defaultRouting as any);
  }

  const prompts = db.collection<PromptRecord>('prompts');
  if ((await prompts.estimatedDocumentCount()) === 0) {
    await prompts.insertMany(defaultPrompts as any);
  }

  const skills = db.collection<SkillDefinition>('skills');
  if ((await skills.estimatedDocumentCount()) === 0) {
    await skills.insertMany(
      [
        { slug: 'file', display_name: 'File Ingest' },
        { slug: 'imap', display_name: 'IMAP' },
        { slug: 'playwright', display_name: 'Playwright' },
        { slug: 'rss', display_name: 'RSS' },
        { slug: 'rest-api', display_name: 'REST API' },
        { slug: 'linkedin', display_name: 'LinkedIn' },
        { slug: 'messaging', display_name: 'Messaging' }
      ].map((s) => ({
        _id: undefined as any,
        slug: s.slug,
        display_name: s.display_name,
        version: '1.0.0',
        description: `${s.display_name} Skill`,
        icon: '🧩',
        is_enabled: true,
        config_schema: {},
        default_config: {},
        capabilities: [],
        tuning: { aggressiveness: 'semi-auto', min_runs_before_optimization: 50, confidence_threshold: 0.8 },
        performance: { total_jobs: 0, success_rate: 0, avg_chunks_per_job: 0, avg_fields_per_chunk: 0 },
        last_updated: new Date()
      })) as any
    );
  }
}

