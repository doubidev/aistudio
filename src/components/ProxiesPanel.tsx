import React, { useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { ProxyProtocol, SurgeProxyNode } from '../types/surge';

interface ProxiesPanelProps {
  proxies: SurgeProxyNode[];
  subscriptionUrl: string;
  onSubscriptionChange: (url: string) => void;
  onChange: (next: SurgeProxyNode[]) => void;
}

const PROTOCOL_LABELS: Record<ProxyProtocol, string> = {
  snell: 'Snell v4/v5',
  trojan: 'Trojan',
  ss: 'Shadowsocks',
  vmess: 'VMess',
  hysteria2: 'Hysteria2',
  tuic: 'TUIC v5',
  http: 'HTTPS/HTTP',
  socks5: 'SOCKS5',
};

export const ProxiesPanel: React.FC<ProxiesPanelProps> = ({
  proxies,
  subscriptionUrl,
  onSubscriptionChange,
  onChange,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showRawImport, setShowRawImport] = useState(false);
  const [rawInput, setRawInput] = useState('');

  const [name, setName] = useState('');
  const [protocol, setProtocol] = useState<ProxyProtocol>('snell');
  const [server, setServer] = useState('');
  const [port, setPort] = useState('14430');
  const [credential, setCredential] = useState('');
  const [sni, setSni] = useState('');
  const [udpRelay, setUdpRelay] = useState(true);

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !server.trim()) return;

    const nextNode: SurgeProxyNode = {
      id: `node-${Date.now()}`,
      name: name.trim(),
      protocol,
      server: server.trim(),
      port: Number(port) || 443,
      credential: credential.trim() || 'password',
      version: protocol === 'snell' ? 5 : undefined,
      sni: sni.trim() || undefined,
      tls: protocol === 'trojan' || protocol === 'hysteria2' || protocol === 'tuic',
      udpRelay,
      tfo: protocol === 'snell',
      enabled: true,
    };

    onChange([...proxies, nextNode]);
    setName('');
    setServer('');
    setCredential('');
    setSni('');
    setShowAddForm(false);
  };

  const handleImportRaw = () => {
    const lines = rawInput
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && l.includes('='));

    if (lines.length === 0) return;

    const imported: SurgeProxyNode[] = lines.map((line, idx) => {
      const eqIndex = line.indexOf('=');
      const nodeName = line.slice(0, eqIndex).trim();
      const rhs = line.slice(eqIndex + 1).trim();
      const parts = rhs.split(',').map((p) => p.trim());
      const protoRaw = (parts[0] || 'snell').toLowerCase();
      const proto: ProxyProtocol =
        protoRaw === 'trojan' ||
        protoRaw === 'ss' ||
        protoRaw === 'vmess' ||
        protoRaw === 'hysteria2' ||
        protoRaw === 'snell' ||
        protoRaw === 'http' ||
        protoRaw === 'socks5'
          ? (protoRaw as ProxyProtocol)
          : protoRaw.startsWith('tuic')
          ? 'tuic'
          : 'snell';

      return {
        id: `node-imp-${Date.now()}-${idx}`,
        name: nodeName,
        protocol: proto,
        server: parts[1] || 'imported-host',
        port: Number(parts[2]) || 443,
        credential: '',
        rawLine: rhs,
        enabled: true,
      };
    });

    onChange([...proxies, ...imported]);
    setRawInput('');
    setShowRawImport(false);
  };

  const toggleNode = (id: string) => {
    onChange(proxies.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n)));
  };

  const removeNode = (id: string) => {
    onChange(proxies.filter((n) => n.id !== id));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            代理节点与订阅托管 (Proxies)
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            添加自建 Snell/Trojan/Hysteria2 回国或住宅节点，或填入机场托管订阅链接（policy-path）。
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowRawImport((v) => !v);
              setShowAddForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            粘贴导入节点行
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setShowRawImport(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            添加节点
          </button>
        </div>
      </div>

      {/* Subscription URL */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            订阅托管地址 (External Policy Path)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            填入 Surge 格式订阅链接后，可在「策略组」中自动引用并按正则（如 回国 / 美国 / 日本）自动筛选节点。
          </p>
        </div>
        <input
          type="url"
          value={subscriptionUrl}
          onChange={(e) => onSubscriptionChange(e.target.value)}
          placeholder="https://sub.example.com/api/v1/client/subscribe?target=surge"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
        />
      </section>

      {/* Raw Import Drawer */}
      {showRawImport && (
        <section className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              批量粘贴 Surge [Proxy] 配置行
            </h3>
            <button
              type="button"
              onClick={() => setShowRawImport(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              取消
            </button>
          </div>
          <textarea
            rows={4}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={`示例：\n🇨🇳 北京联通 = snell, bj.example.com, 14430, psk=abc123, version=5\n🇺🇸 洛杉矶 = trojan, la.example.com, 443, password=xyz`}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleImportRaw}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              解析并添加
            </button>
          </div>
        </section>
      )}

      {/* Add Single Node Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddNode}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              新增自建代理节点
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              收起
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                节点名称
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="🇨🇳 深圳回国-Snell"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                协议类型
              </label>
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value as ProxyProtocol)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              >
                {Object.entries(PROTOCOL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                端口
              </label>
              <input
                required
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                服务器域名 / IP
              </label>
              <input
                required
                type="text"
                value={server}
                onChange={(e) => setServer(e.target.value)}
                placeholder="cn-sz.example.com"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                密钥 / 密码 / UUID
              </label>
              <input
                type="text"
                value={credential}
                onChange={(e) => setCredential(e.target.value)}
                placeholder="psk 或 password"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                SNI（可选）
              </label>
              <input
                type="text"
                value={sni}
                onChange={(e) => setSni(e.target.value)}
                placeholder="cdn.example.com"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={udpRelay}
                onChange={(e) => setUdpRelay(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              开启 UDP 转发 / Reuse
            </label>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              保存节点
            </button>
          </div>
        </form>
      )}

      {/* Node Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {proxies.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              当前未配置自定义代理节点
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              纯直连去广告预设无需节点即可使用；如需回国加速或解锁 AI，可点击右上角添加节点或填入订阅链接。
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4">启用</th>
                  <th className="py-2.5 px-4">节点名称</th>
                  <th className="py-2.5 px-4">协议</th>
                  <th className="py-2.5 px-4">服务器地址</th>
                  <th className="py-2.5 px-4 text-right">端口</th>
                  <th className="py-2.5 px-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {proxies.map((node) => (
                  <tr
                    key={node.id}
                    className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                      !node.enabled ? 'opacity-50' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <input
                        type="checkbox"
                        checked={node.enabled}
                        onChange={() => toggleNode(node.id)}
                        aria-label={`启用 ${node.name}`}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {node.name}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {PROTOCOL_LABELS[node.protocol]}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 max-w-[220px] truncate">
                      {node.server}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {node.port}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => removeNode(node.id)}
                        aria-label={`删除 ${node.name}`}
                        className="inline-flex items-center justify-center p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
