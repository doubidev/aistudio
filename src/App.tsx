import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Download,
  GitBranch,
  Globe,
  Layers,
  Menu,
  Moon,
  RotateCcw,
  Server,
  Shield,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import { ConfigPreviewPanel } from './components/ConfigPreviewPanel';
import { GeneralPanel } from './components/GeneralPanel';
import { GroupsPanel } from './components/GroupsPanel';
import { ModulesPanel } from './components/ModulesPanel';
import { ProxiesPanel } from './components/ProxiesPanel';
import { RemoteRulesetsPanel } from './components/RemoteRulesetsPanel';
import { RulesPanel } from './components/RulesPanel';
import { SimulatorPanel } from './components/SimulatorPanel';
import { createPresetProfile, OVERSEAS_PRESETS } from './data/presets';
import { getDefaultRemoteRuleSetsForPreset } from './data/remoteRulesets';
import { OverseasPresetId, SurgeProfile, SurgeSectionId } from './types/surge';
import { generateSurgeConf } from './utils/surgeGenerator';

const STORAGE_KEY = 'surge6_overseas_profile_v1';
const THEME_KEY = 'surge6_overseas_theme_v1';

const NAV_ITEMS: {
  id: SurgeSectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'general', label: '基础与 DNS', icon: Sliders },
  { id: 'proxies', label: '节点与订阅', icon: Server },
  { id: 'groups', label: '策略组管理', icon: Layers },
  { id: 'rulesets', label: '远程规则集', icon: Globe },
  { id: 'rules', label: '本地分流规则', icon: GitBranch },
  { id: 'modules', label: '模块与 MITM', icon: Shield },
  { id: 'simulator', label: '分流测试', icon: Compass },
];

function loadInitialProfile(): SurgeProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SurgeProfile;
      if (parsed && parsed.general && Array.isArray(parsed.rules)) {
        return {
          ...parsed,
          ruleSetMirror: parsed.ruleSetMirror || 'origin',
          remoteRuleSets: Array.isArray(parsed.remoteRuleSets)
            ? parsed.remoteRuleSets
            : getDefaultRemoteRuleSetsForPreset(parsed.presetId || 'overseas-return'),
        };
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return createPresetProfile('overseas-return');
}

export default function App() {
  const [profile, setProfile] = useState<SurgeProfile>(loadInitialProfile);
  const [activeSection, setActiveSection] = useState<SurgeSectionId>('general');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  const confText = useMemo(() => generateSurgeConf(profile), [profile]);

  const handleSelectPreset = (presetId: OverseasPresetId) => {
    const next = createPresetProfile(presetId);
    setProfile(next);
    setMobileMenuOpen(false);
  };

  const handleResetCurrent = () => {
    const fresh = createPresetProfile(profile.presetId);
    setProfile(fresh);
  };

  const handleDownloadConf = () => {
    const blob = new Blob([confText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Surge6-${profile.presetId}.conf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeSection)!;
  const activePresetMeta = OVERSEAS_PRESETS.find((p) => p.id === profile.presetId);

  const enabledProxiesCount = profile.proxies.filter((p) => p.enabled).length;
  const enabledGroupsCount = profile.proxyGroups.filter((g) => g.enabled).length;
  const enabledRuleSetsCount = (profile.remoteRuleSets || []).filter((rs) => rs.enabled).length;
  const enabledRulesCount = profile.rules.filter((r) => r.enabled).length;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Zone */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          Surge 6 海外配置工作台
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
          aria-label="关闭导航"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Overseas Scenario Selector */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
          海外场景预设
        </div>
        <div className="space-y-1">
          {OVERSEAS_PRESETS.map((preset) => {
            const isSelected = profile.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                  isSelected
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="truncate">{preset.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Navigation */}
      <nav className="p-4 flex-1 space-y-1 overflow-y-auto" aria-label="配置模块导航">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1 pb-1">
          配置模块
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Summary & Reset */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums leading-relaxed">
          <span>节点 {enabledProxiesCount}</span>
          <span aria-hidden="true"> · </span>
          <span>策略组 {enabledGroupsCount}</span>
          <span aria-hidden="true"> · </span>
          <span>规则集 {enabledRuleSetsCount}</span>
          <span aria-hidden="true"> · </span>
          <span>规则 {enabledRulesCount}</span>
        </div>
        <button
          type="button"
          onClick={handleResetCurrent}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          恢复当前预设默认项
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, Actions on right */}
        <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="打开菜单"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {profile.name}
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeNavMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label={darkMode ? '切换至浅色模式' : '切换至深色模式'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleDownloadConf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              导出 Surge 6 配置
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6">
          {/* Scenario Context Strip */}
          {activePresetMeta && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>适用人群：{activePresetMeta.audience}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    兜底策略：
                    <span className="font-mono text-slate-700 dark:text-slate-200">
                      {profile.general.geoipMode === 'all-cn'
                        ? '全量 CN 回国 / FINAL DIRECT'
                        : activePresetMeta.finalPolicy}
                    </span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activePresetMeta.summary}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                <div>
                  <div className="text-[11px] font-sans text-slate-400">DoH 加密</div>
                  <div>{profile.general.encryptedDnsServer ? '已启用' : '未启用'}</div>
                </div>
                <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
                <div>
                  <div className="text-[11px] font-sans text-slate-400">IPv6 VIF</div>
                  <div>{profile.general.ipv6Vif}</div>
                </div>
                <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
                <div>
                  <div className="text-[11px] font-sans text-slate-400">MITM</div>
                  <div>{profile.mitm.enabled ? '开启' : '关闭'}</div>
                </div>
              </div>
            </div>
          )}

          {/* 2-Column Split: Editor (Left) + Live Output (Right) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-7 min-w-0">
              {activeSection === 'general' && (
                <GeneralPanel
                  general={profile.general}
                  onChange={(general) => setProfile({ ...profile, general })}
                />
              )}
              {activeSection === 'proxies' && (
                <ProxiesPanel
                  proxies={profile.proxies}
                  subscriptionUrl={profile.subscriptionUrl}
                  onSubscriptionChange={(subscriptionUrl) =>
                    setProfile({ ...profile, subscriptionUrl })
                  }
                  onChange={(proxies) => setProfile({ ...profile, proxies })}
                />
              )}
              {activeSection === 'groups' && (
                <GroupsPanel
                  groups={profile.proxyGroups}
                  proxies={profile.proxies}
                  subscriptionUrl={profile.subscriptionUrl}
                  onChange={(proxyGroups) =>
                    setProfile({ ...profile, proxyGroups })
                  }
                />
              )}
              {activeSection === 'rulesets' && (
                <RemoteRulesetsPanel
                  ruleSets={profile.remoteRuleSets || []}
                  mirror={profile.ruleSetMirror || 'origin'}
                  groups={profile.proxyGroups}
                  onMirrorChange={(ruleSetMirror) =>
                    setProfile({ ...profile, ruleSetMirror })
                  }
                  onChange={(remoteRuleSets) =>
                    setProfile({ ...profile, remoteRuleSets })
                  }
                />
              )}
              {activeSection === 'rules' && (
                <RulesPanel
                  rules={profile.rules}
                  groups={profile.proxyGroups}
                  onChange={(rules) => setProfile({ ...profile, rules })}
                />
              )}
              {activeSection === 'modules' && (
                <ModulesPanel
                  modules={profile.modules}
                  hosts={profile.hosts}
                  rewrites={profile.rewrites}
                  mitm={profile.mitm}
                  onModulesChange={(modules) => setProfile({ ...profile, modules })}
                  onHostsChange={(hosts) => setProfile({ ...profile, hosts })}
                  onRewritesChange={(rewrites) =>
                    setProfile({ ...profile, rewrites })
                  }
                  onMitmChange={(mitm) => setProfile({ ...profile, mitm })}
                />
              )}
              {activeSection === 'simulator' && (
                <SimulatorPanel profile={profile} />
              )}
            </div>

            <div className="xl:col-span-5 min-w-0">
              <ConfigPreviewPanel
                profile={profile}
                confText={confText}
                onDownload={handleDownloadConf}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
