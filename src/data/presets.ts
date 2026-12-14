import {
  OverseasPresetId,
  SurgeHostEntry,
  SurgeModulePreset,
  SurgeProfile,
  SurgeProxyGroup,
  SurgeProxyNode,
  SurgeRewriteEntry,
  SurgeRuleItem,
} from '../types/surge';
import { getDefaultRemoteRuleSetsForPreset } from './remoteRulesets';

export interface PresetMeta {
  id: OverseasPresetId;
  title: string;
  shortTitle: string;
  audience: string;
  summary: string;
  finalPolicy: string;
}

export const OVERSEAS_PRESETS: PresetMeta[] = [
  {
    id: 'overseas-return',
    title: '海外回国影音加速',
    shortTitle: '回国影音',
    audience: '北美 · 欧洲 · 澳新 · 日韩华人/留学生',
    summary:
      '本地网络及海外应用全走 DIRECT 零延迟直连；网易云、QQ音乐、B站、爱奇艺等国内版权受限服务自动走回国节点，兼顾广告拦截。',
    finalPolicy: 'DIRECT',
  },
  {
    id: 'global-privacy',
    title: '海外纯净隐私与去广告',
    shortTitle: '隐私去广',
    audience: '全直连低功耗 · DoH 加密 DNS · 拦截追踪器',
    summary:
      '无需任何代理节点即可在 iOS 全局启用 Surge 6 加密 DNS (DoH)、系统级广告与追踪域名拦截，降低流量消耗并保护移动端隐私。',
    finalPolicy: 'DIRECT',
  },
  {
    id: 'ai-streaming',
    title: '海外 AI 与流媒体跨区解锁',
    shortTitle: 'AI 与流媒体',
    audience: '香港 · 欧洲 · 受限地区用户解锁 Claude / ChatGPT / US 流媒体',
    summary:
      '日常网页与国内应用直连，将 OpenAI、Anthropic Claude、Gemini 及指定海外流媒体精准分流至干净住宅/原生节点。',
    finalPolicy: 'DIRECT',
  },
  {
    id: 'travel-hybrid',
    title: '跨境差旅双模切换',
    shortTitle: '跨境双模',
    audience: '频繁往返海内外的商务与留学生群体',
    summary:
      '内置「海外直连」与「回国出境」双策略组，配合国内 DoH 与海外 DoH 分流，落地切换无需重新编辑配置文件。',
    finalPolicy: '🐟 漏网之鱼',
  },
];

const DEFAULT_SKIP_PROXY =
  '127.0.0.1, 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, 100.64.0.0/10, localhost, *.local, *.apple.com, *.icloud.com, *.mzstatic.com, captive.apple.com, sequoia.apple.com, seed-sequoia.siri.apple.com';

const DEFAULT_ALWAYS_REAL_IP =
  '*.msftconnecttest.com, *.msftncsi.com, *.srv.nintendo.net, *.stun.playstation.net, xbox.*.microsoft.com, *.xboxlive.com, *.battlenet.com.cn, *.wotgame.cn, *.stun.*.*';

const BASE_NODES: SurgeProxyNode[] = [
  {
    id: 'node-cn-sh',
    name: '🇨🇳 上海回国-Snell',
    protocol: 'snell',
    server: 'cn-sh.example.com',
    port: 14430,
    credential: 'replace-with-your-psk',
    version: 5,
    obfs: 'off',
    tfo: true,
    udpRelay: true,
    enabled: true,
  },
  {
    id: 'node-cn-gz',
    name: '🇨🇳 广州回国-Trojan',
    protocol: 'trojan',
    server: 'cn-gz.example.com',
    port: 443,
    credential: 'replace-with-password',
    sni: 'cn-gz.example.com',
    tls: true,
    udpRelay: true,
    tfo: false,
    enabled: true,
  },
  {
    id: 'node-us-la',
    name: '🇺🇸 美国住宅-Snell',
    protocol: 'snell',
    server: 'us-la.example.com',
    port: 24430,
    credential: 'replace-with-us-psk',
    version: 5,
    obfs: 'off',
    tfo: true,
    udpRelay: true,
    enabled: true,
  },
];

const BASE_HOSTS: SurgeHostEntry[] = [
  {
    id: 'host-cn-dns',
    pattern: '*.cn',
    value: 'server:https://dns.alidns.com/dns-query',
    note: '国内 .cn 域名通过阿里 DoH 就近解析，避免海外 DNS 绕远',
    enabled: true,
  },
  {
    id: 'host-qq-dns',
    pattern: '*.qq.com',
    value: 'server:https://doh.pub/dns-query',
    note: '微信与腾讯系域名直连解析，提升消息推送速度',
    enabled: true,
  },
  {
    id: 'host-apple',
    pattern: '*.icloud.com',
    value: 'server:system',
    note: 'Apple iCloud 保持系统原生 DNS',
    enabled: true,
  },
];

const BASE_REWRITES: SurgeRewriteEntry[] = [
  {
    id: 'rw-google-cn',
    pattern: '^https?://(www.)?g\\.cn',
    replacement: 'https://www.google.com',
    type: '302',
    note: 'g.cn 自动跳转至 google.com',
    enabled: true,
  },
  {
    id: 'rw-bili-ad',
    pattern: '^https://app\\.bilibili\\.com/x/v2/splash',
    replacement: '_',
    type: 'reject-200',
    note: '屏蔽 Bilibili 开屏广告请求',
    enabled: true,
  },
];

const BASE_MODULES: SurgeModulePreset[] = [
  {
    id: 'mod-netease',
    name: '网易云音乐海外版权解锁',
    description: '配合回国节点或解锁脚本恢复灰色歌单试听权限',
    url: 'https://raw.githubusercontent.com/Script-Hub-Org/Script-Hub/main/modules/netease.sgmodule',
    category: 'unlock',
    enabled: false,
  },
  {
    id: 'mod-bili-region',
    name: 'Bilibili 番剧与版权地区切换',
    description: '为海外用户定向转发 B 站番剧接口至大陆/港澳台节点',
    url: 'https://raw.githubusercontent.com/blackmatrix7/ios_rule_script/master/rewrite/Surge/BiliBili/BiliBili.sgmodule',
    category: 'unlock',
    enabled: true,
  },
  {
    id: 'mod-ad-httpdns',
    name: '拦截常见 App HTTPDNS 绕过',
    description: '阻止国内部分 App 通过 HTTPDNS 绕过 Surge 分流与去广告规则',
    url: 'https://ruleset.skk.moe/Modules/sukka_mitm_httpdns.sgmodule',
    category: 'adblock',
    enabled: true,
  },
  {
    id: 'mod-apple-relay',
    name: 'Apple 服务直连与私有中继兼容',
    description: '确保 iMessage、FaceTime 与 iCloud Private Relay 在海外网络下不冲突',
    url: 'https://ruleset.skk.moe/Modules/apple_services.sgmodule',
    category: 'privacy',
    enabled: true,
  },
];

const SHARED_ADBLOCK_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-ad-doubleclick',
    type: 'DOMAIN-SUFFIX',
    value: 'doubleclick.net',
    policy: '🛑 广告拦截',
    category: 'adblock',
    note: '常见第三方广告追踪域名',
    enabled: true,
  },
  {
    id: 'rule-ad-appmeasurement',
    type: 'DOMAIN-SUFFIX',
    value: 'app-measurement.com',
    policy: '🛑 广告拦截',
    category: 'adblock',
    note: '移动端行为遥测上报拦截',
    enabled: true,
  },
];

const CN_MUSIC_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-music-163',
    type: 'DOMAIN-SUFFIX',
    value: 'music.163.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: '网易云音乐版权接口',
    enabled: true,
  },
  {
    id: 'rule-music-126',
    type: 'DOMAIN-SUFFIX',
    value: 'music.126.net',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: '网易云音乐音频 CDN',
    enabled: true,
  },
  {
    id: 'rule-music-qq',
    type: 'DOMAIN-SUFFIX',
    value: 'y.qq.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: 'QQ 音乐主站与版权校验',
    enabled: true,
  },
  {
    id: 'rule-music-qq-stream',
    type: 'DOMAIN-SUFFIX',
    value: 'stream.qqmusic.qq.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: 'QQ 音乐音频流',
    enabled: true,
  },
  {
    id: 'rule-music-kugou',
    type: 'DOMAIN-SUFFIX',
    value: 'kugou.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: '酷狗音乐',
    enabled: true,
  },
  {
    id: 'rule-music-ximalaya',
    type: 'DOMAIN-SUFFIX',
    value: 'ximalaya.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-music',
    note: '喜马拉雅有声版权',
    enabled: true,
  },
];

const CN_VIDEO_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-vid-bili',
    type: 'DOMAIN-SUFFIX',
    value: 'bilibili.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: 'B站番剧与地区限制视频',
    enabled: true,
  },
  {
    id: 'rule-vid-biliapi',
    type: 'DOMAIN-SUFFIX',
    value: 'biliapi.net',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: 'B站移动端 API',
    enabled: true,
  },
  {
    id: 'rule-vid-iqiyi',
    type: 'DOMAIN-SUFFIX',
    value: 'iqiyi.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: '爱奇艺海外版权限制',
    enabled: true,
  },
  {
    id: 'rule-vid-qq',
    type: 'DOMAIN-SUFFIX',
    value: 'v.qq.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: '腾讯视频',
    enabled: true,
  },
  {
    id: 'rule-vid-youku',
    type: 'DOMAIN-SUFFIX',
    value: 'youku.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: '优酷视频',
    enabled: true,
  },
  {
    id: 'rule-vid-mgtv',
    type: 'DOMAIN-SUFFIX',
    value: 'mgtv.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: '芒果 TV',
    enabled: true,
  },
  {
    id: 'rule-vid-cctv',
    type: 'DOMAIN-SUFFIX',
    value: 'cctv.com',
    policy: '🇨🇳 回国专线',
    category: 'cn-video',
    note: '央视影音 / 体育赛事直播',
    enabled: true,
  },
];

const CN_SERVICE_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-srv-12306',
    type: 'DOMAIN-SUFFIX',
    value: '12306.cn',
    policy: '🇨🇳 回国专线',
    category: 'cn-services',
    note: '铁路 12306（部分海外 IP 会触发风控拦截）',
    enabled: true,
  },
  {
    id: 'rule-srv-wechat',
    type: 'DOMAIN-SUFFIX',
    value: 'weixin.qq.com',
    policy: 'DIRECT',
    category: 'cn-services',
    note: '微信聊天与基础服务建议保持直连，减少延迟',
    enabled: true,
  },
  {
    id: 'rule-srv-alipay',
    type: 'DOMAIN-SUFFIX',
    value: 'alipay.com',
    policy: 'DIRECT',
    category: 'cn-services',
    note: '支付宝常规支付保持直连',
    enabled: true,
  },
];

const AI_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-ai-openai',
    type: 'DOMAIN-SUFFIX',
    value: 'openai.com',
    policy: '🤖 AI 服务',
    category: 'ai',
    note: 'OpenAI API 与账号认证',
    enabled: true,
  },
  {
    id: 'rule-ai-chatgpt',
    type: 'DOMAIN-SUFFIX',
    value: 'chatgpt.com',
    policy: '🤖 AI 服务',
    category: 'ai',
    note: 'ChatGPT Web 与 App 接口',
    enabled: true,
  },
  {
    id: 'rule-ai-claude',
    type: 'DOMAIN-SUFFIX',
    value: 'claude.ai',
    policy: '🤖 AI 服务',
    category: 'ai',
    note: 'Anthropic Claude',
    enabled: true,
  },
  {
    id: 'rule-ai-anthropic',
    type: 'DOMAIN-SUFFIX',
    value: 'anthropic.com',
    policy: '🤖 AI 服务',
    category: 'ai',
    note: 'Anthropic API',
    enabled: true,
  },
  {
    id: 'rule-ai-gemini',
    type: 'DOMAIN-SUFFIX',
    value: 'gemini.google.com',
    policy: '🤖 AI 服务',
    category: 'ai',
    note: 'Google Gemini',
    enabled: true,
  },
];

const STREAMING_RULES: SurgeRuleItem[] = [
  {
    id: 'rule-str-netflix',
    type: 'DOMAIN-SUFFIX',
    value: 'netflix.com',
    policy: '🎬 流媒体解锁',
    category: 'streaming',
    note: 'Netflix 跨区片库分流',
    enabled: true,
  },
  {
    id: 'rule-str-disney',
    type: 'DOMAIN-SUFFIX',
    value: 'disneyplus.com',
    policy: '🎬 流媒体解锁',
    category: 'streaming',
    note: 'Disney+ 流媒体',
    enabled: true,
  },
  {
    id: 'rule-str-youtube',
    type: 'DOMAIN-SUFFIX',
    value: 'youtube.com',
    policy: 'DIRECT',
    category: 'streaming',
    note: 'YouTube 海外默认直连高速播放',
    enabled: true,
  },
];

const LAN_AND_FINAL_RULES = (finalPolicy: string, includeGeoIpCn: boolean): SurgeRuleItem[] => [
  {
    id: 'rule-lan',
    type: 'RULE-SET',
    value: 'LAN',
    policy: 'DIRECT',
    category: 'lan',
    note: '局域网与私有地址直连',
    enabled: true,
  },
  ...(includeGeoIpCn
    ? [
        {
          id: 'rule-geoip-cn',
          type: 'GEOIP' as const,
          value: 'CN',
          policy: '🇨🇳 回国专线',
          category: 'geoip' as const,
          note: '所有归属中国大陆的 IP 走回国专线',
          enabled: true,
        },
      ]
    : [
        {
          id: 'rule-geoip-cn-direct',
          type: 'GEOIP' as const,
          value: 'CN',
          policy: 'DIRECT',
          category: 'geoip' as const,
          note: '未命中音视频规则的普通国内 IP 保持直连',
          enabled: true,
        },
      ]),
  {
    id: 'rule-final',
    type: 'FINAL',
    value: '',
    policy: finalPolicy,
    options: ['dns-failed'],
    category: 'geoip',
    note: '海外用户默认直连，所有未匹配流量直出本地网络',
    enabled: true,
  },
];

export function createPresetProfile(presetId: OverseasPresetId): SurgeProfile {
  const now = new Date().toISOString().slice(0, 10);

  const commonGeneral = {
    loglevel: 'notify' as const,
    ipv6: true,
    ipv6Vif: 'auto' as const,
    dnsServer: '1.1.1.1, 8.8.8.8, 9.9.9.9, system',
    encryptedDnsServer: 'https://cloudflare-dns.com/dns-query, https://dns.google/dns-query',
    dnsFollowSystem: false,
    hijackDns: '8.8.8.8:53, 8.8.4.4:53, 1.1.1.1:53',
    skipProxy: DEFAULT_SKIP_PROXY,
    bypassTun: '192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12',
    alwaysRealIp: DEFAULT_ALWAYS_REAL_IP,
    internetTestUrl: 'http://cp.cloudflare.com/generate_204',
    proxyTestUrl: 'http://cp.cloudflare.com/generate_204',
    testTimeout: 3,
    udpPriority: true,
    allHybrid: false,
    wifiAssist: true,
    readEtcHosts: true,
    excludeSimpleHostnames: true,
    httpApiWebDashboard: true,
    compatibilityMode: 0 as const,
    cnDnsSplit: true,
    geoipMode: 'selective' as const,
  };

  if (presetId === 'global-privacy') {
    const groups: SurgeProxyGroup[] = [
      {
        id: 'grp-adblock',
        name: '🛑 广告拦截',
        type: 'select',
        proxies: ['REJECT', 'REJECT-TINYGIF', 'DIRECT'],
        enabled: true,
      },
      {
        id: 'grp-final',
        name: '🐟 漏网之鱼',
        type: 'select',
        proxies: ['DIRECT'],
        enabled: true,
      },
    ];
    return {
      id: `profile-${presetId}`,
      name: '海外纯净隐私与去广告',
      presetId,
      regionLabel: '全球直连 · DoH + 去广告',
      updatedAt: now,
      general: {
        ...commonGeneral,
        cnDnsSplit: false,
      },
      proxies: [],
      subscriptionUrl: '',
      proxyGroups: groups,
      ruleSetMirror: 'origin',
      remoteRuleSets: getDefaultRemoteRuleSetsForPreset('global-privacy'),
      rules: [
        ...SHARED_ADBLOCK_RULES,
        ...LAN_AND_FINAL_RULES('DIRECT', false),
      ],
      hosts: [BASE_HOSTS[2]],
      rewrites: [BASE_REWRITES[0]],
      modules: BASE_MODULES.map((m) => ({
        ...m,
        enabled: m.category === 'adblock' || m.category === 'privacy',
      })),
      mitm: {
        enabled: true,
        skipServerCertVerify: true,
        tcpConnection: true,
        h2: true,
        hostname: '*.google.com, *.apple.com',
      },
    };
  }

  if (presetId === 'ai-streaming') {
    const groups: SurgeProxyGroup[] = [
      {
        id: 'grp-ai',
        name: '🤖 AI 服务',
        type: 'select',
        proxies: ['🇺🇸 美国住宅-Snell', 'DIRECT'],
        enabled: true,
      },
      {
        id: 'grp-stream',
        name: '🎬 流媒体解锁',
        type: 'select',
        proxies: ['DIRECT', '🇺🇸 美国住宅-Snell'],
        enabled: true,
      },
      {
        id: 'grp-return',
        name: '🇨🇳 回国专线',
        type: 'select',
        proxies: ['DIRECT', '🇨🇳 上海回国-Snell', '🇨🇳 广州回国-Trojan'],
        enabled: true,
      },
      {
        id: 'grp-adblock',
        name: '🛑 广告拦截',
        type: 'select',
        proxies: ['REJECT', 'REJECT-TINYGIF', 'DIRECT'],
        enabled: true,
      },
    ];
    return {
      id: `profile-${presetId}`,
      name: '海外 AI 与流媒体跨区解锁',
      presetId,
      regionLabel: '香港 / 欧洲 / 受限区域适用',
      updatedAt: now,
      general: commonGeneral,
      proxies: BASE_NODES,
      subscriptionUrl: '',
      proxyGroups: groups,
      ruleSetMirror: 'origin',
      remoteRuleSets: getDefaultRemoteRuleSetsForPreset('ai-streaming'),
      rules: [
        ...SHARED_ADBLOCK_RULES,
        ...AI_RULES,
        ...STREAMING_RULES,
        ...CN_MUSIC_RULES.slice(0, 3),
        ...LAN_AND_FINAL_RULES('DIRECT', false),
      ],
      hosts: BASE_HOSTS,
      rewrites: BASE_REWRITES,
      modules: BASE_MODULES,
      mitm: {
        enabled: true,
        skipServerCertVerify: true,
        tcpConnection: true,
        h2: true,
        hostname: 'app.bilibili.com, api.bilibili.com',
      },
    };
  }

  if (presetId === 'travel-hybrid') {
    const groups: SurgeProxyGroup[] = [
      {
        id: 'grp-final',
        name: '🐟 漏网之鱼',
        type: 'select',
        proxies: ['DIRECT', '🇺🇸 美国住宅-Snell', '🇨🇳 自动测速-回国'],
        enabled: true,
      },
      {
        id: 'grp-return',
        name: '🇨🇳 回国专线',
        type: 'select',
        proxies: ['🇨🇳 自动测速-回国', '🇨🇳 上海回国-Snell', '🇨🇳 广州回国-Trojan', 'DIRECT'],
        enabled: true,
      },
      {
        id: 'grp-return-auto',
        name: '🇨🇳 自动测速-回国',
        type: 'url-test',
        proxies: ['🇨🇳 上海回国-Snell', '🇨🇳 广州回国-Trojan'],
        testUrl: 'http://connectivitycheck.platform.hicloud.com/generate_204',
        interval: 600,
        tolerance: 80,
        enabled: true,
      },
      {
        id: 'grp-ai',
        name: '🤖 AI 服务',
        type: 'select',
        proxies: ['🇺🇸 美国住宅-Snell', 'DIRECT'],
        enabled: true,
      },
      {
        id: 'grp-adblock',
        name: '🛑 广告拦截',
        type: 'select',
        proxies: ['REJECT', 'REJECT-TINYGIF', 'DIRECT'],
        enabled: true,
      },
    ];
    return {
      id: `profile-${presetId}`,
      name: '跨境差旅双模切换',
      presetId,
      regionLabel: '海外直连 / 回国出境双切',
      updatedAt: now,
      general: {
        ...commonGeneral,
        allHybrid: true,
      },
      proxies: BASE_NODES,
      subscriptionUrl: '',
      proxyGroups: groups,
      ruleSetMirror: 'origin',
      remoteRuleSets: getDefaultRemoteRuleSetsForPreset('travel-hybrid'),
      rules: [
        ...SHARED_ADBLOCK_RULES,
        ...AI_RULES,
        ...CN_MUSIC_RULES,
        ...CN_VIDEO_RULES.slice(0, 4),
        ...CN_SERVICE_RULES,
        ...LAN_AND_FINAL_RULES('🐟 漏网之鱼', false),
      ],
      hosts: BASE_HOSTS,
      rewrites: BASE_REWRITES,
      modules: BASE_MODULES,
      mitm: {
        enabled: true,
        skipServerCertVerify: true,
        tcpConnection: true,
        h2: true,
        hostname: 'app.bilibili.com, api.bilibili.com',
      },
    };
  }

  // Default: 'overseas-return'
  const groups: SurgeProxyGroup[] = [
    {
      id: 'grp-return',
      name: '🇨🇳 回国专线',
      type: 'select',
      proxies: ['🇨🇳 自动测速-回国', '🇨🇳 上海回国-Snell', '🇨🇳 广州回国-Trojan', 'DIRECT'],
      enabled: true,
    },
    {
      id: 'grp-return-auto',
      name: '🇨🇳 自动测速-回国',
      type: 'url-test',
      proxies: ['🇨🇳 上海回国-Snell', '🇨🇳 广州回国-Trojan'],
      testUrl: 'http://connectivitycheck.platform.hicloud.com/generate_204',
      interval: 600,
      tolerance: 50,
      enabled: true,
    },
    {
      id: 'grp-ai',
      name: '🤖 AI 服务',
      type: 'select',
      proxies: ['DIRECT', '🇺🇸 美国住宅-Snell'],
      enabled: true,
    },
    {
      id: 'grp-adblock',
      name: '🛑 广告拦截',
      type: 'select',
      proxies: ['REJECT', 'REJECT-TINYGIF', 'DIRECT'],
      enabled: true,
    },
  ];

  return {
    id: `profile-${presetId}`,
    name: '海外回国影音加速',
    presetId: 'overseas-return',
    regionLabel: '北美 / 欧洲 / 澳新 / 日韩',
    updatedAt: now,
    general: commonGeneral,
    proxies: BASE_NODES,
    subscriptionUrl: '',
    proxyGroups: groups,
    ruleSetMirror: 'origin',
    remoteRuleSets: getDefaultRemoteRuleSetsForPreset('overseas-return'),
    rules: [
      ...SHARED_ADBLOCK_RULES,
      ...CN_MUSIC_RULES,
      ...CN_VIDEO_RULES,
      ...CN_SERVICE_RULES,
      ...AI_RULES.slice(0, 2),
      ...LAN_AND_FINAL_RULES('DIRECT', false),
    ],
    hosts: BASE_HOSTS,
    rewrites: BASE_REWRITES,
    modules: BASE_MODULES,
    mitm: {
      enabled: true,
      skipServerCertVerify: true,
      tcpConnection: true,
      h2: true,
      hostname: 'app.bilibili.com, api.bilibili.com, music.163.com',
    },
  };
}
