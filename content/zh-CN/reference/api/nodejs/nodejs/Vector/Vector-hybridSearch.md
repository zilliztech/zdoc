---
title: "hybridSearch() | Node.js"
slug: /node/node/Vector-hybridSearch
sidebar_label: "hybridSearch()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作跨多个向量字段执行混合搜索，可选择使用标量过滤表达式，并返回合并并重新排序后的结果。 | Node.js"
type: docx
token: Ph9ldBswooKwebxKI9EcqSu4nlc
sidebar_position: 4
keywords: 
  - 音频相似性搜索
  - Elastic 向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - hybridSearch()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# hybridSearch()

此操作跨多个向量字段执行混合搜索，可选择使用标量过滤表达式，并返回合并并重新排序后的结果。

```javascript
await milvusClient.hybridSearch(data: HybridSearchReq)
```

## 请求语法\{#request-syntax}

<NextChannel action="exclude">

```javascript
await milvusClient.hybridSearch({
    collection_name: string,
    data: HybridSearchSingleReq[],
    limit?: number,
    topk?: number,
    offset?: number,
    output_fields?: string[],
    filter?: string,
    params?: keyValueObj,
    metric_type?: string,
    rerank?: RerankerObj | FunctionObject | FunctionScore,
    partition_names?: string[],
    consistency_level?: ConsistencyLevelEnum,
    ignore_growing?: boolean,
    group_by_field?: string,
    group_size?: number,
    strict_group_size?: boolean,
    hints?: string,
    round_decimal?: number,
    transformers?: OutputTransformers,
    nq?: number,
    ids?: number[] | string[],
    highlighter?: Highlighter,
    db_name?: string,
    timeout?: number,
})
```

</NextChannel>

<NextChannel action="include">

```javascript
await milvusClient.hybridSearch({
    collection_name: string,
    data: HybridSearchSingleReq[],
    limit?: number,
    topk?: number,
    offset?: number,
    output_fields?: string[],
    filter?: string,
    params?: keyValueObj,
    metric_type?: string,
    rerank?: RerankerObj | FunctionObject | FunctionScore,
    function_score?: FunctionScore,
    function_chains?: FunctionChains,
    partition_names?: string[],
    consistency_level?: ConsistencyLevelEnum,
    ignore_growing?: boolean,
    group_by_field?: string,
    group_size?: number,
    strict_group_size?: boolean,
    hints?: string,
    round_decimal?: number,
    transformers?: OutputTransformers,
    nq?: number,
    ids?: number[] | string[],
    highlighter?: Highlighter,
    db_name?: string,
    timeout?: number,
})
```

</NextChannel>

**参数：**

<NextChannel action="exclude">

- **collection_name**（*string*） -

    **[必需]**

    要搜索的 Collection 名称。

- **data**（*HybridSearchSingleReq[]*） -

    **[必需]**

    子搜索请求列表，每个向量字段对应一个请求。每个元素定义单向量子搜索的查询向量和目标字段。有关完整字段参考，请参见下文的 HybridSearchSingleReq 部分。

- **limit**（*number*） -

    要返回的 Entity 总数。此值与 `offset` 的总和必须小于或等于 16,384。

- **topk** (*number*) -

    **limit** 的别名。

- **offset**（*number*） -

    搜索结果中要跳过的记录数。此值与 `limit` 的总和必须小于或等于 16,384。

- **output_fields**（*string[]*） -

    要在每个返回的 Entity 中包含的字段名列表。默认仅包含主字段。

- **filter**（*string*） -

    在合并混合搜索结果后应用的顶层标量过滤条件。默认为空字符串。

- **params** (*keyValueObj*) -

    以键值对形式提供的其他搜索参数。

- **metric_type** (*string*) -

    用于度量向量之间相似度的度量类型。

- **rerank** (*[RerankerObj](./Vector-RerankerObj)* | *[FunctionObject](./Collections-FunctionObject)* | *[FunctionScore](./Vector-FunctionScore)*) -

    用于合并多个子搜索结果的重新排序策略。有关完整的 rerank 参数 Schema，请参见 `search()`。

- **partition_names**（*string[]*） -

    要搜索的 Partition 名称。

- **consistency_level**（*ConsistencyLevelEnum*） -

    目标 Collection 的一致性级别。可选值为 `Strong`（0）、`Session`（1）、`Bounded`（2）和 `Eventually`（3）。该值默认为 `Bounded`。请参见 [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum)。

- **ignore_growing**（*boolean*） -

    是否在搜索期间跳过正在增长的 Segment。

- **group_by_field** (*string*) -

    按指定字段对搜索结果进行分组，以确保多样性并避免返回同一组中的多个结果。

- **group_size** (*number*) -

    分组搜索中每组要返回的目标 Entity 数量。

- **strict_group_size** (*boolean*) -

    是否严格强制执行 `group_size`。当为 `true` 时，系统会尝试为每个组填充恰好 `group_size` 个结果。

- **hints** (*string*) -

    用于提升搜索性能的提示字符串。

- **round_decimal** (*number*) -

    最终分数中保留的小数位数。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    用于 BFloat16Vector 和 Float16Vector 等特殊向量数据类型的自定义转换器。

- **nq** (*number*) -

    查询向量的数量。

- **ids** (*number[]* | *string[]*) -

    按 PK 搜索查询所用的主键。

- **highlighter** (*Highlighter*) -

    用于搜索结果的高亮器。

- **db_name** (*string*) -

    包含该 Collection 的 Database 名称。

- **timeout**（*number*） -

    此操作的超时时间，单位为毫秒。

</NextChannel>

<NextChannel action="include">

- **collection_name**（*string*） -

    **[必需]**

    要搜索的 Collection 名称。

- **data**（*HybridSearchSingleReq[]*） -

    **[必需]**

    子搜索请求列表，每个向量字段对应一个请求。每个元素定义单向量子搜索的查询向量和目标字段。有关完整字段参考，请参见下文的 HybridSearchSingleReq 部分。

- **limit**（*number*） -

    要返回的 Entity 总数。此值与 `offset` 的总和必须小于或等于 16,384。

- **topk** (*number*) -

    **limit** 的别名。

- **offset**（*number*） -

    搜索结果中要跳过的记录数。此值与 `limit` 的总和必须小于或等于 16,384。

- **output_fields**（*string[]*） -

    要在每个返回的 Entity 中包含的字段名列表。默认仅包含主字段。

- **filter**（*string*） -

    在合并混合搜索结果后应用的顶层标量过滤条件。默认为空字符串。

- **params** (*keyValueObj*) -

    以键值对形式提供的其他搜索参数。

- **metric_type** (*string*) -

    用于度量向量之间相似度的度量类型。

- **rerank** (*[RerankerObj](./Vector-RerankerObj)* | *[FunctionObject](./Collections-FunctionObject)* | *[FunctionScore](./Vector-FunctionScore)*) -

    用于合并多个子搜索结果的重新排序策略。有关完整的 rerank 参数 Schema，请参见 `search()`。

- **function_score** (*[FunctionScore](./Vector-FunctionScore)*) -

    基于函数的重新排序器。也可通过 **rerank** 接受。请参见 [FunctionScore](./Vector-FunctionScore)。

- **function_chains** (*[FunctionChain](./Vector-FunctionChain)* | *FunctionChainSpec* | *readonly (FunctionChain | FunctionChainSpec)[]*) -

    可选的服务器端链，在子搜索结果合并后应用。混合搜索也可以针对单个 ANN 请求设置链。

- **partition_names**（*string[]*） -

    要搜索的 Partition 名称。

- **consistency_level**（*ConsistencyLevelEnum*） -

    目标 Collection 的一致性级别。可选值为 `Strong`（0）、`Session`（1）、`Bounded`（2）和 `Eventually`（3）。该值默认为 `Bounded`。请参见 [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum)。

- **ignore_growing**（*boolean*） -

    是否在搜索期间跳过正在增长的 Segment。

- **group_by_field** (*string*) -

    按指定字段对搜索结果进行分组，以确保多样性并避免返回同一组中的多个结果。

- **group_size** (*number*) -

    分组搜索中每组要返回的目标 Entity 数量。

- **strict_group_size** (*boolean*) -

    是否严格强制执行 `group_size`。当为 `true` 时，系统会尝试为每个组填充恰好 `group_size` 个结果。

- **hints** (*string*) -

    用于提升搜索性能的提示字符串。

- **round_decimal** (*number*) -

    最终分数中保留的小数位数。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    用于 BFloat16Vector 和 Float16Vector 等特殊向量数据类型的自定义转换器。

- **nq** (*number*) -

    查询向量的数量。

- **ids** (*number[]* | *string[]*) -

    按 PK 搜索查询所用的主键。

- **highlighter** (*Highlighter*) -

    用于搜索结果的高亮器。请参见 [Highlighter](./Vector-Highlighter)。

- **db_name** (*string*) -

    包含该 Collection 的 Database 名称。

- **timeout**（*number*） -

    此操作的超时时间，单位为毫秒。

</NextChannel>

**返回：**

*Promise&lt;SearchResults&gt;*

此方法返回一个 Promise，该 Promise 会解析为 `SearchResults` 对象。

**异常：**

- **Error**

    此操作期间发生任何错误时，都将引发此异常。

## HybridSearchSingleReq\{#hybridsearchsinglereq}

`data` 数组中的每个元素都是一个 **HybridSearchSingleReq** 对象，用于定义单向量子搜索请求。

**参数：**

<NextChannel action="exclude">

- **data** (*[SearchData](./Vector-SearchData)*) -

    **[必需]**

    此子搜索的查询向量。可以是稠密向量（`number[]`）、稀疏向量（`SparseVectorDic`），或用于文本搜索的文本字符串。

- **anns_field** (*string*) -

    **[必需]**

    此子请求中要搜索的向量字段名称。

- **expr**（*string*） -

    仅应用于此子搜索的标量过滤条件。

- **exprValues** (*keyValueObj*) -

    过滤表达式的模板值，以键值对形式提供。

- **params** (*keyValueObj*) -

    特定于索引的搜索参数，以键值对形式提供。

- **ignore_growing**（*boolean*） -

    是否在此子搜索期间跳过正在增长的 Segment。

- **group_by_field** (*string*) -

    按指定字段对结果进行分组，以确保此子搜索内的多样性。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    用于 BFloat16Vector 和 Float16Vector 等特殊向量类型的自定义转换器。

</NextChannel>

<NextChannel action="include">

- **data** (*[SearchData](./Vector-SearchData)*) -

    **[必需]**

    此子搜索的查询向量。可以是稠密向量（`number[]`）、稀疏向量（`SparseVectorDic`），或用于文本搜索的文本字符串。

- **anns_field** (*string*) -

    **[必需]**

    此子请求中要搜索的向量字段名称。

- **expr**（*string*） -

    仅应用于此子搜索的标量过滤条件。

- **exprValues** (*keyValueObj*) -

    过滤表达式的模板值，以键值对形式提供。

- **params** (*keyValueObj*) -

    特定于索引的搜索参数，以键值对形式提供。

- **ignore_growing**（*boolean*） -

    是否在此子搜索期间跳过正在增长的 Segment。

- **group_by_field** (*string*) -

    按指定字段对结果进行分组，以确保此子搜索内的多样性。

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    用于 BFloat16Vector 和 Float16Vector 等特殊向量类型的自定义转换器。

- **function_chains** (*[FunctionChain](./Vector-FunctionChain)* | *FunctionChainSpec* | *readonly (FunctionChain | FunctionChainSpec)[]*) -

    此 ANN 请求的可选服务器端链。

</NextChannel>

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const results = await milvusClient.hybridSearch({
    collection_name: 'my_collection',
    data: [
        {
            anns_field: 'dense_vector',
            data: [0.1, 0.2, 0.3, 0.4, 0.5],
        },
        {
            anns_field: 'sparse_vector',
            data: { 1: 0.5, 42: 0.8, 100: 0.3 },
        },
    ],
    limit: 10,
    rerank: { strategy: 'rrf', params: { k: 60 } },
    output_fields: ['id', 'text'],
});

console.log(results.results);
```
