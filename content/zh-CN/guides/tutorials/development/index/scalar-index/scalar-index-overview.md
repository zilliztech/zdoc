---
title: "标量索引 | Cloud"
slug: /scalar-index-overview
sidebar_label: "概述"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "标量索引可以加速对非向量字段的[过滤](./filtering-overview)。您可以使用本概览选择索引、检查字段兼容性并了解自动选择机制。 | Cloud"
type: origin
token: zh-scalar-index-overview
sidebar_position: 196
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/scalar-index-overview/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# 标量索引

标量索引可以加速对非向量字段的[过滤](./filtering-overview)。您可以使用本概览选择索引、检查字段兼容性并了解自动选择机制。

请考虑为频繁使用或运行较慢的过滤条件所涉及的字段建立索引。对于索引创建请求中包含的每个字段，请选择以下两个选项之一：

- **指定索引类型：** 选择与字段数据类型和您的过滤条件兼容的类型。
- **使用 `AUTOINDEX`：** 将 `index_type` 设置为 `AUTOINDEX`，让 Zilliz Cloud 选择索引类型。请参阅 [AUTOINDEX 行为](#autoindex-behavior)。

## 索引类型\{#index-types}

<a id="supported-predicates"></a>
<a id="Supported-predicates"></a>
<a id="comparisons-and-membership"></a>
<a id="Comparisons-and-membership"></a>
<a id="string-patterns"></a>
<a id="String-patterns"></a>

打开相应的索引指南，了解其支持的过滤条件、参数和创建步骤：

<NextChannel action="exclude">

| 索引类型 | 适用场景 |
| --- | --- |
| [INVERTED](./inverted-index-type) | 等值、成员关系和范围过滤。 |
| [BITMAP](./bitmap-index-type) | 具有少量不同值的字段，例如状态码。 |
| [STL_SORT](./slt-sort-index-type) | 值查找和范围过滤。 |
| [TRIE](./trie-index-type) | 对 `VARCHAR` 字段进行精确字符串查找和前缀匹配。 |
| [NGRAM](./ngram-index-type) | LIKE 和符合条件的正则过滤。 |
| [RTREE](./rtree-index-type) | 对 `GEOMETRY` 字段进行空间过滤。 |

</NextChannel>

<NextChannel action="include">

| 索引类型 | 适用场景 |
| --- | --- |
| [INVERTED](./inverted-index-type) | 等值、成员关系和范围过滤。 |
| [BITMAP](./bitmap-index-type) | 具有少量不同值的字段，例如状态码。 |
| [STL_SORT](./slt-sort-index-type) | 值查找和范围过滤。 |
| [TRIE](./trie-index-type) | 对 `VARCHAR` 字段进行精确字符串查找和前缀匹配。 |
| [NGRAM](./ngram-index-type) | 对 `VARCHAR` 字段和 JSON 字符串路径进行 LIKE 和符合条件的正则过滤。 |
| [FMINDEX](./fmindex-index-type) | 对 `VARCHAR` 字段进行精确锚定的 LIKE 匹配和符合条件的正则过滤（Milvus 3.0.7 或更高版本）。 |
| [RTREE](./rtree-index-type) | 对 `GEOMETRY` 字段进行空间过滤。 |

</NextChannel>

在创建索引之前，请查看下方的字段兼容性表和所选索引支持的过滤条件。

<a id="filter-execution"></a>

<details id="Filter-execution">
<summary><strong>过滤器如何使用索引</strong></summary>

索引仅适用于符合条件的表达式；其他过滤条件可以扫描数据。字段之间的算术运算和比较不会继承字面量查找加速。有关逻辑组合和 NULL 测试，请参见 [基本运算符](./basic-filtering-operators)。

</details>

<a id="choosing-a-scalar-index"></a>
<a id="Choosing-a-scalar-index"></a>

## 支持的字段类型\{#supported-field-types}

<a id="array-json-and-spatial-predicates"></a>
<a id="Array-JSON-and-spatial-predicates"></a>
<a id="json-field-indexing"></a>
<a id="JSON-field-indexing"></a>

<a id="drop-index-compatibility"></a>
<a id="Drop-index-compatibility"></a>

<Admonition type="info" icon="📘" title="Notes">

> Lake-Search 的 Collection 不支持删除索引。在创建索引前，请确认此限制。在 serving 集群上，您可以在不释放 Collection 的情况下删除标量索引。有关操作要求，请参见 [删除索引参考](https://docs.zilliz.com/reference/python/python/Management-drop_index)。

</Admonition>

查找您的字段的数据类型，查看其支持的显式索引。在数组行中，`ARRAY<T>` 表示带有 `element_type=T` 的 `ARRAY`：

<NextChannel action="exclude">

| 字段类型 | 显式索引类型 | 条件 |
| --- | --- | --- |
| `BOOL` | `INVERTED`, `BITMAP` | 标量 Boolean 字段不支持 `STL_SORT`。 |
| `INT8`, `INT16`, `INT32`, `INT64` | `INVERTED`, `BITMAP`, `STL_SORT` | `BITMAP` 不可用于主键字段。 |
| `FLOAT`, `DOUBLE` | `INVERTED`, `STL_SORT` | 显式 `BITMAP` 不可用。 |
| `VARCHAR` | `INVERTED`, `BITMAP`, `STL_SORT`, `TRIE`, `NGRAM` | `BITMAP` 不可用于主键字段。请参见 [按过滤条件选择索引](#String-pattern-indexes)。 |
| `TIMESTAMPTZ` | `STL_SORT` | 请参见 [TIMESTAMPTZ 字段](./use-timestamptz-field)。 |
| `GEOMETRY` | `RTREE` | 请参见 [RTREE](./rtree-index-type)。 |
| `ARRAY<BOOL>` | `INVERTED`, `BITMAP` | 请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<INT8>`, `ARRAY<INT16>`, `ARRAY<INT32>`, `ARRAY<INT64>` | `INVERTED`, `BITMAP` | 请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<FLOAT>`, `ARRAY<DOUBLE>` | `INVERTED` | 请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<VARCHAR>` | `INVERTED`, `BITMAP` | 请参见 [数组索引支持](./use-array-fields#Array-index-support)。 |
| `JSON` | 取决于索引路径和转换类型。 | 请查看 [JSON 路径兼容性与要求](./json-indexing#understand-cast-types)。 |
| StructArray 非向量子字段 | 取决于子字段的数据类型。 | 请分别对子字段创建索引；`BOOL` 子字段不能使用显式 `STL_SORT`。请参见 [子字段规则](./index-struct-array#create-scalar-indexes)。 |
| `TEXT` | 无 | 用户创建的标量索引（包括 `AUTOINDEX`）不可用。 |

</NextChannel>

<NextChannel action="include">

| 字段类型 | 显式索引类型 | 条件 |
| --- | --- | --- |
| `BOOL` | `INVERTED`、`BITMAP` | 标量 Boolean 字段不支持 `STL_SORT`。 |
| `INT8`、`INT16`、`INT32`、`INT64` | `INVERTED`、`BITMAP`、`STL_SORT` | `BITMAP` 不可用于主键字段。 |
| `FLOAT`、`DOUBLE` | `INVERTED`、`STL_SORT` | 显式 `BITMAP` 不可用。 |
| `VARCHAR` | `INVERTED`、`BITMAP`、`STL_SORT`、`TRIE`、`NGRAM`、`FMINDEX` | `BITMAP` 不可用于主键字段。`FMINDEX` 需要 Milvus 3.0.7 或更高版本。请参见 [按过滤条件选择索引](#String-pattern-indexes)。 |
| `TIMESTAMPTZ` | `STL_SORT` | 请参见 [TIMESTAMPTZ 字段](./use-timestamptz-field)。 |
| `GEOMETRY` | `RTREE` | 请参见 [RTREE](./rtree-index-type)。 |
| `ARRAY<BOOL>` | `INVERTED`、`BITMAP` | 请参见 [Array 索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<INT8>`、`ARRAY<INT16>`、`ARRAY<INT32>`、`ARRAY<INT64>` | `INVERTED`、`BITMAP` | 请参见 [Array 索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<FLOAT>`、`ARRAY<DOUBLE>` | `INVERTED` | 请参见 [Array 索引支持](./use-array-fields#Array-index-support)。 |
| `ARRAY<VARCHAR>` | `INVERTED`、`BITMAP` | 请参见 [Array 索引支持](./use-array-fields#Array-index-support)。 |
| `JSON` | 取决于索引路径和转换类型。 | 请查看 [JSON 路径兼容性和要求](./json-indexing#understand-cast-types)。 |
| StructArray 非向量子字段 | 取决于子字段的数据类型。 | 请分别索引子字段；`BOOL` 子字段不能使用显式 `STL_SORT`。请参见 [子字段规则](./index-struct-array#create-scalar-indexes)。 |
| `TEXT` | 无 | 用户创建的标量索引（包括 `AUTOINDEX`）不可用。 |

</NextChannel>

<Admonition type="info" icon="📘" title="Notes">

> 标量索引（包括 `AUTOINDEX`）不支持递归 ARRAY 字段或包含可空元素的数组。有关普通数组过滤条件，请参见 [数组索引支持](./use-array-fields#Array-index-support)；有关子字段规则，请参见 [为 StructArray 字段创建索引](./index-struct-array#create-scalar-indexes)。

</Admonition>

<a id="string-pattern-indexes"></a>

<NextChannel action="exclude">

<details id="String-pattern-indexes">
<summary><strong>为 VARCHAR 过滤条件选择索引</strong></summary>

对于 `VARCHAR` 字段，请根据您的过滤条件比较兼容的索引：

| 过滤需求 | 索引指南与条件 |
| --- | --- |
| 精确字符串查找与前缀匹配 | [TRIE](./trie-index-type#Queries-accelerated-by-TRIE)、[STL_SORT](./slt-sort-index-type#Queries-accelerated-by-STLSORT) 或 [INVERTED](./inverted-index-type#Queries-accelerated-by-INVERTED)。 |
| 不同字符串值较少 | [BITMAP](./bitmap-index-type#Queries-accelerated-by-BITMAP)；模式会针对索引值进行评估。 |
| 具有合适固定字面量的 LIKE 或正则表达式 | [NGRAM](./ngram-index-type#Queries-accelerated-by-NGRAM) 适用于 `VARCHAR` 字段或 JSON 字符串路径，受 gram 长度和复核条件限制。 |
| 没有可用固定字面量的正则表达式 | 查询可以扫描数据或评估大量索引值；请查看所选索引的条件。 |

对 `VARCHAR` 的范围查询使用字符串排序，即使字符串中包含数字也是如此。索引使用取决于查询规划、可提取的字面量、基数以及数据分布。有关规划规则，请参见 [模式匹配](./pattern-match#accelerate-pattern-matching-with-indexes)。对于 JSON 字符串路径，请查看 [JSON 索引](./json-indexing) 中的路径和类型转换要求。

</details>

</NextChannel>

<NextChannel action="include">

<details id="String-pattern-indexes">
<summary><strong>为 VARCHAR 过滤选择索引</strong></summary>

对于 `VARCHAR` 字段，请根据您的过滤条件比较兼容的索引：

| 过滤需求 | 索引指南和条件 |
| --- | --- |
| 精确字符串查找和前缀匹配 | [TRIE](./trie-index-type#Queries-accelerated-by-TRIE)、[STL_SORT](./slt-sort-index-type#Queries-accelerated-by-STLSORT) 或 [INVERTED](./inverted-index-type#Queries-accelerated-by-INVERTED)。 |
| 少量不同字符串值 | [BITMAP](./bitmap-index-type#Queries-accelerated-by-BITMAP)；模式会基于索引值进行求值。 |
| 带有合适固定字面量的 LIKE 或正则 | 在 `VARCHAR` 字段上使用 [FMINDEX](./fmindex-index-type#Queries-accelerated-by-FMINDEX)（Milvus 3.0.7 或更高版本；精确锚定的 `LIKE` 无需复核，一般 `LIKE` 和正则需进行候选复核），或在 `VARCHAR` 字段和 JSON 字符串路径上使用 [NGRAM](./ngram-index-type#Queries-accelerated-by-NGRAM)（受 gram 长度和复核条件限制）。 |
| 没有可用固定字面量的正则 | 查询可以扫描数据或评估大量索引值；请查看所选索引的条件。 |

`VARCHAR` 字段上的范围查询使用字符串排序，即使字符串包含数字也是如此。索引的使用取决于查询规划、可提取的字面量、基数和数据分布。有关规划规则，请参见 [模式匹配](./pattern-match#accelerate-pattern-matching-with-indexes)。对于 JSON 字符串路径，请查看 [JSON 索引](./json-indexing) 中的路径和类型转换要求。

</details>

</NextChannel>

<a id="how-autoindex-selects"></a>
<a id="How-AUTOINDEX-selects"></a>

## AUTOINDEX 行为\{#autoindex-behavior}

在每个所选字段的索引定义中，将 `index_type` 设置为 `AUTOINDEX`，以便让 Zilliz Cloud 选择索引类型。有关 Zilliz Cloud 的默认映射，请参见 [AUTOINDEX 详解](./autoindex-explained)。有关 JSON 路径兼容性，请参见 [JSON 索引](./json-indexing#understand-cast-types)。

<Admonition type="info" icon="📘" title="Notes">

> 对于受支持的标量字段，省略 `index_type` 的索引定义也会请求自动选择。未包含在请求中的字段不会被索引。

</Admonition>

<a id="version-compatibility"></a>
<a id="Version-compatibility"></a>

<details>
<summary><strong>选择详情</strong></summary>

- **内部布局：** `AUTOINDEX` 可以选择未作为显式选项提供的布局，例如针对 `FLOAT` 和 `DOUBLE` 的位图索引。基于基数的策略在内部称为 `HYBRID`；您无法直接指定它。所选索引决定哪些过滤条件可以使用它。
- **基数阈值：** <a id="Cardinality-threshold"></a> 设置 `bitmap_cardinality_limit`（范围：1–1000）以覆盖默认阈值。低于该值时使用位图；等于或高于该值时，将应用该数据类型的高基数布局。显式构建的 `INVERTED`、`STL_SORT` 和 `BITMAP` 会绕过基于基数的选择，并忽略此阈值。

</details>

## 下一步\{#whats-next}

<a id="performance-considerations"></a>
<a id="Performance-considerations"></a>
<a id="estimating-memory-requirements"></a>
<a id="Estimating-memory-requirements"></a>

请选择适合您下一项任务的指南：

- **创建索引：** 请使用 [索引指南](#index-types) 了解参数和创建示例。
- **规划资源：** 请参阅 [STL_SORT](./slt-sort-index-type#memory-considerations)、[BITMAP](./bitmap-index-type#memory-considerations)、[INVERTED](./inverted-index-type#memory-considerations) 或 [NGRAM](./ngram-index-type#memory-considerations) 的内存指导。使用代表性数据和过滤条件比较内存使用、构建时间和查询延迟。
- **配置文本搜索：** [文本匹配](./text-match) 和 [全文检索](./full-text-search) 涵盖文本分析、BM25、`TEXT_MATCH` 和 `PHRASE_MATCH`。标量 `INVERTED` 索引不会启用这些机制。
