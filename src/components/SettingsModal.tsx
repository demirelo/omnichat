import React from 'react';
import { X, Save, Key, User } from 'lucide-react';
import type { PublicSettings, SaveResult, SettingsUpdate } from '../../shared/api';

interface SettingsModalProps {
    settings: PublicSettings;
    onClose: () => void;
    onSave: (update: SettingsUpdate) => Promise<SaveResult>;
    onClearMessages: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onClose, onSave, onClearMessages }) => {
    const [userName, setUserName] = React.useState(settings.userName);
    const [geminiKey, setGeminiKey] = React.useState('');
    const [notice, setNotice] = React.useState('');

    React.useEffect(() => {
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [onClose]);

    const save = async (update: SettingsUpdate) => {
        try {
            const { keyPersisted } = await onSave(update);
            if (keyPersisted) return true;
            setGeminiKey('');
            setNotice('This computer has no secure storage. OmniChat will forget the key when you quit.');
        } catch (error) {
            console.error('Failed to save settings', error);
            setNotice('The settings were not saved. Try again.');
        }
        return false;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // An empty key field means "keep the key that is stored".
        const key = geminiKey.trim();
        if (await save({ userName, ...(key ? { geminiKey: key } : {}) })) onClose();
    };

    const handleRemoveKey = async () => {
        if (await save({ geminiKey: null })) setNotice('The key was removed.');
    };

    const handleClearMessages = () => {
        onClearMessages();
        setNotice('The saved messages were deleted.');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div role="dialog" aria-modal="true" aria-label="Settings" className="w-full max-w-md bg-gray-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-gray-800/50">
                    <h2 className="text-lg font-semibold text-white">Settings</h2>
                    <button
                        onClick={onClose}
                        aria-label="Close settings"
                        className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-gray-400 mb-1.5 flex items-center gap-2" htmlFor="user-name">
                                <User size={16} />
                                Your Name
                            </label>
                            <input
                                id="user-name"
                                type="text"
                                value={userName}
                                onChange={(e) => setUserName(e.target.value)}
                                placeholder="e.g. Alice"
                                className="w-full bg-gray-950 border border-white/10 rounded-xl p-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                            />
                            <p className="mt-1.5 text-xs text-gray-500">This helps the AI know who you are.</p>
                        </div>

                        <div className="pt-4 border-t border-white/5">
                            <h3 className="text-sm font-medium text-gray-300 mb-3">API Key</h3>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-400 mb-1.5 flex items-center gap-2" htmlFor="gemini-key">
                                        <Key size={16} />
                                        Gemini API Key
                                    </label>
                                    <input
                                        id="gemini-key"
                                        type="password"
                                        value={geminiKey}
                                        onChange={(e) => setGeminiKey(e.target.value)}
                                        placeholder={settings.hasGeminiKey ? 'A key is stored. Type to replace it.' : 'AIza...'}
                                        className="w-full bg-gray-950 border border-white/10 rounded-xl p-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4 text-xs text-gray-400">
                        {settings.hasGeminiKey && (
                            <button type="button" onClick={handleRemoveKey} className="underline hover:text-white">
                                Remove stored key
                            </button>
                        )}
                        <button type="button" onClick={handleClearMessages} className="underline hover:text-white">
                            Delete saved messages
                        </button>
                    </div>
                    {notice && <p role="status" className="text-sm text-amber-300">{notice}</p>}

                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium transition-colors shadow-lg shadow-blue-500/20"
                        >
                            <Save size={18} />
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
