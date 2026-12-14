import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Smartphone } from 'lucide-react';
import { SurgeProfile } from '../types/surge';

interface ConfigPreviewPanelProps {
  profile: SurgeProfile;
  confText: string;
  onDownload: () => void;
}

export const ConfigPreviewPanel: React.FC<ConfigPreviewPanelProps> = ({
  profile,
  confText,
  onDownload,
}) => {
  const [activeTab, setActiveTab] = useState<'conf' | 'guide'>('conf');
  const [copied, setCopied] = useState(false);
  const [hostedUrl, setHostedUrl] = useState('');

  const lines = useMemo(() => confText.split('\n'), [confText]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(confText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const surgeInstallScheme = hostedUrl.trim()
    ? `surge:///install-config?url=${encodeURIComponent(hostedUrl.trim())}`
    : '';

  return (
    <aside className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden xl:sticky xl:top-6 xl:max-h-[calc(100vh-5.5rem)]">
      {/* Header Bar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('conf')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'conf'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            实时配置 ({lines.length} 行)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'guide'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            iPhone 导入指南
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                已复制
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                复制
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            导出 .conf
          </button>
        </div>
      </div>

      {activeTab === 'conf' ? (
        <div className="flex-1 overflow-auto bg-slate-950 text-slate-200 p-4 font-mono text-[11.5px] leading-relaxed">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => {
                const isSection = /^\[.+\]$/.test(line.trim());
                const isComment = line.trim().startsWith('#');
                return (
                  <tr key={idx} className="hover:bg-slate-900/70">
                    <td className="select-none pr-3 text-right text-slate-600 tabular-nums w-9 align-top">
                      {idx + 1}
                    </td>
                    <td
                      className={`whitespace-pre-wrap break-all align-top ${
                        isSection
                          ? 'text-sky-400 font-semibold'
                          : isComment
                          ? 'text-slate-500'
                          : 'text-slate-200'
                      }`}
                    >
                      {line || ' '}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-5 space-y-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <div className="flex items-start gap-3">
            <Smartphone className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                在 Surge 6 for iOS 中导入本配置
              </h3>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                当前方案：{profile.name} · 启用 {profile.proxies.filter((p) => p.enabled).length} 个节点 · {profile.rules.filter((r) => r.enabled).length} 条规则
              </p>
            </div>
          </div>

          <ol className="space-y-3 list-decimal list-inside">
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                通过 iCloud Drive / 隔空投送导入（推荐）：
              </span>
              点击右上角「导出 .conf」，将生成的配置文件保存至 iPhone「文件」App 的「iCloud 云盘 / Surge」目录，在 Surge 6 首页点击左上角配置名称即可一键切换。
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                使用文本创建：
              </span>
              在 Surge 6 中选择「从空白创建配置 → 文本编辑」，点击本面板「复制」后全选粘贴保存即可。
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                替换示例节点凭据：
              </span>
              若未使用机场订阅链接（policy-path），请务必将配置文件 [Proxy] 中的示例域名与密钥（psk / password）替换为您自己的真实回国或住宅服务器信息。
            </li>
            <li>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                开启海外 iOS 系统权限：
              </span>
              首次启动时允许添加 VPN 配置；若启用了 MITM，请前往 iOS「设置 → 通用 → 关于本机 → 证书信任设置」开启 Surge Root CA 完全信任。
            </li>
          </ol>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              URL Scheme 托管导入链接生成器（可选）
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              若您已将导出的 .conf 上传至 GitHub Gist Raw 或私有 WebDAV，填入直链可生成 iOS 一键唤起链接：
            </p>
            <input
              type="url"
              value={hostedUrl}
              onChange={(e) => setHostedUrl(e.target.value)}
              placeholder="https://gist.githubusercontent.com/.../raw/Surge6-Overseas.conf"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
            {surgeInstallScheme && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="font-mono text-[11px] break-all text-slate-700 dark:text-slate-300">
                  {surgeInstallScheme}
                </div>
                <a
                  href={surgeInstallScheme}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  在 iPhone 上唤起 Surge 6 导入
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
