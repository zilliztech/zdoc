---
title: "Highlighter | Node.js"
slug: /node/node/Vector-Highlighter
sidebar_label: "Highlighter"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "定义用于对搜索结果进行后处理的 Highlighter 联合类型，涵盖 LexicalHighlighter 和 SemanticHighlighter 选项。 | Node.js"
type: origin
token: shared-Vector-Highlighter
sidebar_position: 10
keywords: 
  - 高亮器
  - 词法高亮器
  - 语义高亮器
  - 高亮搜索词
  - 搜索结果
  - TypeScript SDK
  - Zilliz
  - Zilliz Cloud
  - 云
  - nodejs30
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: nodeSidebar

---

# Highlighter

配置对搜索结果中文本字段的后处理词项高亮。`Highlighter` 是一个 TypeScript 可辨识联合：它要么是 `LexicalHighlighter`（词法高亮器，`type: HighlightType.Lexical`），要么是 `SemanticHighlighter`（语义高亮器，`type: HighlightType.Semantic`）。

```typescript
export type Highlighter = LexicalHighlighter | SemanticHighlighter;
```

## LexicalHighlighter\{#lexicalhighlighter}

一种词法高亮器，用于高亮匹配文本字段中的搜索词。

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

**字段：**

- **type**（*HighlightType.Lexical*）-

    **[必需]**

    将高亮器类型设置为 **Lexical**。

- **pre_tags**（*string[]*）-

    在输出中添加到高亮词项之前的标签。

- **post_tags**（*string[]*）-

    在输出中紧跟高亮词项之后的标签。

- **fragment_offset**（*number*）-

    要返回的片段的偏移量。

- **fragment_size**（*number*）-

    要返回的每个片段的大小。

- **num_of_fragments**（*number*）-

    要返回的片段数量。

- **highlight_query**（*\{ type: string; field: string; text: string }[]*）-

    其中的词项也应高亮的查询。

- **highlight_search_text**（*boolean*）-

    是否在输出中高亮搜索词。

## SemanticHighlighter\{#semantichighlighter}

一种语义高亮器，用于高亮与查询在语义上相关的段落。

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

**字段：**

- **type**（*HighlightType.Semantic*）-

    **[必需]**

    将高亮器类型设置为 **Semantic**。

- **queries**（*string[]*）-

    **[必需]**

    用于查找语义相关段落的查询。

- **input_fields**（*string[]*）-

    **[必需]**

    要对其执行语义高亮的文本字段。

- **pre_tags**（*string[]*）-

    在输出中添加到高亮段落之前的标签。

- **post_tags**（*string[]*）-

    在输出中紧跟高亮段落之后的标签。

- **threshold**（*number*）-

    段落必须达到才能被高亮的相似度阈值。

- **highlight_only**（*boolean*）-

    是否仅返回高亮的段落。

- **model_deployment_id**（*string*）-

    用于语义高亮的已部署嵌入模型的 ID。

- **max_client_batch_size**（*number*）-

    一次发送到模型的最大查询数。

## 示例\{#example}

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
