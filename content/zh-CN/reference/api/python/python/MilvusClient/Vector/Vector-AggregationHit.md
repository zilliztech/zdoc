---
title: "AggregationHit | Python"
slug: /python/python/Vector-AggregationHit
sidebar_label: "AggregationHit"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Hit 实例是聚合桶中的一个文档，包含其主键、相似度分数和输出字段。 | Python"
type: docx
token: SSsbdMWqsoapZ8xQSRtcOXdInAh
sidebar_position: 12
keywords: 
  - LLM 幻觉
  - 多模态搜索
  - 向量搜索算法
  - 问答系统
  - Zilliz
  - Zilliz Cloud
  - 云
  - AggregationHit
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# AggregationHit

`AggregationHit` 表示在 `AggregationBucket` 中作为代表性命中结果返回的一个 Entity。PyMilvus 根据服务器响应创建这些对象；应用程序不会直接构造它们。

```python
class pymilvus.AggregationHit
```

## 属性和方法\{#properties-and-methods}

- **pk** （*int | str | None*）

    Entity 的主键。

- **score** （*float*）

    为 Entity 返回的向量相似度分数或距离。

- **fields** （*dict[str, Any]*）

    请求的输出字段，以字段名称为键。

- **field_ids()** （*dict[str, int]*）

    返回一个映射，将每个返回的字段名称映射到其 Schema 字段的数字 ID。

`fields` 和 `field_ids()` 映射都是副本。修改它们不会改变命中对象。

## 示例\{#example}

```python
bucket = result.agg_buckets[0][0]

for hit in bucket.hits:
    print(hit.pk)
    print(hit.score)
    print(hit.fields)
    print(hit.field_ids())
```
