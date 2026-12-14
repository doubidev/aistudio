import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  RemoteRuleSetItem,
  RuleSetKind,
  RuleSetMirrorMode,
  SurgeProxyGroup,
} from '../types/surge';
import { resolveRuleSetUrl } from '../utils/surgeGenerator';

interface RemoteRulesetsPanelProps {
  ruleSets: RemoteRuleSetItem[];
  mirror: RuleSetMirrorMode;
  groups: SurgeProxyGroup[];
  onMirrorChange: (mirror: RuleSetMirrorMode) => void;
  onChange: (next: RemoteRuleSetItem[]) => void;
}

const CATEGORY_TABS: {
  id: 'all' | RemoteRuleSetItem['category'];
  label: string;
}[] = [
  { id: 'all', label: '全部规则集' },
  { id: 'adblock', label: '广告与隐私' },
  { id: 'cn-media', label: '国内音视频' },
  { id: 'ai', label: 'AI 服务' },
  { id: 'streaming', label: '海外流媒体' },
  { id: 'apple-lan', label: 'Apple 与内网' },
  { id: 'custom', label: '自定义' },
];

const INTERVAL_OPTIONS = [
  { value: 3600, label: '1 小时 (3600s)' },
  { value: 43200, label: '12 小时 (43200s)' },
  { value: 86400, label: '24 小时 (86400s)' },
  { value: 604800, label: '7 天 (604800s)' },
];

interface PreviewState {
  id: string;
  name: string;
  url: string;
  loading: boolean;
  error?: string;
  totalLines?: number;
  sampleLines?: string[];
}

export const RemoteRulesetsPanel: React.FC<RemoteRulesetsPanelProps> = ({
  ruleSets,
  mirror,
  groups,
  onMirrorChange,
  onChange,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | RemoteRuleSetItem['category']>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  // Add custom rule-set form state
  const [customName, setCustomName] = useState('');
  const [customKind, setCustomKind] = useState<RuleSetKind>('RULE-SET');
  const [customUrl, setCustomUrl] = useState('');
  const [customPolicy, setCustomPolicy] = useState(groups[0]?.name || 'DIRECT');
  const [customInterval, setCustomInterval] = useState(86400);
  const [customNoResolve, setCustomNoResolve] = useState(true);
  const [customPlacement, setCustomPlacement] = useState<'top' | 'after-custom'>('after-custom');

  const policyOptions = useMemo(() => {
    const base = ['DIRECT', 'REJECT', 'REJECT-TINYGIF'];
    const grpNames = groups.filter((g) => g.enabled).map((g) => g.name);
    return Array.from(new Set([...grpNames, ...base]));
  }, [groups]);

  const filteredRuleSets = useMemo(() => {
    return ruleSets.filter((rs) => {
      if (filterCat !== 'all' && rs.category !== filterCat) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          rs.name.toLowerCase().includes(q) ||
          rs.url.toLowerCase().includes(q) ||
          rs.source.toLowerCase().includes(q) ||
          rs.policy.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [ruleSets, filterCat, search]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    const item: RemoteRuleSetItem = {
      id: `rs-custom-${Date.now()}`,
      name: customName.trim() || '自定义远程规则集',
      source: 'Custom',
      category: 'custom',
      kind: customKind,
      url: customUrl.trim(),
      policy: customPolicy,
      updateInterval: customInterval,
      noResolve: customKind === 'RULE-SET' ? customNoResolve : false,
      placement: customPlacement,
      enabled: true,
    };
    onChange([item, ...ruleSets]);
    setCustomName('');
    setCustomUrl('');
  };

  const updateItem = (id: string, patch: Partial<RemoteRuleSetItem>) => {
    onChange(ruleSets.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    onChange(ruleSets.filter((item) => item.id !== id));
  };

  const copyUrl = async (id: string, rawUrl: string) => {
    const resolved = resolveRuleSetUrl(rawUrl, mirror);
    try {
      await navigator.clipboard.writeText(resolved);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const inspectRemoteUrl = async (item: RemoteRuleSetItem) => {
    const resolved = resolveRuleSetUrl(item.url, mirror);
    setPreview({
      id: item.id,
      name: item.name,
      url: resolved,
      loading: true,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const res = await fetch(resolved, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        setPreview({
          id: item.id,
          name: item.name,
          url: resolved,
          loading: false,
          error: `远程服务器返回状态码 HTTP ${res.status}`,
        });
        return;
      }
      const text = await res.text();
      const nonCommentLines = text
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith(';'));

      setPreview({
        id: item.id,
        name: item.name,
        url: resolved,
        loading: false,
        totalLines: nonCommentLines.length,
        sampleLines: nonCommentLines.slice(0, 10),
      });
    } catch {
      clearTimeout(timer);
      setPreview({
        id: item.id,
        name: item.name,
        url: resolved,
        loading: false,
        error: '无法在浏览器中直接拉取该链接（可能受目标站点 CORS 限制或网络超时），Surge 6 iOS 客户端可正常下载更新。',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          远程规则集管理 (RULE-SET / DOMAIN-SET)
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          订阅社区持续维护的海外分流与广告拦截规则集，Surge 6 将按更新周期自动在后台拉取同步。
        </p>
      </div>

      {/* CDN Mirror Switch */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            GitHub 规则集源站策略
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            身处海外推荐保持 GitHub Raw 原站直连获取最新提交；回国差旅期间可切换为 jsDelivr CDN 加速拉取。
          </p>
        </div>
        <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => onMirrorChange('origin')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mirror === 'origin'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            GitHub 原站
          </button>
          <button
            type="button"
            onClick={() => onMirrorChange('jsdelivr')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mirror === 'jsdelivr'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            jsDelivr CDN
          </button>
        </div>
      </section>

      {/* Add Custom Remote Rule-Set */}
      <form
        onSubmit={handleAddCustom}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          添加自定义远程规则集
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              规则集名称
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="例如：Spotify 跨区列表"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              指令类型
            </label>
            <select
              value={customKind}
              onChange={(e) => setCustomKind(e.target.value as RuleSetKind)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
            >
              <option value="RULE-SET">RULE-SET</option>
              <option value="DOMAIN-SET">DOMAIN-SET</option>
            </select>
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              远程规则文件 URL (.list / .conf)
            </label>
            <input
              required
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://raw.githubusercontent.com/.../Rule.list"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              命中策略
            </label>
            <select
              value={customPolicy}
              onChange={(e) => setCustomPolicy(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {policyOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              更新间隔
            </label>
            <select
              value={customInterval}
              onChange={(e) => setCustomInterval(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
            >
              {INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3 flex items-center gap-4 pb-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={customNoResolve}
                disabled={customKind === 'DOMAIN-SET'}
                onChange={(e) => setCustomNoResolve(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 disabled:opacity-40"
              />
              no-resolve
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={customPlacement === 'top'}
                onChange={(e) =>
                  setCustomPlacement(e.target.checked ? 'top' : 'after-custom')
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              置顶匹配
            </label>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              添加规则集
            </button>
          </div>
        </div>
      </form>

      {/* Live Remote Content Preview Box */}
      {preview && (
        <section className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                规则集内容检视：{preview.name}
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                {preview.url}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="关闭预览"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {preview.loading ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-2">
              正在拉取远程规则文件...
            </div>
          ) : preview.error ? (
            <div className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg px-3 py-2">
              {preview.error}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                拉取成功 · 共 {preview.totalLines} 条有效规则（展示前 10 条样本）
              </div>
              <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto leading-relaxed">
                {preview.sampleLines?.join('\n') || '(空文件)'}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCat(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterCat === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索规则集名称或 URL..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </div>
      </div>

      {/* Rule-Set List */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        {filteredRuleSets.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            当前分类下暂无匹配的远程规则集。
          </div>
        ) : (
          filteredRuleSets.map((item) => {
            const resolvedUrl = resolveRuleSetUrl(item.url, mirror);
            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 space-y-3 transition-opacity ${
                  !item.enabled ? 'opacity-55' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <label className="flex items-start gap-3 cursor-pointer min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={() =>
                        updateItem(item.id, { enabled: !item.enabled })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {item.kind}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          来源：{item.source}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                      <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 break-all">
                        {resolvedUrl}
                      </div>
                    </div>
                  </label>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => inspectRemoteUrl(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-3 h-3" />
                      检查内容
                    </button>
                    <button
                      type="button"
                      onClick={() => copyUrl(item.id, item.url)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          复制链接
                        </>
                      )}
                    </button>
                    {item.category === 'custom' && (
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`删除 ${item.name}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline parameters bar */}
                <div className="pl-7 flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      策略：
                    </span>
                    <select
                      value={item.policy}
                      onChange={(e) =>
                        updateItem(item.id, { policy: e.target.value })
                      }
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
                    >
                      {policyOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      周期：
                    </span>
                    <select
                      value={item.updateInterval}
                      onChange={(e) =>
                        updateItem(item.id, {
                          updateInterval: Number(e.target.value),
                        })
                      }
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] font-mono text-slate-900 dark:text-slate-100"
                    >
                      {INTERVAL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      优先级：
                    </span>
                    <select
                      value={item.placement}
                      onChange={(e) =>
                        updateItem(item.id, {
                          placement: e.target.value as 'top' | 'after-custom',
                        })
                      }
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
                    >
                      <option value="top">置顶优先匹配</option>
                      <option value="after-custom">自定义规则之后</option>
                    </select>
                  </div>

                  {item.kind === 'RULE-SET' && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.noResolve)}
                        onChange={(e) =>
                          updateItem(item.id, { noResolve: e.target.checked })
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                      />
                      no-resolve
                    </label>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
