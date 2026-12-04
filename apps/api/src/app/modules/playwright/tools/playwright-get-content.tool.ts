import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { getFrameSelector } from '../utils/schema.utils';
import { Locator } from 'playwright-core';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

export enum PlaywrightGetContentSelectorType {
  Locator = 'locator',
  Selector = 'selector',
}

export enum PlaywrightGetContentReturnType {
  Text = 'text',
  Html = 'html',
}

// Tool output goes straight into a small LLM context window, so it is kept short.
const MAX_ELEMENTS = 8;
const MAX_CHARS_PER_ELEMENT = 1500;
const POLL_INTERVAL_MS = 250;

interface SerializeOptions {
  returnType: PlaywrightGetContentReturnType;
  maxElements: number;
  maxChars: number;
}

interface SerializedElements {
  total: number;
  items: string[];
}

// Runs in the browser, so it must be self-contained.
function serializeElements(
  elements: Element[],
  { returnType, maxElements, maxChars }: SerializeOptions,
): SerializedElements {
  const noise = 'script, style, noscript, template, svg, link, meta';
  const candidates: Element[] = elements.filter((element: Element) => !element.matches(noise)).slice(0, 200);
  // Matches nested in another match repeat the same markup; keep only the outermost.
  const outermost: Element[] = candidates.filter(
    (element: Element) => !candidates.some((other: Element) => other !== element && other.contains(element)),
  );

  const items: string[] = outermost.slice(0, maxElements).map((element: Element): string => {
    let content: string;

    if (returnType === 'html') {
      const clone = element.cloneNode(true) as Element;

      clone.querySelectorAll(noise).forEach((child: Element) => child.remove());

      // Shorten long prose (banner legal text) so the cap below cuts text, not the buttons after it.
      const walker: TreeWalker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);

      for (let node: Node | null = walker.nextNode(); node; node = walker.nextNode()) {
        const text: string = (node.textContent ?? '').replace(/\s+/g, ' ');

        node.textContent = text.length > 120 ? `${text.slice(0, 120)}…` : text;
      }

      content = clone.outerHTML;
    } else {
      content = (element as HTMLElement).innerText;
    }

    content = content.replace(/\s+/g, ' ').trim();

    return content.length > maxChars
      ? `${content.slice(0, maxChars)} …[${content.length - maxChars} more chars]`
      : content;
  });

  return { total: outermost.length, items };
}

export const createPlaywrightGetContentTool = (context: PlaywrightContext) =>
  defineTool({
    name: 'playwright_get_content',
    description: `Get the outer HTML or text of the elements matching a selector. <script>/<style>/<svg> are stripped, nested matches are merged into their outermost match, and at most ${MAX_ELEMENTS} elements are returned.`,
    schema: z.object({
      selectorType: z
        .enum(PlaywrightGetContentSelectorType)
        .describe(
          'Type of selector: "selector" for a CSS selector, "locator" for a Playwright selector (e.g. "button:has-text(\'Reject\')")',
        ),
      selector: z.string().describe('CSS or Locator selector. This is based on the selectorType param'),
      timeout: z.number().default(3000).describe('Max time in ms to wait for the selector to match'),
      returnType: z
        .enum(PlaywrightGetContentReturnType)
        .default(PlaywrightGetContentReturnType.Html)
        .describe('Return type: either outer HTML or text'),
      frameSelector: getFrameSelector(),
    }),
    handler: async ({ selectorType, selector, timeout, returnType, frameSelector }): Promise<AgentToolResult> => {
      const target = await context.getTarget(frameSelector);
      // Playwright locators accept plain CSS too; `css=` stops CSS from being parsed as another selector engine.
      const locator: Locator = target.locator(
        selectorType === PlaywrightGetContentSelectorType.Selector ? `css=${selector}` : selector,
      );

      const options: SerializeOptions = { returnType, maxElements: MAX_ELEMENTS, maxChars: MAX_CHARS_PER_ELEMENT };
      const endTime: number = Date.now() + timeout;
      let result: SerializedElements = await locator.evaluateAll(serializeElements, options);

      // Banners are often injected by JS after load, and a <script> match must not end the wait early.
      while (!result.items.length && Date.now() < endTime) {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        result = await locator.evaluateAll(serializeElements, options);
      }

      const { total, items }: SerializedElements = result;

      if (!items.length) {
        return {
          type: AgentToolResultType.Text,
          content: `No element matches ${selectorType} "${selector}" (ignoring <script>/<style>/<svg>).`,
        };
      }

      const more: string =
        total > items.length ? `\n(${total - items.length} more matches not shown; use a narrower selector)` : '';

      return {
        type: AgentToolResultType.Text,
        content: items.map((item: string, index: number) => `[${index + 1}/${total}] ${item}`).join('\n') + more,
      };
    },
  });
