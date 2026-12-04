import { Rule } from '@banner-sweeper/schemas';

export class RuleCheckContext {
  protected rule: Rule | undefined;

  setRule(rule: Rule) {
    this.rule = rule;
  }

  getRule(): Rule | undefined {
    return this.rule;
  }
}
