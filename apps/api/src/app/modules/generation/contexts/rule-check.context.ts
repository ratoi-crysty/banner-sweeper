import { RuleModel } from '@banner-sweeper/schemas';

export class RuleCheckContext {
  protected rule: RuleModel | undefined;

  setRule(rule: RuleModel) {
    this.rule = rule;
  }

  getRule(): RuleModel | undefined {
    return this.rule;
  }
}
