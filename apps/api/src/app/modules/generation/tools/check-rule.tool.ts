import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../../playwright/playwright-context';
import { z } from 'zod';
import type { AutoConsentCMPRule, BackgroundMessage, Config, ContentScriptMessage } from '@duckduckgo/autoconsent';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { Frame, Page } from 'playwright-core';
import { RuleCheckContext } from '../contexts/rule-check.context';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

const POLL_INTERVAL_MS = 250;
const SETTLE_AFTER_DONE_MS = 1000;

const AUTOCONSENT_CONFIG: Partial<Config> = {
  enabled: true,
  autoAction: 'optOut',
  disabledCmps: [],
  enablePrehide: false,
  enableCosmeticRules: true,
  enableGeneratedRules: false,
  enableHeuristicDetection: false,
  detectRetries: 20,
};

let playwrightScript: Promise<string> | undefined;

// Resolved from the working directory: webpack rewrites `__filename`, so the bundle can't resolve from its own path.
function getScript(): Promise<string> {
  if (!playwrightScript) {
    const nodeRequire: NodeJS.Require = createRequire(join(process.cwd(), 'index.js'));
    const entry: string = nodeRequire.resolve('@duckduckgo/autoconsent');

    playwrightScript = readFile(join(dirname(entry), 'autoconsent.playwright.js'), 'utf-8');
  }

  return playwrightScript;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const checkRuleSchema = z.object({
  url: z.string().describe('The page URL to test the rule on'),
  containerSelector: z.string().describe('CSS selector of the cookie banner container'),
  optOutClicks: z
    .array(z.string())
    .default([])
    .describe('CSS selectors clicked in order to reject cookies, e.g. ["#settings", "#reject-all"]'),
  optInClick: z.string().optional().describe('CSS selector of the accept button'),
  frameUrlPattern: z
    .string()
    .optional()
    .describe(
      'Regex matching the iframe URL, if the banner lives inside an iframe. The selectors then apply inside that iframe',
    ),
  cosmetic: z.boolean().default(false).describe('Only hide the banner. Use only if no reject/save path exists'),
});

type CheckRuleParams = z.infer<typeof checkRuleSchema>;

/**
 * `pageUrl` is the URL the page landed on (after redirects), so the urlPattern matches the real site.
 */
export function buildRule(
  { containerSelector, optOutClicks, optInClick, frameUrlPattern, cosmetic }: CheckRuleParams,
  pageUrl: string,
): AutoConsentCMPRule {
  // "www.", "www2." and typos like "wwww." are dropped; the pattern then accepts any subdomain.
  const hostname: string = new URL(pageUrl).hostname.replace(/^w{2,}\d*\./, '');
  // Sites reuse banner containers for other popups (e.g. a login prompt after consent), so detection also
  // requires the first opt-out button; otherwise the rule re-fires on every page load after consent.
  const firstClick: string | undefined = cosmetic ? undefined : optOutClicks[0];
  const detectCmp = firstClick
    ? [{ exists: containerSelector }, { exists: firstClick }]
    : [{ exists: containerSelector }];
  const detectPopup = firstClick
    ? [{ visible: containerSelector }, { visible: firstClick }]
    : [{ visible: containerSelector }];

  return {
    name: `generated-${hostname}`,
    cosmetic,
    runContext: frameUrlPattern
      ? { main: false, frame: true, urlPattern: frameUrlPattern }
      : { main: true, frame: false, urlPattern: `^https?://([\\w-]+\\.)*${escapeRegExp(hostname)}(:\\d+)?/` },
    prehideSelectors: [containerSelector],
    detectCmp,
    detectPopup,
    optIn: optInClick ? [{ waitForThenClick: optInClick }] : [],
    optOut: cosmetic
      ? [{ hide: containerSelector }]
      : optOutClicks.map((selector: string) => ({ waitForThenClick: selector })),
  };
}

interface CheckRuleRun {
  rule: AutoConsentCMPRule;
  finalUrl: string;
  received: ContentScriptMessage[];
  popupFrame?: Frame;
}

async function runAutoconsent(page: Page, params: CheckRuleParams, timeout: number): Promise<CheckRuleRun> {
  const script: string = await getScript();
  const received: ContentScriptMessage[] = [];
  let popupFrame: Frame | undefined;
  // The rule needs the post-redirect URL, which is only known once navigation commits.
  let resolveRule!: (rule: AutoConsentCMPRule) => void;
  const rulePromise: Promise<AutoConsentCMPRule> = new Promise((resolve) => (resolveRule = resolve));

  const send = (frame: Frame, message: BackgroundMessage): Promise<unknown> =>
    frame.evaluate(`autoconsentReceiveMessage(${JSON.stringify(message)})`);

  await page.exposeBinding('autoconsentSendMessage', async ({ frame }: { frame: Frame }, msg: ContentScriptMessage) => {
    received.push(msg);

    switch (msg.type) {
      case 'init':
        await send(frame, {
          type: 'initResp',
          config: AUTOCONSENT_CONFIG as Config,
          rules: { autoconsent: [await rulePromise] },
        });
        break;
      case 'eval': {
        const result: unknown = await frame.evaluate(msg.code).catch(() => false);

        await send(frame, { type: 'evalResp', id: msg.id, result });
        break;
      }
      case 'popupFound':
        popupFrame = frame;
        break;
    }
  });

  const inject = (frame: Frame): Promise<unknown> => frame.evaluate(script).catch(() => undefined);

  page.on('framenavigated', inject);

  await page.goto(params.url, { waitUntil: 'commit' });

  const finalUrl: string = page.url();
  const rule: AutoConsentCMPRule = buildRule(params, finalUrl);

  resolveRule(rule);
  await Promise.all(page.frames().map(inject));

  const endTime: number = Date.now() + timeout;
  const isFinished = (): boolean =>
    received.some(
      (msg: ContentScriptMessage) =>
        msg.type === 'autoconsentDone' ||
        (msg.type === 'optOutResult' && !msg.result) ||
        msg.type === 'autoconsentError' ||
        // A main-page rule that the main frame gave up on will never match; iframe rules wait for the timeout.
        (!rule.runContext?.frame &&
          msg.type === 'report' &&
          msg.mainFrame &&
          msg.state.lifecycle === 'nothingDetected'),
    );

  while (!isFinished() && Date.now() < endTime) {
    await page.waitForTimeout(POLL_INTERVAL_MS);
  }

  return { rule, finalUrl, received, popupFrame };
}

async function describeResult(
  { rule, received, popupFrame }: CheckRuleRun,
  { containerSelector, optOutClicks }: CheckRuleParams,
): Promise<{ passed: boolean; feedback: string }> {
  const types: string =
    received
      .filter((msg: ContentScriptMessage) => msg.type !== 'report' && msg.type !== 'eval')
      .map((msg: ContentScriptMessage) => msg.type)
      .join(', ') || 'none';
  const fail = (reason: string) => ({ passed: false, feedback: `FAILED: ${reason}\nMessages received: ${types}` });
  const has = (predicate: (msg: ContentScriptMessage) => boolean): boolean => received.some(predicate);

  const error = received.find((msg: ContentScriptMessage) => msg.type === 'autoconsentError');

  if (error?.type === 'autoconsentError') {
    return fail(`autoconsent error: ${JSON.stringify(error.details)}`);
  }

  if (!has((msg) => msg.type === 'cmpDetected' && msg.cmp === rule.name)) {
    return fail(
      `detectCmp failed: "${containerSelector}"${rule.cosmetic ? '' : ` or "${optOutClicks[0]}"`} was not found${rule.runContext?.frame ? ' in an iframe matching frameUrlPattern' : ' on the main page'}.`,
    );
  }

  if (!has((msg) => msg.type === 'popupFound' && msg.cmp === rule.name)) {
    return fail(
      `detectPopup failed: "${containerSelector}"${rule.cosmetic ? '' : ` or "${optOutClicks[0]}"`} exists but is not visible.`,
    );
  }

  if (has((msg) => msg.type === 'optOutResult' && !msg.result)) {
    return fail('optOut failed: one of the optOutClicks selectors was not found or could not be clicked.');
  }

  if (!has((msg) => msg.type === 'autoconsentDone')) {
    return fail('timed out before autoconsent finished the opt-out.');
  }

  if (popupFrame && !rule.cosmetic) {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_AFTER_DONE_MS));

    // The clicked buttons, not the container: sites reuse the container for unrelated popups after consent.
    for (const selector of optOutClicks) {
      const stillVisible: boolean = await popupFrame
        .locator(selector)
        .first()
        .isVisible()
        .catch(() => false);

      if (stillVisible) {
        return fail(`the clicks ran, but "${selector}" is still visible, so the banner did not close.`);
      }
    }
  }

  return {
    passed: true,
    feedback: `PASSED: the rule detected the banner and rejected cookies.\nMessages received: ${types}`,
  };
}

/**
 * Runs the real autoconsent engine with a rule built from the given selectors, on a fresh page.
 * `onPass` receives every rule that passes, so the caller can return a tested rule instead of an LLM-written one.
 */
export const createCheckRuleTool = (
  playwrightContext: PlaywrightContext,
  checkContext: RuleCheckContext,
  timeout = 30000,
) =>
  defineTool({
    name: 'check_rule',
    description:
      'Test an autoconsent rule: resets the browser, loads the URL fresh and runs the real autoconsent engine with a rule built from these selectors. Returns PASSED or FAILED with the reason. The browser is reset afterwards: call playwright_go_to_page to explore again.',
    schema: checkRuleSchema,
    handler: async (params: CheckRuleParams): Promise<AgentToolResult> => {
      if (!params.cosmetic && !params.optOutClicks.length) {
        return {
          type: AgentToolResultType.Text,
          content: 'FAILED: optOutClicks is empty. Provide the reject/save button selectors, or set cosmetic=true.',
        };
      }

      await playwrightContext.reset();

      let run: CheckRuleRun;
      let result: { passed: boolean; feedback: string };

      try {
        run = await runAutoconsent(playwrightContext.getPage(), params, timeout);
        result = await describeResult(run, params);
      } finally {
        // The test page has autoconsent injected and would re-run the rule on every navigation.
        await playwrightContext.reset();
      }

      const { passed, feedback } = result;

      if (passed) {
        checkContext.setRule(run.rule);
      }

      const redirect: string = run.finalUrl !== params.url ? `\nThe URL redirected to ${run.finalUrl}` : '';

      return {
        type: AgentToolResultType.Text,
        content: `${feedback}${redirect}\nRule: ${JSON.stringify(run.rule)}`,
      };
    },
  });
