---
title: "Zilliz Claude Code Plugin の機能 | BYOC"
slug: /zilliz-plugin-capabilities
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Plugin は、自然言語を使用して Zilliz Cloud リソースを管理するためのさまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を確認できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-capabilities
sidebar_label: "主な機能"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-capabilities/source.md"

---

# Zilliz Claude Code Plugin の機能

Zilliz Plugin は、自然言語を使用して Zilliz Cloud リソースを管理するためのさまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を確認できます。

## クラスター管理\{#cluster-management}

**実行できる操作:**

- Serverless または Dedicated クラスターを作成できます。

- クラスターを停止および再開できます。

- クラスターを削除できます。

- クラスター構成を変更できます。

- クラスターを一覧表示および詳細表示できます。

**自然言語の例:**

- "&lt;region&gt; に Serverless クラスターを作成してください"

- "開発用クラスターを停止してください"

- "すべてのクラスターを表示してください"

- "本番クラスターを再開してください"

**同等の CLI:**

```bash
zilliz cluster create --name my-cluster --type serverless --region <region>
zilliz cluster suspend --cluster-id <id>
zilliz cluster list
zilliz cluster resume --cluster-id <id>
```

## コレクション管理\{#collection-management}

**実行できる操作:**

- カスタムスキーマを使用してコレクションを作成できます。

- コレクションをロードおよびリリースできます。

- コレクションの名前を変更および削除できます。

- コレクションの統計情報を取得できます。

**自然言語の例:**

- "768 次元ベクトルを持つ products という名前のコレクションを作成してください"

- "user_embeddings コレクションをロードしてください"

- "コレクションの統計情報を表示してください"

**同等の CLI:**

```bash
zilliz collection create --name products --dimension 768
zilliz collection load --name user_embeddings
zilliz collection getstats --name products
```

## ベクトル操作\{#vector-operations}

**実行できる操作:**

- ベクトルを挿入できます。

- 類似ベクトルを検索できます。

- フィルターを使用してクエリを実行できます。

- ベクトルを削除できます。

- アップサート（挿入または更新）を実行できます。

**自然言語の例:**

- "products コレクションで類似する 10 件のアイテムを検索してください"

- "これらのベクトルをコレクションに挿入してください"

- "age > 25 のユーザーをクエリしてください"

- "id が [1,2,3] のベクトルを削除してください"

**同等の CLI:**

```bash
zilliz vector search --collection products --limit 10
zilliz vector query --collection users --filter "age > 25"
zilliz vector delete --collection products --ids 1,2,3
```

その他の機能については、[Zilliz CLI リファレンス](/reference/cli/cli/overview) のドキュメントを参照してください。
