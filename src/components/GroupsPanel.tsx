import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ProxyGroupType,
  SurgeProxyGroup,
  SurgeProxyNode,
} from '../types/surge';

interface GroupsPanelProps {
  groups: SurgeProxyGroup[];
  proxies: SurgeProxyNode[];
  subscriptionUrl: string;
  onChange: (next: SurgeProxyGroup[]) => void;
}

const GROUP_TYPE_LABELS: Record<ProxyGroupType, string> = {
  select: '手动选择 (select)',
  'url-test': '自动测速 (url-test)',
  fallback: '故障转移 (fallback)',
  'load-balance': '负载均衡 (load-balance)',
  subnet: '子网切换 (subnet)',
};

export const GroupsPanel: React.FC<GroupsPanelProps> = ({
  groups,
  proxies,
  subscriptionUrl,
  onChange,
}) => {
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<ProxyGroupType>('select');

  const availableCandidates = [
    'DIRECT',
    'REJECT',
    'REJECT-TINYGIF',
    ...proxies.filter((p) => p.enabled).map((p) => p.name),
    ...groups.filter((g) => g.enabled).map((g) => g.name),
  ];

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const next: SurgeProxyGroup = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      type: newGroupType,
      proxies: ['DIRECT'],
      testUrl:
        newGroupType === 'url-test' || newGroupType === 'fallback'
          ? 'http://cp.cloudflare.com/generate_204'
          : undefined,
      interval: newGroupType === 'url-test' ? 600 : undefined,
      tolerance: newGroupType === 'url-test' ? 50 : undefined,
      enabled: true,
    };
    onChange([...groups, next]);
    setNewGroupName('');
  };

  const updateGroup = (id: string, patch: Partial<SurgeProxyGroup>) => {
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const toggleMember = (group: SurgeProxyGroup, member: string) => {
    const exists = group.proxies.includes(member);
    const nextProxies = exists
      ? group.proxies.filter((m) => m !== member)
      : [...group.proxies, member];
    updateGroup(group.id, { proxies: nextProxies });
  };

  const removeGroup = (id: string) => {
    onChange(groups.filter((g) => g.id !== id));
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          策略组编排 (Proxy Groups)
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          定义回国专线、AI 服务、流媒体与广告拦截的出口策略。支持绑定外部订阅并通过正则过滤节点。
        </p>
      </div>

      {/* Add Group */}
      <form
        onSubmit={handleAddGroup}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            新建策略组名称
          </label>
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="例如：🇯🇵 日本节点"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </div>
        <div className="w-48">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            策略类型
          </label>
          <select
            value={newGroupType}
            onChange={(e) => setNewGroupType(e.target.value as ProxyGroupType)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          >
            {Object.entries(GROUP_TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          添加策略组
        </button>
      </form>

      {/* Group List */}
      <div className="space-y-4">
        {groups.map((group) => {
          const uniqueCandidates = Array.from(
            new Set(availableCandidates.filter((c) => c !== group.name))
          );

          return (
            <div
              key={group.id}
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 transition-opacity ${
                !group.enabled ? 'opacity-55' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={group.enabled}
                    onChange={(e) =>
                      updateGroup(group.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {group.name}
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">·</span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {group.type}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={group.type}
                    onChange={(e) =>
                      updateGroup(group.id, {
                        type: e.target.value as ProxyGroupType,
                      })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                  >
                    {Object.entries(GROUP_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeGroup(group.id)}
                    aria-label={`删除 ${group.name}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Members */}
              <div>
                <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  包含节点 / 子策略（点击切换纳入状态）
                </div>
                <div className="flex flex-wrap gap-2">
                  {uniqueCandidates.map((candidate) => {
                    const active = group.proxies.includes(candidate);
                    return (
                      <button
                        key={candidate}
                        type="button"
                        onClick={() => toggleMember(group, candidate)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        {candidate}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subscription regex & test options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    订阅节点正则筛选 (policy-regex-filter)
                  </label>
                  <input
                    type="text"
                    value={group.policyRegexFilter || ''}
                    onChange={(e) =>
                      updateGroup(group.id, { policyRegexFilter: e.target.value })
                    }
                    placeholder="例如：(回国|上海|北京|CN)"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(group.includeAllProxies)}
                      onChange={(e) =>
                        updateGroup(group.id, {
                          includeAllProxies: e.target.checked,
                        })
                      }
                      disabled={!subscriptionUrl.trim()}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 disabled:opacity-40"
                    />
                    <span>
                      自动引入全局订阅地址
                      {!subscriptionUrl.trim() && '（请先在节点页填入订阅 URL）'}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
