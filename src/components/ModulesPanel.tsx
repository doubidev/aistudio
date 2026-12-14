import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import {
  SurgeHostEntry,
  SurgeMitmConfig,
  SurgeModulePreset,
  SurgeRewriteEntry,
} from '../types/surge';

interface ModulesPanelProps {
  modules: SurgeModulePreset[];
  hosts: SurgeHostEntry[];
  rewrites: SurgeRewriteEntry[];
  mitm: SurgeMitmConfig;
  onModulesChange: (next: SurgeModulePreset[]) => void;
  onHostsChange: (next: SurgeHostEntry[]) => void;
  onRewritesChange: (next: SurgeRewriteEntry[]) => void;
  onMitmChange: (next: SurgeMitmConfig) => void;
}

export const ModulesPanel: React.FC<ModulesPanelProps> = ({
  modules,
  hosts,
  rewrites,
  mitm,
  onModulesChange,
  onHostsChange,
  onRewritesChange,
  onMitmChange,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hostPattern, setHostPattern] = useState('');
  const [hostValue, setHostValue] = useState('');

  const copyModuleUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const addHost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostPattern.trim() || !hostValue.trim()) return;
    onHostsChange([
      ...hosts,
      {
        id: `host-${Date.now()}`,
        pattern: hostPattern.trim(),
        value: hostValue.trim(),
        enabled: true,
      },
    ]);
    setHostPattern('');
    setHostValue('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          模块、DNS Host 与 MITM 设置
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          管理推荐的海外解锁与防绕过模块、自定义 [Host] DNS 映射以及 iOS 端 HTTPS 解密范围。
        </p>
      </div>

      {/* Recommended Surge 6 Modules */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            海外精选 Surge 6 模块（.sgmodule）
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            勾选后将在配置文件顶部生成参考链接，亦可直接复制模块链接到 Surge iOS「模块 → 安装新模块」。
          </p>
        </div>

        {modules.map((mod) => (
          <div
            key={mod.id}
            className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <label className="flex items-start gap-3 cursor-pointer min-w-0">
              <input
                type="checkbox"
                checked={mod.enabled}
                onChange={() =>
                  onModulesChange(
                    modules.map((m) =>
                      m.id === mod.id ? { ...m, enabled: !m.enabled } : m
                    )
                  )
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {mod.name}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {mod.description}
                </div>
              </div>
            </label>

            <button
              type="button"
              onClick={() => copyModuleUrl(mod.id, mod.url)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {copiedId === mod.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  已复制链接
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  复制模块 URL
                </>
              )}
            </button>
          </div>
        ))}
      </section>

      {/* [Host] Editor */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            自定义域名解析映射 ([Host])
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            指定特定域名后缀使用国内 DoH 或系统 DNS 解析，防止 CDN 调度到跨洲节点。
          </p>
        </div>

        <form onSubmit={addHost} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={hostPattern}
            onChange={(e) => setHostPattern(e.target.value)}
            placeholder="域名模式，如 *.taobao.com"
            className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={hostValue}
            onChange={(e) => setHostValue(e.target.value)}
            placeholder="server:https://dns.alidns.com/dns-query"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            添加 Host
          </button>
        </form>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          {hosts.map((h) => (
            <div
              key={h.id}
              className="py-2.5 flex items-center justify-between gap-3 text-xs"
            >
              <label className="flex items-center gap-3 min-w-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={h.enabled}
                  onChange={() =>
                    onHostsChange(
                      hosts.map((item) =>
                        item.id === h.id
                          ? { ...item, enabled: !item.enabled }
                          : item
                      )
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-mono text-slate-900 dark:text-slate-100 truncate">
                    {h.pattern} = {h.value}
                  </div>
                  {h.note && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {h.note}
                    </div>
                  )}
                </div>
              </label>
              <button
                type="button"
                onClick={() => onHostsChange(hosts.filter((item) => item.id !== h.id))}
                className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                aria-label="删除 Host"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* [URL Rewrite] & [MITM] */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              MITM HTTPS 解密配置 ([MITM])
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              仅当使用去广告复写或版权解锁脚本时需开启；请在 iOS「设置 → 通用 → 关于本机 → 证书信任设置」中信任 Surge CA 证书。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={mitm.enabled}
            onClick={() => onMitmChange({ ...mitm, enabled: !mitm.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              mitm.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                mitm.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={mitm.skipServerCertVerify}
              onChange={(e) =>
                onMitmChange({
                  ...mitm,
                  skipServerCertVerify: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            跳过服务端证书校验
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={mitm.tcpConnection}
              onChange={(e) =>
                onMitmChange({ ...mitm, tcpConnection: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            启用 TCP 连接处理
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={mitm.h2}
              onChange={(e) => onMitmChange({ ...mitm, h2: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            启用 HTTP/2 MITM (h2)
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            MITM 主机名列表 (hostname)
          </label>
          <input
            type="text"
            value={mitm.hostname}
            onChange={(e) => onMitmChange({ ...mitm, hostname: e.target.value })}
            placeholder="app.bilibili.com, api.bilibili.com"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            内置 URL 重写规则 ([URL Rewrite])
          </div>
          {rewrites.map((rw) => (
            <label
              key={rw.id}
              className="flex items-start gap-3 py-1.5 cursor-pointer text-xs"
            >
              <input
                type="checkbox"
                checked={rw.enabled}
                onChange={() =>
                  onRewritesChange(
                    rewrites.map((item) =>
                      item.id === rw.id
                        ? { ...item, enabled: !item.enabled }
                        : item
                    )
                  )
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-mono text-slate-800 dark:text-slate-200 break-all">
                  {rw.pattern} → {rw.replacement} ({rw.type})
                </div>
                {rw.note && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {rw.note}
                  </div>
                )}
              </div>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};
