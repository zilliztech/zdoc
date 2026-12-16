---
title: "Zilliz Claude Code Plugin の機能 | BYOC"
slug: /zilliz-plugin-capabilities
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Plugin は、自然言語を使用して Zilliz Cloud リソースを管理するための機能を、さまざまな領域で提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を紹介します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-capabilities
sidebar_label: "コア機能"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-capabilities/source.md"

---

# Zilliz Claude Code Plugin の機能

Zilliz Plugin は、自然言語を使用して Zilliz Cloud リソースを管理するための機能を、さまざまな領域で提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を紹介します。

## クラスター管理\{#cluster-management}

**できること:**

- Serverless または Dedicated クラスターの作成

- クラスターの一時停止と再開

- クラスターの削除

- クラスター構成の変更

- クラスターの一覧表示と詳細の取得

**自然言語の例:**

- 「&lt;region&gt; に Serverless クラスターを作成する」

- 「開発用クラスターを一時停止する」

- 「すべてのクラスターを表示する」

- 「本番クラスターを再開する」

**同等の CLI:**

```bash
zilliz cluster create --name my-cluster --type serverless --region <region>
zilliz cluster suspend --cluster-id <id>
zilliz cluster list
zilliz cluster resume --cluster-id <id>
```

## コレクション管理\{#collection-management}

**できること:**

- カスタムスキーマを使用したコレクションの作成

- コレクションのロードとリリース

- コレクションの名前変更と削除

- コレクションの統計情報の取得

**自然言語の例:**

- 「768 次元のベクトルを持つ products というコレクションを作成する」

- 「user_embeddings コレクションをロードする」

- 「コレクションの統計情報を表示する」

**同等の CLI:**

```bash
zilliz collection create --name products --dimension 768
zilliz collection load --name user_embeddings
zilliz collection getstats --name products
```

## ベクトル操作\{#vector-operations}

**できること:**

- ベクトルの挿入

- 類似ベクトルの検索

- フィルターを使用したクエリ

- ベクトルの削除

- Upsert（挿入または更新）

**自然言語の例:**

- 「products コレクション内で類似する 10 件のアイテムを検索する」

- 「これらのベクトルをコレクションに挿入する」

- 「age > 25 の users をクエリする」

- 「id が [1,2,3] のベクトルを削除する」

**同等の CLI:**

```bash
zilliz vector search --collection products --limit 10
zilliz vector query --collection users --filter "age > 25"
zilliz vector delete --collection products --ids 1,2,3
```

その他の機能については、[Zilliz CLI reference](/reference/cli/cli/overview) ドキュメントを参照してください。
