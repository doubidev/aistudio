import {
  RemoteRuleSetItem,
  RouteSimulationResult,
  RuleSetMirrorMode,
  SurgeProfile,
  SurgeProxyGroup,
  SurgeProxyNode,
  SurgeRuleItem,
} from '../types/surge';

export function formatProxyLine(node: SurgeProxyNode): string {
  if (node.rawLine && node.rawLine.trim().length > 0) {
    return `${node.name} = ${node.rawLine.trim()}`;
  }

  const opts: string[] = [];

  switch (node.protocol) {
    case 'snell': {
      opts.push(`snell, ${node.server}, ${node.port}`);
      opts.push(`psk=${node.credential}`);
      opts.push(`version=${node.version ?? 5}`);
      if (node.obfs && node.obfs !== 'off') {
        opts.push(`obfs=${node.obfs}`);
      }
      if (node.tfo) opts.push('tfo=true');
      if (node.udpRelay) opts.push('reuse=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'trojan': {
      opts.push(`trojan, ${node.server}, ${node.port}`);
      opts.push(`password=${node.credential}`);
      if (node.sni) opts.push(`sni=${node.sni}`);
      if (node.skipCertVerify) opts.push('skip-cert-verify=true');
      if (node.udpRelay) opts.push('udp-relay=true');
      if (node.tfo) opts.push('tfo=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'ss': {
      opts.push(`ss, ${node.server}, ${node.port}`);
      opts.push(`encrypt-method=${node.cipher || 'aes-128-gcm'}`);
      opts.push(`password=${node.credential}`);
      if (node.udpRelay) opts.push('udp-relay=true');
      if (node.tfo) opts.push('tfo=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'vmess': {
      opts.push(`vmess, ${node.server}, ${node.port}`);
      opts.push(`username=${node.credential}`);
      if (node.tls) opts.push('tls=true');
      if (node.sni) opts.push(`sni=${node.sni}`);
      if (node.skipCertVerify) opts.push('skip-cert-verify=true');
      if (node.udpRelay) opts.push('udp-relay=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'hysteria2': {
      opts.push(`hysteria2, ${node.server}, ${node.port}`);
      opts.push(`password=${node.credential}`);
      if (node.sni) opts.push(`sni=${node.sni}`);
      if (node.skipCertVerify) opts.push('skip-cert-verify=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'tuic': {
      opts.push(`tuic-v5, ${node.server}, ${node.port}`);
      opts.push(`uuid=${node.credential}`);
      if (node.sni) opts.push(`sni=${node.sni}`);
      if (node.skipCertVerify) opts.push('skip-cert-verify=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
    case 'http':
    case 'socks5': {
      opts.push(`${node.protocol}, ${node.server}, ${node.port}`);
      if (node.credential) {
        const [user, pass] = node.credential.split(':');
        if (user) opts.push(`username=${user}`);
        if (pass) opts.push(`password=${pass}`);
      }
      if (node.tls) opts.push('tls=true');
      return `${node.name} = ${opts.join(', ')}`;
    }
  }
}

export function formatProxyGroupLine(
  group: SurgeProxyGroup,
  subscriptionUrl: string
): string {
  const parts: string[] = [group.type];

  if (group.proxies.length > 0) {
    parts.push(...group.proxies);
  }

  const effectivePolicyPath = group.policyPath?.trim() || (group.includeAllProxies ? subscriptionUrl.trim() : '');
  if (effectivePolicyPath) {
    parts.push(`policy-path=${effectivePolicyPath}`);
  }
  if (group.policyRegexFilter?.trim()) {
    parts.push(`policy-regex-filter=${group.policyRegexFilter.trim()}`);
  }

  if (group.type === 'url-test' || group.type === 'fallback') {
    if (group.testUrl) parts.push(`url=${group.testUrl}`);
    if (group.interval) parts.push(`interval=${group.interval}`);
    if (group.tolerance !== undefined) parts.push(`tolerance=${group.tolerance}`);
  }

  if (group.noAlert) parts.push('no-alert=1');
  if (group.hidden) parts.push('hidden=1');

  return `${group.name} = ${parts.join(', ')}`;
}

export function resolveRuleSetUrl(
  url: string,
  mirror: RuleSetMirrorMode = 'origin'
): string {
  const trimmed = url.trim();
  if (mirror !== 'jsdelivr') return trimmed;
  // Convert https://raw.githubusercontent.com/<owner>/<repo>/<branch>/<path>
  const match = trimmed.match(
    /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/
  );
  if (!match) return trimmed;
  const [, owner, repo, branch, path] = match;
  return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${path}`;
}

export function formatRemoteRuleSetLine(
  item: RemoteRuleSetItem,
  mirror: RuleSetMirrorMode = 'origin'
): string {
  const resolvedUrl = resolveRuleSetUrl(item.url, mirror);
  const parts: string[] = [item.kind, resolvedUrl, item.policy];
  if (item.updateInterval > 0) {
    parts.push(`update-interval=${item.updateInterval}`);
  }
  if (item.kind === 'RULE-SET' && item.noResolve) {
    parts.push('no-resolve');
  }
  if (item.kind === 'RULE-SET' && item.extendedMatching) {
    parts.push('extended-matching');
  }
  return parts.join(',');
}

export function formatRuleLine(rule: SurgeRuleItem): string {
  if (rule.type === 'FINAL') {
    const opts = rule.options?.length ? `,${rule.options.join(',')}` : '';
    return `FINAL,${rule.policy}${opts}`;
  }
  const opts = rule.options?.length ? `,${rule.options.join(',')}` : '';
  return `${rule.type},${rule.value},${rule.policy}${opts}`;
}

export function generateSurgeConf(profile: SurgeProfile): string {
  const {
    general,
    proxies,
    proxyGroups,
    remoteRuleSets = [],
    ruleSetMirror = 'origin',
    rules,
    hosts,
    rewrites,
    modules,
    mitm,
    subscriptionUrl,
  } = profile;

  const lines: string[] = [];

  lines.push(`#!MANAGED-CONFIG https://example.com/${profile.id}.conf interval=86400 strict=false`);
  lines.push(`# Profile: ${profile.name}`);
  lines.push(`# Target: Surge 6 for iOS (Overseas Configuration)`);
  lines.push(`# Updated: ${profile.updatedAt}`);
  lines.push('');

  // [General]
  lines.push('[General]');
  lines.push(`loglevel = ${general.loglevel}`);
  lines.push(`ipv6 = ${general.ipv6}`);
  lines.push(`ipv6-vif = ${general.ipv6Vif}`);
  lines.push(`dns-server = ${general.dnsServer}`);
  if (general.encryptedDnsServer.trim()) {
    lines.push(`encrypted-dns-server = ${general.encryptedDnsServer}`);
  }
  lines.push(`dns-follow-system = ${general.dnsFollowSystem}`);
  if (general.hijackDns.trim()) {
    lines.push(`hijack-dns = ${general.hijackDns}`);
  }
  lines.push(`skip-proxy = ${general.skipProxy}`);
  lines.push(`bypass-tun = ${general.bypassTun}`);
  lines.push(`always-real-ip = ${general.alwaysRealIp}`);
  lines.push(`internet-test-url = ${general.internetTestUrl}`);
  lines.push(`proxy-test-url = ${general.proxyTestUrl}`);
  lines.push(`test-timeout = ${general.testTimeout}`);
  lines.push(`udp-priority = ${general.udpPriority}`);
  lines.push(`all-hybrid = ${general.allHybrid}`);
  lines.push(`wifi-assist = ${general.wifiAssist}`);
  lines.push(`read-etc-hosts = ${general.readEtcHosts}`);
  lines.push(`exclude-simple-hostnames = ${general.excludeSimpleHostnames}`);
  lines.push(`http-api-web-dashboard = ${general.httpApiWebDashboard}`);
  lines.push(`compatibility-mode = ${general.compatibilityMode}`);
  lines.push('');

  // [Proxy]
  lines.push('[Proxy]');
  lines.push('DIRECT = direct');
  lines.push('REJECT = reject');
  lines.push('REJECT-TINYGIF = reject-tinygif');
  proxies
    .filter((p) => p.enabled)
    .forEach((node) => {
      lines.push(formatProxyLine(node));
    });
  lines.push('');

  // [Proxy Group]
  lines.push('[Proxy Group]');
  proxyGroups
    .filter((g) => g.enabled)
    .forEach((group) => {
      lines.push(formatProxyGroupLine(group, subscriptionUrl));
    });
  lines.push('');

  // [Rule]
  lines.push('[Rule]');
  const activeRemoteTop = remoteRuleSets.filter(
    (rs) => rs.enabled && rs.placement === 'top'
  );
  const activeRemoteAfter = remoteRuleSets.filter(
    (rs) => rs.enabled && rs.placement !== 'top'
  );
  const activeRules = rules.filter((r) => r.enabled);
  const customRules = activeRules.filter(
    (r) => r.type !== 'FINAL' && r.type !== 'GEOIP' && !(r.type === 'RULE-SET' && r.value === 'LAN')
  );
  const tailRules = activeRules.filter(
    (r) => r.type === 'FINAL' || r.type === 'GEOIP' || (r.type === 'RULE-SET' && r.value === 'LAN')
  );

  if (activeRemoteTop.length > 0) {
    lines.push('# 远程优先规则集（广告拦截 / Apple 服务）');
    activeRemoteTop.forEach((rs) => {
      lines.push(formatRemoteRuleSetLine(rs, ruleSetMirror));
    });
  }

  customRules.forEach((rule) => {
    lines.push(formatRuleLine(rule));
  });

  if (activeRemoteAfter.length > 0) {
    lines.push('# 远程分流规则集（回国影音 / AI / 流媒体 / LAN）');
    activeRemoteAfter.forEach((rs) => {
      lines.push(formatRemoteRuleSetLine(rs, ruleSetMirror));
    });
  }

  tailRules.forEach((rule) => {
    if (rule.type === 'GEOIP' && rule.value === 'CN') {
      const policy =
        general.geoipMode === 'all-cn' ? '🇨🇳 回国专线' : rule.policy;
      lines.push(`GEOIP,CN,${policy}`);
    } else {
      lines.push(formatRuleLine(rule));
    }
  });
  lines.push('');

  // [Host]
  const activeHosts = hosts.filter((h) => {
    if (!h.enabled) return false;
    if (!general.cnDnsSplit && (h.pattern.includes('.cn') || h.pattern.includes('qq.com'))) {
      return false;
    }
    return true;
  });
  if (activeHosts.length > 0) {
    lines.push('[Host]');
    activeHosts.forEach((h) => {
      lines.push(`${h.pattern} = ${h.value}`);
    });
    lines.push('');
  }

  // [URL Rewrite]
  const activeRewrites = rewrites.filter((rw) => rw.enabled);
  if (activeRewrites.length > 0) {
    lines.push('[URL Rewrite]');
    activeRewrites.forEach((rw) => {
      lines.push(`${rw.pattern} ${rw.replacement} ${rw.type}`);
    });
    lines.push('');
  }

  // [Module] (informational / Surge 6 module references)
  const activeModules = modules.filter((m) => m.enabled);
  if (activeModules.length > 0) {
    lines.push('# 推荐在 Surge 6 iOS「模块」中安装以下辅助模块:');
    activeModules.forEach((m) => {
      lines.push(`# ${m.name}: ${m.url}`);
    });
    lines.push('');
  }

  // [MITM]
  lines.push('[MITM]');
  lines.push(`skip-server-cert-verify = ${mitm.skipServerCertVerify}`);
  lines.push(`tcp-connection = ${mitm.tcpConnection}`);
  lines.push(`h2 = ${mitm.h2}`);
  if (mitm.enabled && mitm.hostname.trim()) {
    lines.push(`hostname = ${mitm.hostname}`);
  } else {
    lines.push('# hostname = (MITM 已关闭)');
  }

  return lines.join('\n');
}

function extractHostname(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return new URL(trimmed).hostname;
    }
  } catch {
    // Fallback to string parsing
  }
  return trimmed.split('/')[0].split(':')[0];
}

const KNOWN_CN_DOMAINS = [
  'baidu.com',
  'taobao.com',
  'jd.com',
  'weibo.com',
  'zhihu.com',
  'douyin.com',
  '12306.cn',
  'gov.cn',
  'qq.com',
  '163.com',
  'cmbchina.com',
  'icbc.com.cn',
  'xiaohongshu.com',
];

export function simulateRouteMatch(
  rawInput: string,
  profile: SurgeProfile
): RouteSimulationResult {
  const host = extractHostname(rawInput);
  if (!host) {
    return {
      input: rawInput,
      normalizedHost: '',
      matchedRule: null,
      resolvedPolicy: 'DIRECT',
      policyChain: ['DIRECT'],
      explanation: '请输入有效的域名、URL 或 IP 地址以进行分流模拟。',
    };
  }

  const activeRemoteSets = (profile.remoteRuleSets || []).filter((rs) => rs.enabled);
  const matchRemoteRuleSet = (rs: RemoteRuleSetItem): boolean => {
    const idAndUrl = `${rs.id} ${rs.url}`.toLowerCase();
    if (idAndUrl.includes('reject') || idAndUrl.includes('advertising') || idAndUrl.includes('privacy')) {
      return host.includes('doubleclick') || host.includes('app-measurement') || host.includes('ads.') || host.includes('umeng');
    }
    if (idAndUrl.includes('netease')) {
      return host.endsWith('163.com') || host.endsWith('126.net');
    }
    if (idAndUrl.includes('bilibili')) {
      return host.endsWith('bilibili.com') || host.endsWith('biliapi.net') || host.endsWith('bilivideo.com');
    }
    if (idAndUrl.includes('chinamedia')) {
      return (
        host.endsWith('iqiyi.com') ||
        host.endsWith('v.qq.com') ||
        host.endsWith('youku.com') ||
        host.endsWith('mgtv.com') ||
        host.endsWith('y.qq.com')
      );
    }
    if (idAndUrl.includes('openai') || idAndUrl.includes('/ai.conf')) {
      return host.endsWith('openai.com') || host.endsWith('chatgpt.com') || host.endsWith('oaistatic.com');
    }
    if (idAndUrl.includes('claude')) {
      return host.endsWith('claude.ai') || host.endsWith('anthropic.com');
    }
    if (idAndUrl.includes('netflix') || idAndUrl.includes('/stream.conf')) {
      return host.endsWith('netflix.com') || host.endsWith('disneyplus.com');
    }
    if (idAndUrl.includes('apple')) {
      return host.endsWith('apple.com') || host.endsWith('icloud.com');
    }
    if (idAndUrl.includes('/lan.conf')) {
      return (
        host === 'localhost' ||
        host.endsWith('.local') ||
        host.startsWith('192.168.') ||
        host.startsWith('10.') ||
        host.startsWith('127.')
      );
    }
    return false;
  };

  const activeRules = profile.rules.filter((r) => r.enabled);
  let matchedRule: SurgeRuleItem | null = null;

  // 1. Top-priority remote rule-sets
  for (const rs of activeRemoteSets.filter((r) => r.placement === 'top')) {
    if (matchRemoteRuleSet(rs)) {
      matchedRule = {
        id: rs.id,
        type: rs.kind === 'DOMAIN-SET' ? 'RULE-SET' : 'RULE-SET',
        value: rs.name,
        policy: rs.policy,
        category: 'custom',
        note: `命中远程规则集（${rs.source}）`,
        enabled: true,
      };
      break;
    }
  }

  // 2. Inline custom rules (before tail)
  if (!matchedRule) {
    for (const rule of activeRules) {
      if (rule.type === 'FINAL' || rule.type === 'GEOIP' || (rule.type === 'RULE-SET' && rule.value === 'LAN')) {
        continue;
      }
      const val = rule.value.toLowerCase();
      if (rule.type === 'DOMAIN' && host === val) {
        matchedRule = rule;
        break;
      }
      if (rule.type === 'DOMAIN-SUFFIX' && (host === val || host.endsWith(`.${val}`))) {
        matchedRule = rule;
        break;
      }
      if (rule.type === 'DOMAIN-KEYWORD' && host.includes(val)) {
        matchedRule = rule;
        break;
      }
    }
  }

  // 3. Secondary remote rule-sets
  if (!matchedRule) {
    for (const rs of activeRemoteSets.filter((r) => r.placement !== 'top')) {
      if (matchRemoteRuleSet(rs)) {
        matchedRule = {
          id: rs.id,
          type: 'RULE-SET',
          value: rs.name,
          policy: rs.policy,
          category: 'custom',
          note: `命中远程规则集（${rs.source}）`,
          enabled: true,
        };
        break;
      }
    }
  }

  // 4. Tail rules (LAN, GEOIP, FINAL)
  if (!matchedRule) {
    for (const rule of activeRules) {
      const val = rule.value.toLowerCase();
      if (rule.type === 'RULE-SET' && val === 'lan') {
        if (
          host === 'localhost' ||
          host.endsWith('.local') ||
          host.startsWith('192.168.') ||
          host.startsWith('10.') ||
          host.startsWith('127.')
        ) {
          matchedRule = rule;
          break;
        }
      }
      if (rule.type === 'GEOIP' && val === 'cn') {
        const isCnLike =
          host.endsWith('.cn') ||
          KNOWN_CN_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
        if (isCnLike) {
          matchedRule = {
            ...rule,
            policy:
              profile.general.geoipMode === 'all-cn' ? '🇨🇳 回国专线' : rule.policy,
          };
          break;
        }
      }
      if (rule.type === 'FINAL') {
        matchedRule = rule;
        break;
      }
    }
  }

  const topPolicy = matchedRule ? matchedRule.policy : 'DIRECT';
  const chain: string[] = [topPolicy];

  // Resolve 1-2 hops inside Proxy Group
  let current = topPolicy;
  for (let i = 0; i < 3; i++) {
    const grp = profile.proxyGroups.find((g) => g.enabled && g.name === current);
    if (!grp || grp.proxies.length === 0) break;
    const nextHop = grp.proxies[0];
    chain.push(nextHop);
    current = nextHop;
  }

  let explanation = '';
  if (!matchedRule) {
    explanation = `未命中任何启用规则，默认按 DIRECT 放行。`;
  } else if (matchedRule.type === 'FINAL') {
    explanation = `未命中前置精确规则，回落至 FINAL 兜底策略（${topPolicy}），海外访问保持本地直连高速通道。`;
  } else {
    explanation = `自上而下优先命中规则「${matchedRule.type},${matchedRule.value}」，交由策略「${topPolicy}」处理。${
      matchedRule.note ? `（${matchedRule.note}）` : ''
    }`;
  }

  return {
    input: rawInput,
    normalizedHost: host,
    matchedRule,
    resolvedPolicy: current,
    policyChain: chain,
    explanation,
  };
}
