import React from 'react';
import type { ConsoleMessageEvent, PageTitleUpdatedEvent, WebviewTag } from 'electron';
import { partitionFor, type Service, type ServiceId } from '../../shared/services';
import { unreadFromTitle } from '../../shared/unread';
import { getScraperScript, parseScrapedMessage } from '../services/MessageScraper';
import { memoryService } from '../services/MemoryService';

const TELEGRAM_POLL_MS = 3000;

// Telegram Web does not put the count in its title, so add up its badges.
const TELEGRAM_UNREAD_SCRIPT = `
    Array.from(document.querySelectorAll('.badge, .unread')).reduce((total, badge) => {
        const value = parseInt(badge.innerText, 10);
        return isNaN(value) ? total : total + value;
    }, 0)
`;

interface ServiceViewProps {
    service: Service;
    isActive: boolean;
    onUnreadUpdate: (id: ServiceId, count: number) => void;
}

export const ServiceView: React.FC<ServiceViewProps> = ({ service, isActive, onUnreadUpdate }) => {
    const webviewRef = React.useRef<HTMLWebViewElement>(null);
    const { id, url } = service;

    React.useEffect(() => {
        const webview = webviewRef.current as WebviewTag | null;
        if (!webview) return;

        const handleTitle = (event: PageTitleUpdatedEvent) => {
            if (id !== 'telegram') onUnreadUpdate(id, unreadFromTitle(event.title));
        };

        const handleReady = () => {
            webview.executeJavaScript(getScraperScript(id)).catch((error: unknown) => {
                console.error(`Could not read messages from ${id}:`, error);
            });
        };

        const handleConsole = (event: ConsoleMessageEvent) => {
            const content = parseScrapedMessage(event.message);
            if (content) memoryService.addMessage(id, content);
        };

        webview.addEventListener('page-title-updated', handleTitle);
        webview.addEventListener('dom-ready', handleReady);
        webview.addEventListener('console-message', handleConsole);

        const poll = id === 'telegram'
            ? setInterval(async () => {
                try {
                    onUnreadUpdate(id, Number(await webview.executeJavaScript(TELEGRAM_UNREAD_SCRIPT)) || 0);
                } catch {
                    // The page is not ready. The next poll tries again.
                }
            }, TELEGRAM_POLL_MS)
            : undefined;

        return () => {
            webview.removeEventListener('page-title-updated', handleTitle);
            webview.removeEventListener('dom-ready', handleReady);
            webview.removeEventListener('console-message', handleConsole);
            clearInterval(poll);
        };
    }, [id, onUnreadUpdate]);

    return (
        <div className={`absolute inset-0 w-full h-full bg-white ${isActive ? 'z-10 visible' : 'z-0 invisible'}`}>
            <webview
                ref={webviewRef}
                src={url}
                style={{ width: '100%', height: '100%', border: 'none' }}
                // React writes this attribute only when the value is a string.
                allowpopups={'true' as unknown as boolean}
                partition={partitionFor(id)}
            />
        </div>
    );
};
