import { FileSkill } from './file';
import { ImapSkill } from './imap';
import { PlaywrightSkill } from './playwright';
import { RssSkill } from './rss';
import { RestApiSkill } from './rest-api';
import { LinkedInSkill } from './linkedin';
import { MessagingSkill } from './messaging';
import type { BaseSkill } from './base-skill';

export class SkillRegistry {
  private static instance: SkillRegistry | null = null;
  static getInstance(): SkillRegistry {
    if (!this.instance) this.instance = new SkillRegistry();
    return this.instance;
  }

  private skills = new Map<string, BaseSkill>();

  private constructor() {
    const all: BaseSkill[] = [
      new FileSkill(),
      new ImapSkill(),
      new PlaywrightSkill(),
      new RssSkill(),
      new RestApiSkill(),
      new LinkedInSkill(),
      new MessagingSkill(),
    ];
    for (const s of all) this.skills.set(s.slug, s);
  }

  getSkill(slug: string): BaseSkill | undefined {
    return this.skills.get(slug);
  }

  listSkills(): BaseSkill[] {
    return [...this.skills.values()];
  }
}

