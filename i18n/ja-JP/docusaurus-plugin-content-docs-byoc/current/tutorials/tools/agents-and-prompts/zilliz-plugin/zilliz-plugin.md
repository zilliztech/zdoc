---
title: "Zilliz Claude Code プラグイン | BYOC"
slug: /zilliz-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Claude Code 用の Zilliz Cloud プラグインは、Zilliz Cloud の操作を IDE に直接持ち込む自然言語インターフェースです。CLI コマンドを覚えたり、Web コンソールに切り替えたりする代わりに、実現したいことを自然な言葉で説明するだけで、プラグインが処理します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin
sidebar_label: "Claude Code プラグイン"
sidebar_position: 11
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin/source.md"

---

import DocCardList from '@theme/DocCardList';

# Zilliz Claude Code プラグイン

Claude Code 用の Zilliz Cloud プラグインは、Zilliz Cloud の操作を IDE に直接持ち込む自然言語インターフェースです。CLI コマンドを覚えたり、Web コンソールに切り替えたりする代わりに、実現したいことを自然な言葉で説明するだけで、プラグインが処理します。

## Zilliz プラグインとは？\{#what-is-the-zilliz-plugin}

Zilliz CLI を自然言語機能でラップし、会話形式のコマンドを通じて Zilliz Cloud リソースを管理できるようにする Claude Code プラグインです。

## 主な機能\{#key-features}

### 14 の機能領域\{#14-capability-areas}

- **クラスター**: クラスターの作成、削除、一時停止、再開、変更

- **コレクション**: カスタムスキーマでの作成、ロード、リリース、名前変更、削除

- **ベクトル**: ベクトルの検索、クエリ、挿入、アップサート、削除

- **インデックス**: インデックスの作成、一覧表示、詳細表示、削除

- **データベース**: データベースの作成、一覧表示、詳細表示、削除

- **ユーザーとロール**: RBAC の設定、権限管理

- **バックアップ**: 作成、復元、エクスポート、ポリシー管理

- **インポート**: クラウドストレージからの一括データインポート

- **パーティション**: パーティションの作成、ロード、リリース、管理

- **モニタリング**: クラスターのステータス、コレクションの統計

- **請求**: 請求の管理

- **ジョブ**: ジョブの管理

- **Project/Region**: プロジェクトとリージョンの設定

- **セットアップ**: 初期設定とクイックスタート

### 自然言語インターフェース\{#natural-language-interface}

```plaintext
You: "Create a serverless cluster in us-east-1 called my-vectors"
Plugin: Creates cluster with appropriate configuration

You: "Search for similar items in my product collection with filter age > 20"
Plugin: Executes vector search with filters
```

## 事前準備\{#prerequisites}

- Python 3.10 以降であること。

- Zilliz Cloud アカウントがあること。

- Claude Code IDE があること。

## 簡単な例\{#quick-example}

インストール後に、クイックスタートを実行します。

```plaintext
/zilliz:quickstart
```

次の手順を案内します。

1. CLI のインストール

1. 認証の設定

1. クラスターへの接続

1. 最初の操作

## 次のステップ\{#next-steps}

<DocCardList />
