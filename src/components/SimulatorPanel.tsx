import React, { useMemo, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { SurgeProfile } from '../types/surge';
import { simulateRouteMatch } from '../utils/surgeGenerator';

interface SimulatorPanelProps {
  profile: SurgeProfile;
}

const QUICK_SAMPLES = [
  'music.163.com',
  'www.bilibili.com',
  'kyfw.12306.cn',
  'weixin.qq.com',
  'chatgpt.com',
  'www.youtube.com',
  'doubleclick.net',
  '192.168.1.1',
];

export const SimulatorPanel: React.FC<SimulatorPanelProps> = ({ profile }) => {
  const [query, setQuery] = useState('music.163.com');

  const result = useMemo(
    () => simulateRouteMatch(query, profile),
    [query, profile]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          分流命中模拟测试器 (Route Simulator)
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          输入任意域名、完整 URL 或内网 IP，实时验证当前配置的分流顺序、命中规则与最终出口策略。
        </p>
      </div>

      {/* Input & Quick Samples */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入域名或 URL，例如 https://music.163.com"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
          <button
            type="button"
            onClick={() => setQuery(query.trim())}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            立即检测
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            常用样本：
          </span>
          {QUICK_SAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setQuery(sample)}
              className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                query === sample
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {/* Match Result */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              解析主机名
            </div>
            <div className="mt-1 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
              {result.normalizedHost || '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              优先命中规则
            </div>
            <div className="mt-1 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
              {result.matchedRule
                ? `${result.matchedRule.type}${
                    result.matchedRule.value ? `,${result.matchedRule.value}` : ''
                  }`
                : '无匹配'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              最终出站节点 / 动作
            </div>
            <div
              className={`mt-1 text-sm font-semibold ${
                result.resolvedPolicy.includes('REJECT')
                  ? 'text-rose-600 dark:text-rose-400'
                  : result.resolvedPolicy === 'DIRECT'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-blue-600 dark:text-blue-400'
              }`}
            >
              {result.resolvedPolicy}
            </div>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            策略解析链路
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              {result.normalizedHost || 'request'}
            </span>
            {result.policyChain.map((hop, idx) => (
              <React.Fragment key={`${hop}-${idx}`}>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
                  {hop}
                </span>
              </React.Fragment>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {result.explanation}
          </p>
        </div>
      </section>
    </div>
  );
};
