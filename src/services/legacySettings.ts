import type { OmniChatApi, PublicSettings } from '../../shared/api';

const LEGACY_KEY = 'omnichat_settings';

/**
 * Older versions kept the API keys as plain text in localStorage. This moves the
 * settings to the encrypted store, then deletes the plain text. If the system has
 * no secure storage, the old copy stays, so that the user does not lose the key.
 */
export const loadSettings = async (api: OmniChatApi, storage: Storage): Promise<PublicSettings> => {
    const current = await api.getSettings();
    const raw = storage.getItem(LEGACY_KEY);
    if (raw === null) return current;

    let legacy: { userName?: unknown; geminiKey?: unknown } | null;
    try {
        legacy = JSON.parse(raw);
    } catch {
        storage.removeItem(LEGACY_KEY);
        return current;
    }

    const { settings, keyPersisted } = await api.saveSettings({
        userName: current.userName || (typeof legacy?.userName === 'string' ? legacy.userName : ''),
        ...(!current.hasGeminiKey && typeof legacy?.geminiKey === 'string' && legacy.geminiKey
            ? { geminiKey: legacy.geminiKey }
            : {}),
    });
    if (keyPersisted) storage.removeItem(LEGACY_KEY);
    return settings;
};

export const forgetLegacySettings = (storage: Storage) => storage.removeItem(LEGACY_KEY);
