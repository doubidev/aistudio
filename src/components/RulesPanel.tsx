import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from 'lucide-react';
import {
  RuleCategory,
  RuleType,
  SurgeProxyGroup,
  SurgeRuleItem,
} from '../types/surge';

interface RulesPanelProps {
  rules: SurgeRuleItem[];
  groups: SurgeProxyGroup[];
  onChange: (next: SurgeRuleItem[]) => void;
}

const CATEGORY_TABS: { id: 'all' | RuleCategory; label: string }[] = [
  { id: 'all', label: '全部规则' },
  { id: 'cn-music', label: '国内音乐' },
  { id: 'cn-video', label: '国内视频' },
  { id: 'cn-services', label: '生活与出行' },
  { id: 'ai', label: 'AI 服务' },
  { id: 'streaming', label: '海外流媒体' },
  { id: 'adblock', label: '广告拦截' },
  { id: 'geoip', label: 'GeoIP 与兜底' },
];

const RULE_TYPES: RuleType[] = [
  'DOMAIN-SUFFIX',
  'DOMAIN',
  'DOMAIN-KEYWORD',
  'IP-CIDR',
  'RULE-SET',
  'GEOIP',
];

export const RulesPanel: React.FC<RulesPanelProps> = ({
  rules,
  groups,
  onChange,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | RuleCategory>('all');
  const [search, setSearch] = useState('');
  const [newType, setNewType] = useState<RuleType>('DOMAIN-SUFFIX');
  const [newValue, setNewValue] = useState('');
  const [newPolicy, setNewPolicy] = useState(groups[0]?.name || 'DIRECT');
  const [newNote, setNewNote] = useState('');

  const policyOptions = useMemo(() => {
    const base = ['DIRECT', 'REJECT', 'REJECT-TINYGIF'];
    const grpNames = groups.filter((g) => g.enabled).map((g) => g.name);
    return Array.from(new Set([...grpNames, ...base]));
  }, [groups]);

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      if (filterCat !== 'all' && r.category !== filterCat) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.value.toLowerCase().includes(q) ||
          r.policy.toLowerCase().includes(q) ||
          (r.note || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rules, filterCat, search]);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;

    const item: SurgeRuleItem = {
      id: `rule-${Date.now()}`,
      type: newType,
      value: newValue.trim(),
      policy: newPolicy,
      options: newType === 'IP-CIDR' ? ['no-resolve'] : undefined,
      category: 'custom',
      note: newNote.trim() || undefined,
      enabled: true,
    };

    // Insert before FINAL rule if present
    const finalIndex = rules.findIndex((r) => r.type === 'FINAL');
    if (finalIndex >= 0) {
      const next = [...rules];
      next.splice(finalIndex, 0, item);
      onChange(next);
    } else {
      onChange([...rules, item]);
    }

    setNewValue('');
    setNewNote('');
  };

  const toggleRule = (id: string) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const updateRulePolicy = (id: string, policy: string) => {
    onChange(rules.map((r) => (r.id === id ? { ...r, policy } : r)));
  };

  const moveRule = (id: string, dir: -1 | 1) => {
    const idx = rules.findIndex((r) => r.id === id);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= rules.length) return;
    const next = [...rules];
    const [removed] = next.splice(idx, 1);
    next.splice(targetIdx, 0, removed);
    onChange(next);
  };

  const removeRule = (id: string) => {
    onChange(rules.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          分流规则引擎 (Rules)
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Surge 自上而下按顺序匹配规则。海外用户推荐将广告拦截、回国影音与 AI 规则置顶，末尾保留 FINAL 直连兜底。
        </p>
      </div>

      {/* Add Rule Form */}
      <form
        onSubmit={handleAddRule}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            匹配类型
          </label>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as RuleType)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
          >
            {RULE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            域名 / CIDR / 规则集 URL
          </label>
          <input
            type="text"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="例如：douyin.com"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
            执行策略
          </label>
          <select
            value={newPolicy}
            onChange={(e) => setNewPolicy(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            {policyOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            添加规则
          </button>
        </div>
      </form>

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
            placeholder="搜索域名或策略..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </div>
      </div>

      {/* Rules Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filteredRules.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            没有符合筛选条件的分流规则。
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-3 w-10">启用</th>
                  <th className="py-2.5 px-3">类型</th>
                  <th className="py-2.5 px-3">匹配值与说明</th>
                  <th className="py-2.5 px-3">命中策略</th>
                  <th className="py-2.5 px-3 text-right">排序 / 操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {filteredRules.map((rule) => (
                  <tr
                    key={rule.id}
                    className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      !rule.enabled ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 align-top">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={() => toggleRule(rule.id)}
                        disabled={rule.type === 'FINAL'}
                        aria-label={`启用规则 ${rule.value || 'FINAL'}`}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2.5 px-3 align-top font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {rule.type}
                    </td>
                    <td className="py-2.5 px-3 align-top max-w-[260px]">
                      <div className="font-mono text-slate-900 dark:text-slate-100 truncate">
                        {rule.type === 'FINAL' ? '(所有未匹配请求)' : rule.value}
                      </div>
                      {rule.note && (
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {rule.note}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <select
                        value={rule.policy}
                        onChange={(e) => updateRulePolicy(rule.id, e.target.value)}
                        className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                      >
                        {policyOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveRule(rule.id, -1)}
                          title="上移"
                          className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveRule(rule.id, 1)}
                          title="下移"
                          className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {rule.type !== 'FINAL' && (
                          <button
                            type="button"
                            onClick={() => removeRule(rule.id)}
                            title="删除"
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
