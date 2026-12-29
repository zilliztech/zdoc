import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

export type DocsUiSite = 'en' | 'zh-CN';

export interface DocsUiText {
  common: {
    copy: string;
    copied: string;
    copyCode: string;
    copyCommand: string;
  };
  breadcrumbs: {
    ariaLabel: string;
    docsHome: string;
    releases: string;
    byoc: string;
    apiAndSdk: string;
    managedCloud: string;
    contactSales: string;
  };
  sidebar: {
    label: string;
    expand: string;
    section: string;
    numberedSection: (index: number) => string;
    documentationSections: string;
    documentationPages: string;
    releaseNotes: string;
    backTo: (label: string) => string;
  };
  navbar: {
    docs: string;
    search: string;
    moreActions: string;
    support: string;
    logIn: string;
    signUpFree: string;
    menu: string;
    /** Localized overrides for secondary navbar labels, keyed by the English
     * source label from the site profile's navigation.secondaryItems. Unmapped
     * labels render unchanged. */
    secondaryLabels: Record<string, string>;
  };
  chat: {
    title: string;
    clearConversation: string;
    close: string;
    thinking: string;
    searching: string;
    readingPage: string;
    phaseLabels: Record<string, string>;
    today: string;
    previousSevenDays: string;
    older: string;
    newChat: string;
    searchChats: string;
    noHistory: string;
    deleteChat: string;
    removeContext: string;
    placeholder: string;
    messageLabel: string;
    send: string;
    sendQuestion: string;
    sources: string;
    helpful: string;
    notHelpful: string;
    bottom: string;
    stop: string;
    stopResponse: string;
    panelLabel: string;
    /** Sits above the docked composer on the home page. */
    dockPrompt: string;
    askAi: string;
    askAiAboutCode: string;
    codeSnippet: string;
    defaultHistoryTitle: string;
    requestFailed: (status: number) => string;
    verificationFailed: string;
    unexpectedError: (message: string) => string;
    confidence: Record<'high' | 'medium' | 'low', string>;
    suggestions: {
      default: readonly string[];
      python: readonly string[];
      reference: readonly string[];
      byoc: readonly string[];
      docs: readonly string[];
    };
  };
  search: {
    placeholder: string;
    askAi: (query: string) => string;
    searching: string;
    noResults: (query: string) => string;
    popularPages: string;
    recent: string;
    clearAll: string;
    removeRecent: (query: string) => string;
    close: string;
    sections: Record<string, string>;
    popular: ReadonlyArray<{title: string; url: string; section: string}>;
  };
  notFound: {
    pageTitle: string;
    heading: string;
    assistantGreeting: string;
    fallbackSubtitle: string;
    /** Same line for the stacked layout, where the card is below, not beside. */
    fallbackSubtitleStacked: string;
    backToHome: string;
    thinking: string;
    suggestions: readonly string[];
  };
  copyPage: {
    copyPage: string;
    copyPageAsMarkdown: string;
    moreOptions: string;
    options: string;
    copying: string;
    copied: string;
    failed: string;
    viewSource: string;
    viewSourceDescription: string;
    openInChatGPT: string;
    openInClaude: string;
    askAboutPage: string;
    connectCursor: string;
    installCursorMcp: string;
    sourceNotFound: string;
    copyFailed: string;
    sourceUnavailable: string;
  };
  toc: {onThisPage: string};
  docFeedback: {
    question: string;
    helpful: string;
    notHelpful: string;
    thanks: string;
  };
  image: {preview: string; closePreview: string; loadFailed: string};
  carousel: {pause: string; play: string};
  docMeta: {versionInformation: string; minimumSdkVersion: string};
  releaseChannel: {
    /** Floating notice shown on NEXT-channel pages while the next deployment is open. */
    banner: string;
    /** Accessible label for the floating notice's close button. */
    dismiss: string;
  };
  machineTranslation: {
    /** Floating notice shown on machine-translated (ja-JP) pages; the contact
     * segment renders as the only link, while ask stays plain text directing
     * readers to the input box below the content. */
    prefix: string;
    ask: string;
    middle: string;
    contact: string;
    suffix: string;
    /** Accessible label for the floating notice's close button. */
    dismiss: string;
  };
  hero: {
    forHumans: string;
    forAgents: string;
    copyJson: string;
    goTo: (label: string) => string;
    dataCaption: string;
    codeCaption: string;
    examplesTitle: string;
    plansTitle: string;
  };
  featureNote: {regionAvailability: string; planAvailability: string};
}

const english: DocsUiText = {
  common: {
    copy: 'Copy',
    copied: 'Copied',
    copyCode: 'Copy code',
    copyCommand: 'Copy command',
  },
  breadcrumbs: {
    ariaLabel: 'Breadcrumb',
    docsHome: 'Docs Home',
    releases: 'Releases',
    byoc: 'Bring Your Own Cloud',
    apiAndSdk: 'API & SDK',
    managedCloud: 'Zilliz-Managed Cloud',
    contactSales: 'Contact Sales',
  },
  sidebar: {
    label: 'Sidebar',
    expand: 'Expand sidebar',
    section: 'Section',
    numberedSection: index => `Section ${index}`,
    documentationSections: 'Documentation sections',
    documentationPages: 'Documentation pages',
    releaseNotes: 'Release notes',
    backTo: label => `Back to ${label}`,
  },
  navbar: {
    docs: 'Docs',
    search: 'Search',
    moreActions: 'More actions',
    support: 'Support',
    logIn: 'Log In',
    signUpFree: 'Sign Up Free',
    menu: 'Menu',
    secondaryLabels: {},
  },
  chat: {
    title: 'Ask AI',
    clearConversation: 'Clear conversation',
    close: 'Close chat',
    thinking: 'Thinking',
    searching: 'Searching',
    readingPage: 'Reading page...',
    phaseLabels: {
      preparing: 'Preparing…',
      analyzing: 'Understanding your question…',
      retrieving: 'Checking documentation…',
      calculating: 'Calculating…',
      working: 'Working on your request…',
      generating: 'Preparing your answer…',
      answering: 'Answering…',
      waiting_for_input: 'Waiting for your confirmation…',
      completed: '', failed: '', cancelled: '',
    },
    today: 'Today',
    previousSevenDays: 'Previous 7 days',
    older: 'Older',
    newChat: 'New Chat',
    searchChats: 'Search chats...',
    noHistory: 'No chat history yet',
    deleteChat: 'Delete chat',
    removeContext: 'Remove context',
    placeholder: 'Ask a question...',
    messageLabel: 'Chat message',
    send: 'Send',
    sendQuestion: 'Send question',
    sources: 'Sources',
    helpful: 'Helpful',
    notHelpful: 'Not helpful',
    bottom: 'Bottom',
    stop: 'Stop',
    stopResponse: 'Stop response',
    panelLabel: 'Zilliz Copilot',
    dockPrompt: "Can't find what you're looking for? Ask AI now",
    askAi: 'Ask AI',
    askAiAboutCode: 'Ask AI about this code',
    codeSnippet: 'Code snippet',
    defaultHistoryTitle: 'New chat',
    requestFailed: status => `Request failed (${status})`,
    verificationFailed: 'Chat verification failed. Please try again.',
    unexpectedError: message => `Something went wrong: ${message}`,
    confidence: {
      high: 'High confidence — answer directly supported by documentation',
      medium: 'Medium confidence — partially supported by documentation',
      low: 'Low confidence — limited documentation available',
    },
    suggestions: {
      default: [
        'How do I get started with Zilliz Cloud?',
        'What are the API rate limits?',
        'Show me integration examples',
        'How to handle authentication?',
      ],
      python: [
        'Show me a PyMilvus insert example',
        'How do I search with filters?',
        'How do I create a collection with dynamic schema?',
        'What index types are available?',
      ],
      reference: [
        'Show me a code example for this API',
        'What are the required parameters?',
        'How do I handle errors?',
        'What are the rate limits for this endpoint?',
      ],
      byoc: [
        'How do I deploy BYOC on AWS?',
        'What are the networking requirements?',
        'How do I configure private endpoints?',
        'Compare BYOC vs. Serverless',
      ],
      docs: [
        'Help me design a schema for my use case',
        'What cluster size do I need?',
        'Show me a vector search example',
        'How do I optimize search performance?',
      ],
    },
  },
  search: {
    placeholder: 'Search documentation...',
    askAi: query => `Ask AI: “${query}”`,
    searching: 'Searching...',
    noResults: query => `No results found for “${query}”`,
    popularPages: 'Popular pages',
    recent: 'Recent',
    clearAll: 'Clear all',
    removeRecent: query => `Remove ${query}`,
    close: 'Close search',
    sections: {Docs: 'Docs', Reference: 'Reference', Results: 'Results'},
    popular: [
      {title: 'Getting Started', url: '/docs/create-cluster', section: 'Docs'},
      {title: 'API Reference', url: '/reference/restful', section: 'Reference'},
      {title: 'Python SDK', url: '/reference/python', section: 'Reference'},
      {title: 'Search Guide', url: '/docs/single-vector-search', section: 'Docs'},
    ],
  },
  notFound: {
    pageTitle: 'Page Not Found',
    heading: 'Page not found',
    assistantGreeting: 'What can I help you find?',
    fallbackSubtitle:
      "This page doesn't exist or has been moved. Ask AI on the right can help you find what you're after, or head back home.",
    fallbackSubtitleStacked:
      "This page doesn't exist or has been moved. Ask AI below can help you find what you're after, or head back home.",
    backToHome: 'Back to home',
    thinking: 'thinking...',
    suggestions: [
      'How do I get started with Zilliz Cloud?',
      'Search the documentation',
      'Show me the API reference',
    ],
  },
  copyPage: {
    copyPage: 'Copy page',
    copyPageAsMarkdown: 'Copy page as Markdown for LLMs',
    moreOptions: 'More copy options',
    options: 'Copy page options',
    copying: 'Copying…',
    copied: 'Copied!',
    failed: 'Failed',
    viewSource: 'View source',
    viewSourceDescription: 'Open raw Markdown in a new tab',
    openInChatGPT: 'Open in ChatGPT',
    openInClaude: 'Open in Claude',
    askAboutPage: 'Ask questions about this page',
    connectCursor: 'Connect to Cursor',
    installCursorMcp: 'Install the MCP server in Cursor',
    sourceNotFound: 'Source not found',
    copyFailed: 'Failed to copy. Please try again.',
    sourceUnavailable: 'Source view is unavailable for this page.',
  },
  toc: {onThisPage: 'On this page'},
  docFeedback: {
    question: 'Was this page helpful?',
    helpful: 'Helpful',
    notHelpful: 'Not helpful',
    thanks: 'Thanks for your feedback!',
  },
  image: {preview: 'Image preview', closePreview: 'Close image preview', loadFailed: 'Failed to load image'},
  carousel: {pause: 'Pause slideshow', play: 'Play slideshow'},
  docMeta: {versionInformation: 'Version information', minimumSdkVersion: 'Minimum SDK version'},
  releaseChannel: {
    banner:
      'The feature documented on this page has not been released yet. Content may change before general availability.',
    dismiss: 'Dismiss the unreleased-feature notice',
  },
  machineTranslation: {
    prefix: 'This page is machine translated. If anything looks off, ',
    ask: 'type your question in the box below',
    middle: ' or ',
    contact: 'contact support',
    suffix: '.',
    dismiss: 'Dismiss the machine-translation notice',
  },
  hero: {
    forHumans: 'For humans',
    forAgents: 'For agents',
    copyJson: 'Copy JSON',
    goTo: label => `Go to ${label}`,
    dataCaption: 'Data',
    codeCaption: 'Query',
    examplesTitle: 'See it in code',
    plansTitle: 'Choose how to deploy',
  },
  featureNote: {regionAvailability: 'Region availability', planAvailability: 'Plan availability'},
};

const chinese: DocsUiText = {
  common: {
    copy: '复制',
    copied: '已复制',
    copyCode: '复制代码',
    copyCommand: '复制命令',
  },
  breadcrumbs: {
    ariaLabel: '面包屑导航',
    docsHome: '文档首页',
    releases: '版本文档',
    byoc: 'BYOC 开发指南',
    apiAndSdk: 'API 与 SDK',
    managedCloud: 'Cloud 开发指南',
    contactSales: '联系销售',
  },
  sidebar: {
    label: '侧边栏',
    expand: '展开侧边栏',
    section: '文档栏目',
    numberedSection: index => `文档栏目 ${index}`,
    documentationSections: '文档栏目',
    documentationPages: '文档页面',
    releaseNotes: '版本说明',
    backTo: label => `返回${label}`,
  },
  navbar: {
    docs: '文档',
    search: '搜索',
    moreActions: '更多操作',
    support: '支持',
    logIn: '登录',
    signUpFree: '免费注册',
    menu: '菜单',
    secondaryLabels: {},
  },
  chat: {
    title: 'Ask AI',
    clearConversation: '清空对话',
    close: '关闭对话',
    thinking: '思考中',
    searching: '搜索中',
    readingPage: '正在读取页面...',
    phaseLabels: {
      preparing: '准备中…',
      analyzing: '正在理解你的问题…',
      retrieving: '正在查阅资料…',
      calculating: '正在计算…',
      working: '正在处理你的问题…',
      generating: '正在组织回答…',
      answering: '正在回答…',
      waiting_for_input: '等待你的确认…',
      completed: '', failed: '', cancelled: '',
    },
    today: '今天',
    previousSevenDays: '过去 7 天',
    older: '更早',
    newChat: '新建对话',
    searchChats: '搜索历史对话...',
    noHistory: '暂无历史对话',
    deleteChat: '删除对话',
    removeContext: '移除上下文',
    placeholder: '请输入问题...',
    messageLabel: '对话消息',
    send: '发送',
    sendQuestion: '发送问题',
    sources: '参考来源',
    helpful: '有帮助',
    notHelpful: '没有帮助',
    bottom: '回到底部',
    stop: '停止',
    stopResponse: '停止生成',
    panelLabel: 'Zilliz AI 助手',
    dockPrompt: '没有找到你要的内容？立即 Ask AI',
    askAi: 'Ask AI',
    askAiAboutCode: '向 Ask AI 询问这段代码',
    codeSnippet: '代码片段',
    defaultHistoryTitle: '新对话',
    requestFailed: status => `请求失败（状态码 ${status}）`,
    verificationFailed: '人机验证失败，请重试。',
    unexpectedError: message => `请求出错：${message}`,
    confidence: {
      high: '高置信度：回答有文档直接支持',
      medium: '中等置信度：回答有部分文档支持',
      low: '低置信度：可用文档依据有限',
    },
    suggestions: {
      default: [
        '如何开始使用 Zilliz Cloud？',
        'API 有哪些速率限制？',
        '给我一些集成示例',
        '如何处理身份验证？',
      ],
      python: [
        '给我一个 PyMilvus 数据插入示例',
        '如何使用过滤条件搜索？',
        '如何创建启用动态字段的集合？',
        '支持哪些索引类型？',
      ],
      reference: [
        '给我一个此 API 的代码示例',
        '哪些参数是必填的？',
        '如何处理错误？',
        '此接口有哪些速率限制？',
      ],
      byoc: [
        '如何在 AWS 上部署 BYOC？',
        '有哪些网络要求？',
        '如何配置私有端点？',
        '比较 BYOC 与 Serverless',
      ],
      docs: [
        '帮我为当前场景设计数据模型',
        '我需要多大规格的集群？',
        '给我一个向量搜索示例',
        '如何优化搜索性能？',
      ],
    },
  },
  search: {
    placeholder: '搜索文档...',
    askAi: query => `Ask AI：“${query}”`,
    searching: '正在搜索...',
    noResults: query => `未找到与“${query}”相关的结果`,
    popularPages: '热门页面',
    recent: '最近搜索',
    clearAll: '全部清除',
    removeRecent: query => `移除搜索记录：${query}`,
    close: '关闭搜索',
    sections: {Docs: '开发指南', Reference: 'API 与 SDK', Results: '搜索结果'},
    popular: [
      {title: '快速开始', url: '/docs/quick-start', section: '开发指南'},
      {title: 'RESTful API 参考', url: '/reference/restful', section: 'API 与 SDK'},
      {title: 'Python SDK 参考', url: '/reference/python', section: 'API 与 SDK'},
      {title: '向量搜索指南', url: '/docs/single-vector-search', section: '开发指南'},
    ],
  },
  notFound: {
    pageTitle: '找不到页面',
    heading: '找不到页面',
    assistantGreeting: '需要我帮你找什么？',
    fallbackSubtitle: '该页面不存在或已被移动。可以让右侧的 Ask AI 帮你找到需要的内容，或返回首页。',
    fallbackSubtitleStacked: '该页面不存在或已被移动。可以让下方的 Ask AI 帮你找到需要的内容，或返回首页。',
    backToHome: '返回首页',
    thinking: '思考中...',
    suggestions: [
      '如何开始使用 Zilliz Cloud？',
      '搜索文档',
      '查看 API 参考',
    ],
  },
  copyPage: {
    copyPage: '复制页面',
    copyPageAsMarkdown: '以 Markdown 格式复制页面，供大模型使用',
    moreOptions: '更多复制选项',
    options: '复制页面选项',
    copying: '正在复制…',
    copied: '已复制！',
    failed: '复制失败',
    viewSource: '查看源文件',
    viewSourceDescription: '在新标签页中打开原始 Markdown',
    openInChatGPT: '在 ChatGPT 中打开',
    openInClaude: '在 Claude 中打开',
    askAboutPage: '围绕此页面内容提问',
    connectCursor: '连接到 Cursor',
    installCursorMcp: '在 Cursor 中安装 MCP 服务',
    sourceNotFound: '未找到页面源文件',
    copyFailed: '复制失败，请重试。',
    sourceUnavailable: '此页面暂不支持查看源文件。',
  },
  toc: {onThisPage: '本页内容'},
  docFeedback: {
    question: '本页内容对您有帮助吗？',
    helpful: '有帮助',
    notHelpful: '没有帮助',
    thanks: '感谢您的反馈！',
  },
  image: {preview: '图片预览', closePreview: '关闭图片预览', loadFailed: '图片加载失败'},
  carousel: {pause: '暂停轮播', play: '播放轮播'},
  docMeta: {versionInformation: '版本信息', minimumSdkVersion: '最低 SDK 版本'},
  releaseChannel: {
    banner: '本页文档对应的功能尚未正式上线，正式发布前内容可能调整。',
    dismiss: '关闭未上线功能提示',
  },
  machineTranslation: {
    prefix: '本页面内容为机器翻译。如有疑问，可在下方',
    ask: '输入框',
    middle: '中输入疑问进行确认，或',
    contact: '联系我们',
    suffix: '。',
    dismiss: '关闭机器翻译提示',
  },
  hero: {
    forHumans: '开发者使用',
    forAgents: 'AI Agent 使用',
    copyJson: '复制 JSON',
    goTo: label => `前往${label}`,
    dataCaption: '数据',
    codeCaption: '查询',
    examplesTitle: '看看代码怎么写',
    plansTitle: '选择部署方式',
  },
  featureNote: {regionAvailability: '区域可用性', planAvailability: '套餐可用性'},
};

// Japanese is served by the English site's ja-JP locale (docusaurus-i18n), so it
// is selected by locale, not by site profile.
const japanese: DocsUiText = {
  common: {
    copy: 'コピー',
    copied: 'コピーしました',
    copyCode: 'コードをコピー',
    copyCommand: 'コマンドをコピー',
  },
  breadcrumbs: {
    ariaLabel: 'パンくずリスト',
    docsHome: 'ドキュメントホーム',
    releases: 'リリースノート',
    byoc: 'BYOC',
    apiAndSdk: 'API & SDK',
    managedCloud: 'マネージド Cloud',
    contactSales: 'お問い合わせ',
  },
  sidebar: {
    label: 'サイドバー',
    expand: 'サイドバーを展開',
    section: 'セクション',
    numberedSection: index => `セクション ${index}`,
    documentationSections: 'ドキュメントセクション',
    documentationPages: 'ドキュメントページ',
    releaseNotes: 'リリースノート',
    backTo: label => `${label} に戻る`,
  },
  navbar: {
    docs: 'ドキュメント',
    search: '検索',
    moreActions: 'その他の操作',
    support: 'サポート',
    logIn: 'ログイン',
    signUpFree: '無料で登録',
    menu: 'メニュー',
    secondaryLabels: {
      'Zilliz-Managed Cloud': 'マネージド Cloud',
      'Bring Your Own Cloud': 'BYOC',
      Releases: 'リリースノート',
    },
  },
  chat: {
    title: 'Ask AI',
    clearConversation: '会話をクリア',
    close: 'チャットを閉じる',
    thinking: '考え中',
    searching: '検索中',
    readingPage: 'ページを読み込み中...',
    phaseLabels: {
      preparing: '準備中…',
      analyzing: '質問を確認しています…',
      retrieving: 'ドキュメントを確認しています…',
      calculating: '計算中…',
      working: 'リクエストを処理しています…',
      generating: '回答を準備しています…',
      answering: '回答中…',
      waiting_for_input: '確認を待っています…',
      completed: '', failed: '', cancelled: '',
    },
    today: '今日',
    previousSevenDays: '過去 7 日間',
    older: 'それ以前',
    newChat: '新規チャット',
    searchChats: 'チャットを検索...',
    noHistory: 'チャット履歴はまだありません',
    deleteChat: 'チャットを削除',
    removeContext: 'コンテキストを削除',
    placeholder: '質問を入力...',
    messageLabel: 'チャットメッセージ',
    send: '送信',
    sendQuestion: '質問を送信',
    sources: '参照ソース',
    helpful: '役に立った',
    notHelpful: '役に立たなかった',
    bottom: 'ページ下部へ',
    stop: '停止',
    stopResponse: '生成を停止',
    panelLabel: 'Zilliz Copilot',
    dockPrompt: 'お探しの情報が見つかりませんか？今すぐ Ask AI に質問',
    askAi: 'Ask AI',
    askAiAboutCode: 'このコードについて Ask AI に質問',
    codeSnippet: 'コードスニペット',
    defaultHistoryTitle: '新規チャット',
    requestFailed: status => `リクエストに失敗しました (${status})`,
    verificationFailed: '認証に失敗しました。もう一度お試しください。',
    unexpectedError: message => `エラーが発生しました: ${message}`,
    confidence: {
      high: '高信頼度 — 回答はドキュメントで直接裏付けられています',
      medium: '中信頼度 — 回答はドキュメントで部分的に裏付けられています',
      low: '低信頼度 — 参照できるドキュメントが限られています',
    },
    suggestions: {
      default: [
        'Zilliz Cloud の使い始め方を教えて',
        'API のレート制限は？',
        '統合例を見せて',
        '認証はどう扱うの？',
      ],
      python: [
        'PyMilvus の挿入例を見せて',
        'フィルターを使った検索方法は？',
        '動的スキーマでコレクションを作成するには？',
        '利用できるインデックスタイプは？',
      ],
      reference: [
        'この API のコード例を見せて',
        '必須パラメータは？',
        'エラー処理はどうするの？',
        'このエンドポイントのレート制限は？',
      ],
      byoc: [
        'AWS に BYOC をデプロイする方法は？',
        'ネットワーク要件は？',
        'プライベートエンドポイントの設定方法は？',
        'BYOC と Serverless の比較',
      ],
      docs: [
        'ユースケースに合うスキーマ設計を手伝って',
        'どのサイズのクラスターが必要？',
        'ベクトル検索の例を見せて',
        '検索パフォーマンスを最適化するには？',
      ],
    },
  },
  search: {
    placeholder: 'ドキュメントを検索...',
    askAi: query => `Ask AI：「${query}」`,
    searching: '検索中...',
    noResults: query => `「${query}」に関する結果は見つかりませんでした`,
    popularPages: '人気のページ',
    recent: '最近の検索',
    clearAll: 'すべて削除',
    removeRecent: query => `${query} を削除`,
    close: '検索を閉じる',
    sections: {Docs: 'ドキュメント', Reference: 'リファレンス', Results: '検索結果'},
    popular: [
      {title: 'クラスターの作成', url: '/docs/create-cluster', section: 'Docs'},
      {title: 'API リファレンス', url: '/reference/restful', section: 'Reference'},
      {title: 'Python SDK', url: '/reference/python', section: 'Reference'},
      {title: '検索ガイド', url: '/docs/single-vector-search', section: 'Docs'},
    ],
  },
  notFound: {
    pageTitle: 'ページが見つかりません',
    heading: 'ページが見つかりませんでした',
    assistantGreeting: '何をお探しですか？',
    fallbackSubtitle: 'このページは存在しないか、移動されました。右側の Ask AI に聞くか、ホームに戻ってください。',
    fallbackSubtitleStacked: 'このページは存在しないか、移動されました。下の Ask AI に聞くか、ホームに戻ってください。',
    backToHome: 'ホームに戻る',
    thinking: '考え中...',
    suggestions: [
      'Zilliz Cloud の使い始め方を教えて',
      'ドキュメントを検索',
      'API リファレンスを見る',
    ],
  },
  copyPage: {
    copyPage: 'ページをコピー',
    copyPageAsMarkdown: 'LLM 向けに Markdown でコピー',
    moreOptions: 'その他のコピー オプション',
    options: 'ページコピーのオプション',
    copying: 'コピー中…',
    copied: 'コピーしました！',
    failed: '失敗',
    viewSource: 'ソースを表示',
    viewSourceDescription: '元の Markdown を新しいタブで開く',
    openInChatGPT: 'ChatGPT で開く',
    openInClaude: 'Claude で開く',
    askAboutPage: 'このページについて質問する',
    connectCursor: 'Cursor に接続',
    installCursorMcp: 'Cursor に MCP サーバーをインストール',
    sourceNotFound: 'ソースが見つかりません',
    copyFailed: 'コピーに失敗しました。もう一度お試しください。',
    sourceUnavailable: 'このページではソース表示を利用できません。',
  },
  toc: {onThisPage: 'このページの内容'},
  docFeedback: {
    question: 'このページは役に立ちましたか？',
    helpful: '役に立った',
    notHelpful: '役に立たなかった',
    thanks: 'フィードバックありがとうございます！',
  },
  image: {preview: '画像プレビュー', closePreview: '画像プレビューを閉じる', loadFailed: '画像を読み込めませんでした'},
  carousel: {pause: 'スライドショーを一時停止', play: 'スライドショーを再生'},
  docMeta: {versionInformation: 'バージョン情報', minimumSdkVersion: '最小 SDK バージョン'},
  releaseChannel: {
    banner: 'このページが説明する機能はまだ正式にリリースされていません。正式提供までに内容が変わる可能性があります。',
    dismiss: '未リリース機能の通知を閉じる',
  },
  machineTranslation: {
    prefix: 'このページの内容は機械翻訳です。正確性に不安がある場合は、',
    ask: '下の入力欄にご質問を入力して確認する',
    middle: 'か、',
    contact: 'サポート',
    suffix: 'にお問い合わせください。',
    dismiss: '機械翻訳の通知を閉じる',
  },
  hero: {
    forHumans: '人間向け',
    forAgents: 'AI エージェント向け',
    copyJson: 'JSON をコピー',
    goTo: label => `${label} へ移動`,
    dataCaption: 'データ',
    codeCaption: 'クエリ',
    examplesTitle: 'コードで見る',
    plansTitle: 'デプロイ方法を選ぶ',
  },
  featureNote: {regionAvailability: 'リージョンでの提供状況', planAvailability: 'プランでの提供状況'},
};

export function resolveDocsUiSite(site: unknown): DocsUiSite {
  return site === 'zh-CN' ? 'zh-CN' : 'en';
}

export function getDocsUiText(site: unknown, locale?: unknown): DocsUiText {
  // Only the English site serves the ja-JP locale, so Japanese is keyed on
  // locale while Chinese stays keyed on the site profile.
  if (locale === 'ja-JP') return japanese;
  return resolveDocsUiSite(site) === 'zh-CN' ? chinese : english;
}

export function useDocsUiText(): DocsUiText {
  const {siteConfig, i18n} = useDocusaurusContext();
  return getDocsUiText(siteConfig.customFields?.site, i18n.currentLocale);
}

export function localizeChatStatus(status: string | undefined, text: DocsUiText): string | undefined {
  if (!status) return status;
  if (Object.prototype.hasOwnProperty.call(text.chat.phaseLabels, status)) return text.chat.phaseLabels[status];
  if (text === english) return status;
  const normalized = status.trim().toLowerCase();
  if (/search|retriev|lookup|document/.test(normalized)) return text.chat.searching;
  if (/think|reason|analy|plan|process/.test(normalized)) return text.chat.thinking;
  return status;
}

export function localizeSearchSection(section: string | undefined, text: DocsUiText): string | undefined {
  if (!section) return undefined;
  return text.search.sections[section] ?? section;
}

export function localizeNavLabel(label: string | undefined, text: DocsUiText): string | undefined {
  if (!label) return label;
  return text.navbar.secondaryLabels[label] ?? label;
}
