export type SurgeSectionId =
  | 'general'
  | 'proxies'
  | 'groups'
  | 'rulesets'
  | 'rules'
  | 'modules'
  | 'simulator';

export type OverseasPresetId =
  | 'overseas-return'
  | 'global-privacy'
  | 'ai-streaming'
  | 'travel-hybrid';

export type ProxyProtocol =
  | 'snell'
  | 'trojan'
  | 'ss'
  | 'vmess'
  | 'hysteria2'
  | 'tuic'
  | 'http'
  | 'socks5';

export interface SurgeProxyNode {
  id: string;
  name: string;
  protocol: ProxyProtocol;
  server: string;
  port: number;
  credential: string; // psk / password / uuid
  cipher?: string; // for ss / vmess
  version?: number; // for snell (4 or 5)
  sni?: string;
  tls?: boolean;
  skipCertVerify?: boolean;
  udpRelay?: boolean;
  tfo?: boolean;
  obfs?: string;
  rawLine?: string; // optional override if imported from raw config
  enabled: boolean;
}

export type ProxyGroupType =
  | 'select'
  | 'url-test'
  | 'fallback'
  | 'load-balance'
  | 'subnet';

export interface SurgeProxyGroup {
  id: string;
  name: string;
  type: ProxyGroupType;
  proxies: string[];
  policyPath?: string; // Subscription URL
  policyRegexFilter?: string;
  testUrl?: string;
  interval?: number;
  tolerance?: number;
  noAlert?: boolean;
  hidden?: boolean;
  includeAllProxies?: boolean;
  enabled: boolean;
}

export type RuleType =
  | 'DOMAIN'
  | 'DOMAIN-SUFFIX'
  | 'DOMAIN-KEYWORD'
  | 'IP-CIDR'
  | 'IP-CIDR6'
  | 'GEOIP'
  | 'RULE-SET'
  | 'USER-AGENT'
  | 'PROCESS-NAME'
  | 'FINAL';

export type RuleCategory =
  | 'cn-music'
  | 'cn-video'
  | 'cn-services'
  | 'ai'
  | 'streaming'
  | 'adblock'
  | 'lan'
  | 'geoip'
  | 'custom';

export interface SurgeRuleItem {
  id: string;
  type: RuleType;
  value: string;
  policy: string;
  options?: string[]; // e.g., ['no-resolve'] or ['dns-failed']
  category: RuleCategory;
  note?: string;
  enabled: boolean;
}

export interface SurgeHostEntry {
  id: string;
  pattern: string;
  value: string;
  note?: string;
  enabled: boolean;
}

export interface SurgeRewriteEntry {
  id: string;
  pattern: string;
  replacement: string;
  type: '302' | '307' | 'header' | 'reject' | 'reject-200' | 'reject-img';
  note?: string;
  enabled: boolean;
}

export interface SurgeModulePreset {
  id: string;
  name: string;
  description: string;
  url: string;
  category: 'adblock' | 'unlock' | 'privacy' | 'network';
  enabled: boolean;
}

export interface SurgeGeneralConfig {
  loglevel: 'notify' | 'info' | 'verbose' | 'warning';
  ipv6: boolean;
  ipv6Vif: 'auto' | 'always' | 'off';
  dnsServer: string;
  encryptedDnsServer: string;
  dnsFollowSystem: boolean;
  hijackDns: string;
  skipProxy: string;
  bypassTun: string;
  alwaysRealIp: string;
  internetTestUrl: string;
  proxyTestUrl: string;
  testTimeout: number;
  udpPriority: boolean;
  allHybrid: boolean;
  wifiAssist: boolean;
  readEtcHosts: boolean;
  excludeSimpleHostnames: boolean;
  httpApiWebDashboard: boolean;
  compatibilityMode: 0 | 1 | 2 | 3 | 4 | 5;
  cnDnsSplit: boolean; // Auto-route *.cn DNS via Alibaba DoH
  geoipMode: 'selective' | 'all-cn'; // Selective CN media vs all GEOIP,CN
}

export interface SurgeMitmConfig {
  enabled: boolean;
  skipServerCertVerify: boolean;
  tcpConnection: boolean;
  h2: boolean;
  hostname: string;
}

export type RuleSetKind = 'RULE-SET' | 'DOMAIN-SET';

export type RuleSetMirrorMode = 'origin' | 'jsdelivr';

export interface RemoteRuleSetItem {
  id: string;
  name: string;
  source: string; // e.g., 'Sukka', 'BlackMatrix7', 'Custom'
  category: 'adblock' | 'cn-media' | 'ai' | 'streaming' | 'apple-lan' | 'custom';
  kind: RuleSetKind;
  url: string;
  policy: string;
  updateInterval: number; // seconds, e.g. 86400
  noResolve?: boolean;
  extendedMatching?: boolean;
  placement: 'top' | 'after-custom';
  description?: string;
  enabled: boolean;
}

export interface SurgeProfile {
  id: string;
  name: string;
  presetId: OverseasPresetId;
  regionLabel: string;
  updatedAt: string;
  general: SurgeGeneralConfig;
  proxies: SurgeProxyNode[];
  subscriptionUrl: string; // Primary overseas/return airport subscription
  proxyGroups: SurgeProxyGroup[];
  ruleSetMirror?: RuleSetMirrorMode;
  remoteRuleSets: RemoteRuleSetItem[];
  rules: SurgeRuleItem[];
  hosts: SurgeHostEntry[];
  rewrites: SurgeRewriteEntry[];
  modules: SurgeModulePreset[];
  mitm: SurgeMitmConfig;
}

export interface RouteSimulationResult {
  input: string;
  normalizedHost: string;
  matchedRule: SurgeRuleItem | null;
  resolvedPolicy: string;
  policyChain: string[];
  explanation: string;
}
