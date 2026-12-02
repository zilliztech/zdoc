---
title: "Highlighter | Node.js"
slug: /node/node/Vector-Highlighter
sidebar_label: "Highlighter"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "検索結果の後処理に使用する Highlighter ユニオン型を定義し、LexicalHighlighter と SemanticHighlighter のオプションを対象とします。 | Node.js"
type: origin
token: shared-Vector-Highlighter
sidebar_position: 10
keywords: 
  - ハイライター
  - 字句ハイライター
  - セマンティックハイライター
  - 検索語のハイライト
  - 検索結果
  - TypeScript SDK
  - zilliz
  - zilliz cloud
  - クラウド
  - nodejs30
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: nodeSidebar

---

# Highlighter

検索結果のテキストフィールドに対する後処理として、用語のハイライトを設定します。`Highlighter` は TypeScript の判別可能なユニオンであり、`LexicalHighlighter`（字句ハイライト、`type: HighlightType.Lexical`）または `SemanticHighlighter`（セマンティックハイライト、`type: HighlightType.Semantic`）のいずれかです。

```typescript
export type Highlighter = LexicalHighlighter | SemanticHighlighter;
```

## LexicalHighlighter\{#lexicalhighlighter}

一致するテキストフィールド内の検索語をハイライトする字句ハイライターです。

```typescript
export interface LexicalHighlighter {
  type: HighlightType.Lexical;
  pre_tags?: string[];
  post_tags?: string[];
  fragment_offset?: number;
  fragment_size?: number;
  num_of_fragments?: number;
  highlight_query?: { type: string; field: string; text: string }[];
  highlight_search_text?: boolean;
}
```

**フィールド：**

- **type** (*HighlightType.Lexical*) -

    **[必須]**

    ハイライタータイプを **Lexical** に設定します。

- **pre_tags** (*string[]*) -

    出力内でハイライトされたトークンの前に付加するタグです。

- **post_tags** (*string[]*) -

    出力内でハイライトされたトークンの後に付加するタグです。

- **fragment_offset** (*number*) -

    返されるフラグメントのオフセットです。

- **fragment_size** (*number*) -

    返される各フラグメントのサイズです。

- **num_of_fragments** (*number*) -

    返されるフラグメントの数です。

- **highlight_query** (*\{ type: string; field: string; text: string }[]*) -

    用語も併せてハイライトするクエリです。

- **highlight_search_text** (*boolean*) -

    出力内の検索語をハイライトするかどうかです。

## SemanticHighlighter\{#semantichighlighter}

クエリに意味的に関連するパッセージをハイライトするセマンティックハイライターです。

```typescript
export interface SemanticHighlighter {
  type: HighlightType.Semantic;
  queries: string[];
  input_fields: string[];
  pre_tags?: string[];
  post_tags?: string[];
  threshold?: number;
  highlight_only?: boolean;
  model_deployment_id?: string;
  max_client_batch_size?: number;
}
```

**フィールド：**

- **type** (*HighlightType.Semantic*) -

    **[必須]**

    ハイライタータイプを **Semantic** に設定します。

- **queries** (*string[]*) -

    **[必須]**

    意味的に関連するパッセージを検索するために使用するクエリです。

- **input_fields** (*string[]*) -

    **[必須]**

    セマンティックハイライトを実行する対象のテキストフィールドです。

- **pre_tags** (*string[]*) -

    出力内でハイライトされたパッセージの前に付加するタグです。

- **post_tags** (*string[]*) -

    出力内でハイライトされたパッセージの後に付加するタグです。

- **threshold** (*number*) -

    パッセージがハイライトされるために満たす必要がある類似度しきい値です。

- **highlight_only** (*boolean*) -

    ハイライトされたパッセージのみを返すかどうかです。

- **model_deployment_id** (*string*) -

    セマンティックハイライトに使用する、デプロイ済み埋め込みモデルの ID です。

- **max_client_batch_size** (*number*) -

    一度にモデルへ送信するクエリの最大数です。

## Example\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

await milvusClient.search({
    collection_name: 'my_collection',
    data: [1, 2, 3, 4, 5, 6, 7, 8],
    limit: 1,
    highlighter: {
        type: 0, // HighlightType.Lexical
        pre_tags: ['**'],
        post_tags: ['**'],
        highlight_search_text: true,
    },
});
```
