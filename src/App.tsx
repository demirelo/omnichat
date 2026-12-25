import React from 'react';
import { Sidebar } from './components/Sidebar';
import { Layout } from './components/Layout';
import { ServiceView } from './components/ServiceView';
import { AIAssistant } from './components/AIAssistant';
import { SettingsModal } from './components/SettingsModal';
import { SERVICES, type ServiceId } from '../shared/services';
import type { PublicSettings, SettingsUpdate } from '../shared/api';
import { forgetLegacySettings } from './services/legacySettings';
import { memoryService } from './services/MemoryService';

export type View = ServiceId | 'ai';

function App({ initialSettings }: { initialSettings: PublicSettings }) {
  const [activeView, setActiveView] = React.useState<View>('slack');
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [settings, setSettings] = React.useState(initialSettings);
  const [unreadCounts, setUnreadCounts] = React.useState<Partial<Record<ServiceId, number>>>({});

  const handleSaveSettings = async (update: SettingsUpdate) => {
    const result = await window.omnichat.saveSettings(update);
    if (update.geminiKey !== undefined) forgetLegacySettings(window.localStorage);
    setSettings(result.settings);
    return result;
  };

  const handleUnreadUpdate = React.useCallback((id: ServiceId, count: number) => {
    setUnreadCounts(prev => (prev[id] === count ? prev : { ...prev, [id]: count }));
  }, []);

  return (
    <Layout
      sidebar={
        <Sidebar
          activeView={activeView}
          onViewChange={setActiveView}
          onOpenSettings={() => setIsSettingsOpen(true)}
          unreadCounts={unreadCounts}
        />
      }
    >
      {/* All views stay mounted. If a view is removed, its page loads again and its chat is lost. */}
      {SERVICES.map((service) => (
        <ServiceView
          key={service.id}
          service={service}
          isActive={activeView === service.id}
          onUnreadUpdate={handleUnreadUpdate}
        />
      ))}
      <div className={`absolute inset-0 pt-8 ${activeView === 'ai' ? 'z-10 visible' : 'z-0 invisible'}`}>
        <AIAssistant userName={settings.userName} hasApiKey={settings.hasGeminiKey} />
      </div>

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onClose={() => setIsSettingsOpen(false)}
          onSave={handleSaveSettings}
          onClearMessages={() => memoryService.clear()}
        />
      )}
    </Layout>
  );
}

export default App;
