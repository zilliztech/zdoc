---
title: "Zilliz Claude Code プラグインの機能 | Cloud"
slug: /zilliz-plugin-capabilities
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz プラグインは、自然言語を使用して Zilliz Cloud リソースを管理するための、さまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を確認できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-plugin-capabilities
sidebar_label: "主な機能"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-plugin-capabilities/source.md"

---

# Zilliz Claude Code プラグインの機能

Zilliz プラグインは、自然言語を使用して Zilliz Cloud リソースを管理するための、さまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能を確認できます。

## クラスター管理\{#cluster-management}

**できること:**

- Serverless または Dedicated クラスターを作成する

- クラスターを一時停止および再開する

- クラスターを削除する

- クラスター構成を変更する

- クラスターを一覧表示し、詳細を確認する

**自然言語による例:**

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

- カスタムスキーマを持つコレクションを作成する

- コレクションをロードおよびリリースする

- コレクションの名前を変更および削除する

- コレクションの統計情報を取得する

**自然言語による例:**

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

- ベクトルを挿入する

- 類似ベクトルを検索する

- フィルターを使用してクエリを実行する

- ベクトルを削除する

- Upsert（挿入または更新）を実行する

**自然言語による例:**

- 「products コレクションで類似する 10 件のアイテムを検索する」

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
