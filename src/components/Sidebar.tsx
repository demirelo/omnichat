import React from 'react';
import { MessageSquare, Disc, Send, Sparkles, Settings, Mail, type LucideIcon } from 'lucide-react';
import { SERVICES, type ServiceId } from '../../shared/services';
import { badgeLabel } from '../../shared/unread';
import type { View } from '../App';

interface SidebarProps {
    activeView: View;
    onViewChange: (view: View) => void;
    onOpenSettings: () => void;
    unreadCounts: Partial<Record<ServiceId, number>>;
}

const APPEARANCE: Record<ServiceId, { icon: LucideIcon; color: string }> = {
    slack: { icon: MessageSquare, color: 'text-purple-400' },
    discord: { icon: Disc, color: 'text-indigo-400' },
    telegram: { icon: Send, color: 'text-blue-400' },
    gmail: { icon: Mail, color: 'text-red-400' },
};

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange, onOpenSettings, unreadCounts }) => {
    return (
        <div className="w-20 h-full flex flex-col items-center py-2 bg-gray-900/80 backdrop-blur-xl border-r border-white/10">
            <div className="mb-6 mt-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20 no-drag">
                    <Sparkles className="w-6 h-6 text-white" />
                </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 w-full px-3 overflow-y-auto no-scrollbar">
                {SERVICES.map((service) => {
                    const { icon: Icon, color } = APPEARANCE[service.id];
                    const unread = unreadCounts[service.id] ?? 0;
                    return (
                    <button
                        key={service.id}
                        onClick={() => onViewChange(service.id)}
                        title={service.label}
                        aria-label={unread ? `${service.label}, ${unread} unread` : service.label}
                        aria-current={activeView === service.id}
                        className={`
                            group relative w-full aspect-square rounded-2xl flex items-center justify-center transition-all duration-300 no-drag
                            ${activeView === service.id
                                ? 'bg-white/10 shadow-inner text-white'
                                : 'hover:bg-white/5 text-gray-400 hover:text-white'}
                        `}
                    >
                        {activeView === service.id && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-500 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                        )}

                        {/* Notification Badge */}
                        {unread > 0 && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border-2 border-gray-900 z-10">
                                <span className="text-[10px] font-bold text-white">
                                    {badgeLabel(unread)}
                                </span>
                            </div>
                        )}

                        <Icon className={`w-6 h-6 transition-transform duration-300 group-hover:scale-110 ${activeView === service.id ? color : ''}`} />
                    </button>
                    );
                })}
            </div>

            <div className="flex-grow" />

            <div className="flex flex-col gap-2 mb-4">
                <button
                    onClick={onOpenSettings}
                    className="p-3 rounded-xl transition-all duration-300 group relative hover:bg-white/5 text-gray-400 hover:text-white no-drag"
                    title="Settings"
                >
                    <Settings size={24} className="transition-transform duration-300 group-hover:rotate-90" />
                </button>

                <button
                    onClick={() => onViewChange('ai')}
                    className={`p-3 rounded-xl transition-all duration-300 group relative no-drag ${activeView === 'ai' ? 'bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30' : 'hover:bg-white/5'
                        }`}
                    title="AI Assistant"
                >
                    <Sparkles
                        size={28}
                        className={`transition-all duration-300 ${activeView === 'ai' ? 'text-pink-400' : 'text-gray-400 group-hover:text-pink-300'
                            }`}
                    />
                </button>
            </div>
        </div>
    );
};
