
import type { ServiceId } from '../../shared/services';

const MESSAGE_PREFIX = '__OMNICHAT_MSG__:';

/** Reads a console line from a service page. Returns null if the line isn't a captured message. */
export const parseScrapedMessage = (line: string): string | null => {
  if (!line.startsWith(MESSAGE_PREFIX)) return null;
  try {
    const data = JSON.parse(line.slice(MESSAGE_PREFIX.length));
    return typeof data?.content === 'string' ? data.content : null;
  } catch {
    return null;
  }
};

// Only text inside these elements is a message.
const MESSAGE_SELECTORS: Record<ServiceId, string> = {
  slack: '.c-message__body',
  discord: '[id^="message-content"]',
  telegram: '.message',
  gmail: '.zA', // A row in the list of emails.
};

export const getScraperScript = (service: ServiceId): string => {
  return `
    (() => {
      const selector = ${JSON.stringify(MESSAGE_SELECTORS[service])};
      let lastText = '';

      const processNode = (node) => {
        const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        if (!element || !element.closest || element.closest('nav, header, .sidebar')) return;

        // A page often adds a whole list at once, so look inside the new element too.
        const messages = element.closest(selector)
          ? [node]
          : node === element ? Array.from(element.querySelectorAll(selector)) : [];

        for (const message of messages) {
          const text = (message.innerText || message.textContent || '').trim();
          if (!text || text === lastText) continue;
          lastText = text;
          console.log(${JSON.stringify(MESSAGE_PREFIX)} + JSON.stringify({ content: text }));
        }
      };

      new MutationObserver((mutations) => {
        for (const mutation of mutations) mutation.addedNodes.forEach(processNode);
      }).observe(document.body, { childList: true, subtree: true });

      // Messages that were on the page before this script started.
      processNode(document.body);
    })();
  `;
};
