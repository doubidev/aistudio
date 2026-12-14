import React from 'react';
import { SurgeGeneralConfig } from '../types/surge';

interface GeneralPanelProps {
  general: SurgeGeneralConfig;
  onChange: (next: SurgeGeneralConfig) => void;
}

const DNS_PRESETS = [
  {
    label: 'Cloudflare + Google（海外通用推荐）',
    dns: '1.1.1.1, 8.8.8.8, 9.9.9.9, system',
    doh: 'https://cloudflare-dns.com/dns-query, https://dns.google/dns-query',
  },
  {
    label: 'Quad9 + Cloudflare（隐私优先）',
    dns: '9.9.9.9, 1.1.1.1, system',
    doh: 'https://dns.quad9.net/dns-query, https://cloudflare-dns.com/dns-query',
  },
  {
    label: 'NextDNS / 仅系统 DNS（低延迟）',
    dns: 'system, 1.1.1.1',
    doh: '',
  },
];

export const GeneralPanel: React.FC<GeneralPanelProps> = ({ general, onChange }) => {
  const updateField = <K extends keyof SurgeGeneralConfig>(
    key: K,
    value: SurgeGeneralConfig[K]
  ) => {
    onChange({ ...general, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          海外网络基础参数与 DNS 策略
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          针对海外本地 ISP 与 5G 蜂窝网络环境优化，默认保持国际流量直连并避免国内域名解析绕远。
        </p>
      </div>

      {/* Key Overseas Behavioral Switches */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              回国分流范围（GEOIP,CN 策略）
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              海外用户建议选择「按需影音回国」：仅音乐、视频、12306 等地区限制服务走回国节点，微信/淘宝/支付宝保持直连高速访问。
            </p>
          </div>
          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => updateField('geoipMode', 'selective')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                general.geoipMode === 'selective'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              按需影音回国
            </button>
            <button
              type="button"
              onClick={() => updateField('geoipMode', 'all-cn')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                general.geoipMode === 'all-cn'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              全量 CN IP 回国
            </button>
          </div>
        </div>

        <div className="p-5 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              国内 .cn 域名智能 DoH 分流解析
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              在 [Host] 中为 *.cn 与腾讯系域名指定阿里/DNSPod DoH，其余海外域名走 Cloudflare/Google DoH。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={general.cnDnsSplit}
            onClick={() => updateField('cnDnsSplit', !general.cnDnsSplit)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              general.cnDnsSplit ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                general.cnDnsSplit ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* DNS Configuration */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              海外 DNS 与加密 DoH 服务器
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              快速填充海外常用低延迟 DNS 组合，或手动输入本地运营商 / NextDNS 地址
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DNS_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onChange({
                    ...general,
                    dnsServer: preset.dns,
                    encryptedDnsServer: preset.doh,
                  })
                }
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              基础 DNS (dns-server)
            </label>
            <input
              type="text"
              value={general.dnsServer}
              onChange={(e) => updateField('dnsServer', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              加密 DoH / DoQ (encrypted-dns-server)
            </label>
            <input
              type="text"
              value={general.encryptedDnsServer}
              onChange={(e) => updateField('encryptedDnsServer', e.target.value)}
              placeholder="留空则仅使用明文 DNS"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              DNS 劫持列表 (hijack-dns)
            </label>
            <input
              type="text"
              value={general.hijackDns}
              onChange={(e) => updateField('hijackDns', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              连通性测速地址 (proxy-test-url)
            </label>
            <input
              type="text"
              value={general.proxyTestUrl}
              onChange={(e) => updateField('proxyTestUrl', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
        </div>
      </section>

      {/* Surge 6 iOS Mobile Stack Options */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Surge 6 iOS 蜂窝网络与 VIF 参数
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              IPv6 VIF 模式
            </label>
            <select
              value={general.ipv6Vif}
              onChange={(e) =>
                updateField('ipv6Vif', e.target.value as SurgeGeneralConfig['ipv6Vif'])
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              <option value="auto">auto (推荐)</option>
              <option value="always">always</option>
              <option value="off">off</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              测速超时 (秒)
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={general.testTimeout}
              onChange={(e) => updateField('testTimeout', Number(e.target.value) || 3)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              日志级别 (loglevel)
            </label>
            <select
              value={general.loglevel}
              onChange={(e) =>
                updateField('loglevel', e.target.value as SurgeGeneralConfig['loglevel'])
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              <option value="notify">notify (默认)</option>
              <option value="warning">warning</option>
              <option value="info">info</option>
              <option value="verbose">verbose</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {[
            {
              key: 'ipv6' as const,
              title: '开启 IPv6 支持 (ipv6)',
              desc: '海外 5G/光纤网络普遍原生支持 IPv6，建议开启',
            },
            {
              key: 'udpPriority' as const,
              title: 'UDP 优先转发 (udp-priority)',
              desc: '优化 FaceTime、Zoom、游戏语音包转发优先级',
            },
            {
              key: 'wifiAssist' as const,
              title: 'Wi-Fi 助理并发 (wifi-assist)',
              desc: 'Wi-Fi 信号弱时允许蜂窝网络无缝接管',
            },
            {
              key: 'allHybrid' as const,
              title: '全并发连接 (all-hybrid)',
              desc: '高铁/跨国漫游等高丢包环境下可缩短握手耗时',
            },
            {
              key: 'dnsFollowSystem' as const,
              title: '优先跟随系统 DNS (dns-follow-system)',
              desc: '学校/企业内网需使用局域网 DNS 时可开启',
            },
            {
              key: 'httpApiWebDashboard' as const,
              title: '启用 Web 控制台支持',
              desc: '允许局域网浏览器访问 Surge 面板排查请求',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  {item.title}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {item.desc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(general[item.key])}
                onChange={(e) => updateField(item.key, e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 shrink-0"
              />
            </label>
          ))}
        </div>

        <div className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              跳过代理地址 (skip-proxy)
            </label>
            <textarea
              rows={2}
              value={general.skipProxy}
              onChange={(e) => updateField('skipProxy', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              强制真实 IP 列表 (always-real-ip)
            </label>
            <textarea
              rows={2}
              value={general.alwaysRealIp}
              onChange={(e) => updateField('alwaysRealIp', e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
