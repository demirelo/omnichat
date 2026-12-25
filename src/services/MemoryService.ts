import type { CapturedMessage } from '../../shared/api';

const STORAGE_KEY = 'omnichat_memory';
const MAX_MESSAGES = 100;
const MAX_LENGTH = 4000;
const SAVE_DELAY_MS = 500;

const isMessage = (value: unknown): value is CapturedMessage => {
    const message = value as Partial<CapturedMessage> | null;
    return typeof message?.platform === 'string' && typeof message.content === 'string';
};

/** Keeps the most recent messages seen in the services, for "Catch Up". */
export class MemoryService {
    private messages: CapturedMessage[] = [];
    private saveTimer: ReturnType<typeof setTimeout> | undefined;

    constructor(private readonly storage: Storage) {
        try {
            const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}');
            if (Array.isArray(saved?.messages)) {
                this.messages = saved.messages.filter(isMessage).slice(-MAX_MESSAGES);
            }
        } catch (error) {
            console.error('Failed to load memory', error);
        }
    }

    public addMessage(platform: string, content: string) {
        const text = content.trim().slice(0, MAX_LENGTH);
        // A page shows its old messages again each time it loads, so skip the ones already stored.
        if (!text || this.messages.some((m) => m.platform === platform && m.content === text)) return;

        this.messages = [...this.messages, { platform, content: text }].slice(-MAX_MESSAGES);
        this.saveTimer ??= setTimeout(() => this.flush(), SAVE_DELAY_MS);
    }

    public getMessages(): CapturedMessage[] {
        return this.messages;
    }

    public clear() {
        clearTimeout(this.saveTimer);
        this.saveTimer = undefined;
        this.messages = [];
        this.storage.removeItem(STORAGE_KEY);
    }

    /** Writes now. A chat can add many messages at once, so normal writes wait and go together. */
    public flush() {
        clearTimeout(this.saveTimer);
        this.saveTimer = undefined;
        try {
            this.storage.setItem(STORAGE_KEY, JSON.stringify({ messages: this.messages }));
        } catch (error) {
            console.error('Failed to save memory', error);
        }
    }
}

export const memoryService = new MemoryService(window.localStorage);
window.addEventListener('pagehide', () => memoryService.flush());
