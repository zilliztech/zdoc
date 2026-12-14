---
title: "Zilliz Claude Code Plugin | BYOC"
slug: /zilliz-plugin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Claude Code 向けの Zilliz Cloud プラグインは、Zilliz Cloud の操作を IDE に直接もたらす自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したい内容を平易な言葉で記述すれば、プラグインがそれを処理します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin
sidebar_label: "Claude Code Plugin"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin/source.md"

---

import DocCardList from '@theme/DocCardList';

# Zilliz Claude Code Plugin

Claude Code 向けの Zilliz Cloud プラグインは、Zilliz Cloud の操作を IDE に直接もたらす自然言語インターフェースです。CLI コマンドを覚えたり Web コンソールに切り替えたりする代わりに、実行したい内容を平易な言葉で記述すると、プラグインがそれを処理します。

## Zilliz Plugin とは？\{#what-is-the-zilliz-plugin}

Zilliz CLI を自然言語機能でラップした Claude Code プラグインで、会話形式のコマンドを通じて Zilliz Cloud リソースを管理できます。

## 主な機能\{#key-features}

### 14 の機能領域\{#14-capability-areas}

- **クラスター**: クラスターの作成、削除、一時停止、再開、変更

- **コレクション**: カスタムスキーマでの作成、ロード、リリース、名前変更、削除

- **ベクトル**: ベクトルの検索、クエリ、挿入、アップサート、削除

- **インデックス**: インデックスの作成、一覧表示、詳細表示、削除

- **データベース**: データベースの作成、一覧表示、詳細表示、削除

- **Users & Roles**: RBAC の設定、権限管理

- **Backups**: 作成、復元、エクスポート、ポリシー管理

- **Import**: クラウドストレージからの一括データインポート

- **Partitions**: パーティションの作成、ロード、リリース、管理

- **Monitoring**: クラスターのステータス、コレクションの統計

- **Billing**: 課金管理

- **Jobs**: ジョブ管理

- **Project/Region**: プロジェクトとリージョンの設定

- **Setup**: 初期設定とクイックスタート

### 自然言語インターフェース\{#natural-language-interface}

```plaintext
You: "Create a serverless cluster in us-east-1 called my-vectors"
Plugin: Creates cluster with appropriate configuration

You: "Search for similar items in my product collection with filter age > 20"
Plugin: Executes vector search with filters
```

## 事前準備\{#prerequisites}

- Python 3.10 以降

- Zilliz Cloud アカウント

- Claude Code IDE

## 簡単な例\{#quick-example}

インストール後、クイックスタートを実行します：

```plaintext
/zilliz:quickstart
```

このクイックスタートでは、次の内容を順に案内します：

1. CLI のインストール

1. 認証の設定

1. クラスターへの接続

1. 最初の操作

## 次のステップ\{#next-steps}

<DocCardList />
