---
title: "Zilliz Skill | Cloud"
slug: /zilliz-skill
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Skills は、Zilliz Cloud を操作するための特化した機能を Claude Code に提供する、再利用可能なスキルモジュールです。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-skill
sidebar_label: "Zilliz Skill"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-skill/source.md"

---

# Zilliz Skill

Zilliz Skills は、Zilliz Cloud を操作するための特化した機能を Claude Code に提供する、再利用可能なスキルモジュールです。

## Zilliz Skills とは？\{#what-are-zilliz-skills}

スキルは、Claude Code の機能を拡張するモジュール型の機能です。[Zilliz Skills リポジトリ](https://github.com/zilliztech/zilliz-skill) には、一般的な Zilliz Cloud 操作向けの事前構築済みスキルが含まれています。

## セットアップ\{#setup}

以下のコマンドを実行して Zilliz スキルをインストールします。Node.js がインストールされていることを確認してください。

```bash
npx skills add zilliztech/zilliz-skill
```

このコマンドは、対象ツールの選択とインストール範囲の決定を案内します。

## 利用可能なスキル\{#available-skills}

| 領域 | 実行できる操作 |
| --- | --- |
| クラスター | 作成、削除、一時停止、再開、変更 |
| コレクション | カスタムスキーマを使用した作成、ロード、リリース、名前変更、削除 |
| ベクトル | 検索、クエリ、挿入、upsert、削除、ハイブリッド検索 |
| インデックス | 作成（AUTOINDEX）、一覧表示、詳細表示、削除 |
| データベース | 作成、一覧表示、詳細表示、削除 |
| ユーザーとロール | RBAC の設定、権限の管理 |
| バックアップ | 作成、復元、エクスポート、ポリシー管理 |
| インポート | S3/GCS/Azure Blob Storage からの一括データインポート |
| パーティション | 作成、ロード、リリース、管理 |
| モニタリング | クラスターのステータス、コレクションの統計、ロード状態 |
| プロジェクト | プロジェクトとリージョンの管理 |
| 請求 | 使用量の照会、請求書 |

## 使用方法\{#how-to-use}

スキルは、次のように適切な自然言語プロンプトで呼び出します。

```plaintext
"Create a serverless cluster in <region> and set up a collection with 768-dimension vectors"
"Search for similar items in my product collection with filter age > 20"
"Show me the status of all my clusters and collections"
"Set up a daily backup policy for my production cluster with 7-day retention"
"Create a role with read-only access to the analytics collection"
```

## 次のステップ\{#next-steps}

- [Zilliz Plugin](./zilliz-plugin)

- [GitHub リポジトリ](https://github.com/zilliztech/zilliz-skill)
