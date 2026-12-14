---
title: "Zilliz Skill | BYOC"
slug: /zilliz-skill
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Skills は、Zilliz Cloud を扱うための特化機能を Claude Code に提供する再利用可能なスキルモジュールです。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-skill
sidebar_label: "Zilliz Skill"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-skill/source.md"

---

# Zilliz Skill

Zilliz Skills は、Zilliz Cloud を扱うための特化機能を Claude Code に提供する再利用可能なスキルモジュールです。

## Zilliz Skills とは？\{#what-are-zilliz-skills}

Skills は、Claude Code の機能を拡張するモジュール型の機能です。[Zilliz Skills repository](https://github.com/zilliztech/zilliz-skill) には、一般的な Zilliz Cloud 操作向けの事前構築済みスキルが含まれています。

## セットアップ\{#setup}

以下のコマンドを実行して Zilliz skill をインストールします。Node.js がインストールされていることを確認してください。

```bash
npx skills add zilliztech/zilliz-skill
```

このコマンドは、対象ツールの選択とインストール範囲の決定をガイドします。

## 利用可能な Skills\{#available-skills}

| 領域 | できること |
| --- | --- |
| クラスター | 作成、削除、一時停止、再開、変更 |
| コレクション | Create with custom スキーマ, load, release, rename, drop |
| ベクトル | search、query、insert、upsert、delete、hybrid search |
| インデックス | 作成（AUTOINDEX）、一覧表示、詳細表示、drop |
| データベース | 作成、一覧表示、詳細表示、drop |
| Users & Roles | RBAC セットアップ、権限管理 |
| Backups | 作成、restore、export、ポリシー管理 |
| Import | S3/GCS/Azure Blob Storage からのバルクデータ import |
| Partitions | 作成、load、release、管理 |
| Monitoring | クラスター status, コレクション stats, load states |
| Projects | project と region の管理 |
| Billing | 使用量クエリ、請求書 |

## 使用方法\{#how-to-use}

Skills は、次のように適切な自然言語プロンプトで呼び出されます。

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
