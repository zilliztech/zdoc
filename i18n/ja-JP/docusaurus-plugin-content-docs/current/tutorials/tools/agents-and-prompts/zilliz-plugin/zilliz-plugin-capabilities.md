---
title: "Zilliz Claude Code プラグインの機能 | Cloud"
slug: /zilliz-plugin-capabilities
sidebar_label: "主要な機能"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz プラグインは、自然言語を使用して Zilliz Cloud リソースを管理するための、さまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能について説明します。 | Cloud"
type: origin
token: A6q4wqxGViorDmkD5iKcoDBOnRh
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# Zilliz Claude Code プラグインの機能

Zilliz プラグインは、自然言語を使用して Zilliz Cloud リソースを管理するための、さまざまな領域にわたる機能を提供します。このガイドでは、クラスターとコレクションの管理、およびベクトル操作に関連する主な機能について説明します。

## クラスター管理\{#cluster-management}

**できること:**

- Serverless または Dedicated クラスターを作成する

- クラスターを一時停止および再開する

- クラスターを削除する

- クラスター構成を変更する

- クラスターを一覧表示および詳細表示する

**自然言語の例:**

- "&lt;region&gt; に Serverless クラスターを作成して"

- "開発用クラスターを一時停止して"

- "すべてのクラスターを表示して"

- "本番クラスターを再開して"

**CLI での同等操作:**

```bash
zilliz cluster create --name my-cluster --type serverless --region <region>
zilliz cluster suspend --cluster-id <id>
zilliz cluster list
zilliz cluster resume --cluster-id <id>
```

## コレクション管理\{#collection-management}

**できること:**

- カスタムスキーマを使用してコレクションを作成する

- コレクションをロードおよびリリースする

- コレクションの名前を変更および削除する

- コレクションの統計情報を取得する

**自然言語の例:**

- "768 次元のベクトルを持つ products というコレクションを作成して"

- "user_embeddings コレクションをロードして"

- "コレクションの統計情報を表示して"

**CLI での同等操作:**

```bash
zilliz collection create --name products --dimension 768
zilliz collection load --name user_embeddings
zilliz collection getstats --name products
```

## ベクトル操作\{#vector-operations}

**できること:**

- ベクトルを挿入する

- 類似ベクトルを検索する

- フィルター付きでクエリする

- ベクトルを削除する

- Upsert（挿入または更新）する

**自然言語の例:**

- "products コレクションで類似する 10 件のアイテムを検索して"

- "これらのベクトルをコレクションに挿入して"

- "age > 25 の users をクエリして"

- "id が [1,2,3] のベクトルを削除して"

**CLI での同等操作:**

```bash
zilliz vector search --collection products --limit 10
zilliz vector query --collection users --filter "age > 25"
zilliz vector delete --collection products --ids 1,2,3
```

さらに多くの機能については、[Zilliz CLI リファレンス](/reference/cli/cli/overview) ドキュメントを参照してください。
