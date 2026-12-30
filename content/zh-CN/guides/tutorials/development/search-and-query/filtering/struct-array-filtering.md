---
title: "StructArray 操作符 | Cloud"
slug: /struct-array-filtering
sidebar_label: "StructArray 操作符"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "StructArray 操作符通过评估 StructArray Field 内标量子字段上的谓词来过滤 Entity。本页可作为 `elementfilter` 和 `MATCH` 操作符族的语法参考。 | Cloud"
type: origin
token: zh-struct-array-filtering
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/struct-array-filtering/source.md"
displayed_sidebar: default

---

# StructArray 操作符

StructArray 操作符通过评估 StructArray Field 内标量子字段上的谓词来过滤 Entity。本页可作为 `element_filter` 和 `MATCH_*` 操作符族的语法参考。

StructArray 过滤包含两个操作符族：

| 操作符族 | 主要用途 | 结果行为 |
| --- | --- | --- |
| `element_filter` | 匹配满足标量谓词的 Struct 元素。 | 在 Element-level Search 中，匹配命中可以包含元素 offset。在 Row-level Query 或过滤搜索中，结果形态取决于 API 和输出字段。 |
| `MATCH_*` | 根据有多少个 Struct 元素满足标量谓词来选择 Entity。 | Row-level 过滤。这些操作符本身不返回元素 offset。 |

StructArray 操作符应使用标量子字段。Vector 子字段由向量搜索路径使用，不能作为标量谓词输入。

## 何时使用哪个操作符\{#when-to-use-which-operator}

| 目标 | 使用方式 |
| --- | --- |
| 将 Element-level Vector Search 限制到满足标量条件的元素。 | `element_filter` |
| 在同一个 Struct 元素内匹配多个标量条件。 | `element_filter` |
| 只返回至少有一个 Struct 元素满足谓词的 Entity。 | `MATCH_ANY` |
| 只返回所有 Struct 元素都满足谓词的 Entity。 | `MATCH_ALL` |
| 只返回至少、至多或恰好有 `N` 个 Struct 元素满足谓词的 Entity。 | `MATCH_LEAST`、`MATCH_MOST` 或 `MATCH_EXACT` |

## Element Filter\{#element-filter}

使用 `element_filter(structArrayField, predicate)` 匹配 StructArray Field 中的 Struct 元素。

在谓词内部，使用 `$[subfield]` 引用当前 Struct 元素的标量子字段。

```python
element_filter(chunks, $[section] == "index")
```

当谓词内部使用多个条件时，所有 `$[subfield]` 引用都作用于同一个 Struct 元素：

```python
element_filter(chunks, $[section] == "index" && $[quality_score] > 0.9)
```

将 Entity-level 谓词与 `element_filter` 组合使用时，请把 `element_filter` 放在表达式末尾：

```python
# Correct
category == "index" && element_filter(chunks, $[quality_score] > 0.9)

# Incorrect
element_filter(chunks, $[quality_score] > 0.9) && category == "index"
```

`element_filter` 在一个过滤表达式中只能出现一次。不要在另一个 `element_filter` 中嵌套 `element_filter` 或 `MATCH_*`。

### 按位置访问 array 子字段 \{#access-array-subfields-by-position}

位置路径还可以引用标量 `ARRAY` 子字段：`chunks[0][tags]` 是第一个 Struct 元素的内层数组。它支持带数组字面量的 `==` 和 `!=`，以及 `array_contains`、`array_contains_any`、`array_contains_all` 和 `array_length`。比较操作符、`in`、`like` 和算术运算在其上会被拒绝。

## Match 系列操作符\{#match-family-operators}

当需要根据有多少个 Struct 元素满足谓词来选择 Entity 时，请使用 `MATCH_*` 操作符。

| 操作符 | 含义 |
| --- | --- |
| `MATCH_ANY(field, predicate)` | 至少一个 Struct 元素满足谓词。 |
| `MATCH_ALL(field, predicate)` | 所有 Struct 元素都满足谓词。 |
| `MATCH_LEAST(field, predicate, threshold=N)` | 至少 `N` 个 Struct 元素满足谓词。 |
| `MATCH_MOST(field, predicate, threshold=N)` | 至多 `N` 个 Struct 元素满足谓词。 |
| `MATCH_EXACT(field, predicate, threshold=N)` | 恰好 `N` 个 Struct 元素满足谓词。 |

`MATCH_ANY` 和 `element_filter` 都可以表达至少一个 Struct 元素满足谓词。只需要 Row-level 过滤时，请使用 `MATCH_ANY`。需要 Element-level 约束时，例如过滤哪些 Struct 元素参与 Element-level Vector Search，请使用 `element_filter`。

### MATCH_ANY\{#match-any}

如果 StructArray 中至少一个元素满足谓词，`MATCH_ANY` 的求值结果为 `true`。

```python
MATCH_ANY(chunks, $[section] == "index")
```

对于空 StructArray，`MATCH_ANY` 返回 `false`。

### MATCH_ALL\{#match-all}

如果 StructArray 中每个元素都满足谓词，`MATCH_ALL` 的求值结果为 `true`。

```python
MATCH_ALL(chunks, $[has_code] == true)
```

对于空 StructArray，`MATCH_ALL` 返回 `true`。

### MATCH_LEAST\{#match-least}

如果满足谓词的元素数量大于或等于 `threshold`，`MATCH_LEAST` 的求值结果为 `true`。

```python
MATCH_LEAST(chunks, $[quality_score] > 0.9, threshold=2)
```

对于 `MATCH_LEAST`，`threshold` 必须为正整数。

### MATCH_MOST\{#match-most}

如果满足谓词的元素数量小于或等于 `threshold`，`MATCH_MOST` 的求值结果为 `true`。

```python
MATCH_MOST(chunks, $[has_code] == true, threshold=1)
```

对于 `MATCH_MOST`，`threshold` 可以为 0 或正整数。

### MATCH_EXACT\{#match-exact}

如果满足谓词的元素数量恰好等于 `threshold`，`MATCH_EXACT` 的求值结果为 `true`。

```python
MATCH_EXACT(chunks, $[section] == "filter", threshold=1)
```

对于 `MATCH_EXACT`，`threshold` 可以为 0 或正整数。

## 支持的谓词\{#supported-predicates}

`$[...]` 语法表示当前 Struct 元素的标量值。谓词支持情况取决于标量子字段类型。

| 子字段类型 | Element-level 谓词支持 |
| --- | --- |
| 标量 `ARRAY` 子字段 | 在 `$[tags]` 上支持 `array_contains`、`array_contains_any`、`array_contains_all` 和 `array_length`，以及 `$[tags] is null` / `$[tags] is not null`。比较操作符、`in`、`like` 在 `$[tags]` 上会被拒绝。 |
| 任意 element-nullable 子字段 | `$[subfield] is null` 和 `$[subfield] is not null` 测试当前 Struct 元素中的值是否为 null。在不允许 null 值的子字段上，`is null` 恒为 false。 |
| `BOOL` | 标量谓词，例如 `$[has_code] == true` 或 `!($[has_code] == true)`。避免使用 `$[has_code]` 这样的裸布尔表达式。 |
| `INT8`、`INT16`、`INT32`、`INT64` | 比较、链式范围、`in`、`not in`、后接比较的 `+`、`-`、`*`、`/` 或 `%` 算术表达式，以及逻辑组合。 |
| `FLOAT`、`DOUBLE` | 比较、链式范围、`in`、`not in`、后接比较的 `+`、`-`、`*` 或 `/` 算术表达式，以及逻辑组合。浮点子字段不支持 `%` 操作符。 |
| `VARCHAR` | 字符串比较、链式范围、`in`、`not in`、`like`、`=&#126;`、`!&#126;` 以及逻辑组合。 |
| Vector 子字段 | 除 element-nullable 向量子字段的 `$[emb] is null` / `is not null` 外，不支持作为 `$[...]` 标量谓词输入。请通过 EmbeddingList Search 或 Element-level Vector Search 使用 Vector 子字段。 |

`&&`、`||` 和 `!` 等逻辑操作符适用于谓词表达式。例如，请写成 `!($[has_code] == true)`，而不是 `!$[has_code]`。

## 元素级谓词中的 null 值 \{#null-values-in-element-level-predicates}

element-nullable 子字段可以在某个 Struct 元素中持有 null 值。null 值在 StructArray predicate 中遵循三值逻辑：

- 对 null 子字段值的比较、`in`、`like` 或算术 predicate 结果为 unknown 而非 false。`&&`、`\|\|` 和 `!` 会传播 unknown 结果，因此当 `$[lang]` 为 null 时 `!($[lang] == "en")` 仍为 unknown。

- `element_filter` 只保留 predicate 为 true 的 Struct 元素，unknown 的元素不会被匹配。

- `element_filter` 或 `MATCH_*` 中的 `$[subfield] is null` / `$[subfield] is not null` 用于测试当前 Struct 元素中的值是否为 null；在不允许 null 的子字段上，`is null` 恒为 false。

- element-nullable 向量子字段中的 null 向量不参与搜索。

<NextChannel action="include">

### 查找 StructArray 元素中缺少向量的 Entity\{#find-entities-with-missing-vectors-in-structarray-elements}

假设每个商品将其描述片段存储在一个名为 `chunks` 的 StructArray 字段中。每个分块都有一个名为 `embedding` 的向量子字段，当其向量缺失时允许为 NULL。商品 A 有两个分块，其中一个缺少向量。商品 B 的两个分块都有向量。

有关 Schema 设置，请参阅[在 Struct 元素中允许 NULL 值](./create-struct-array#allow-null-values-in-struct-elements)。

要查找至少有一个分块缺少向量的商品，请将此过滤条件传递给 `query()`。

```text
MATCH_ANY(chunks, $[embedding] IS NULL)
```

`$[embedding]` 表示当前分块中的向量。当商品至少有一个分块的向量为 NULL 时，`MATCH_ANY` 会选择该商品。该查询返回商品 A。

## 在 VARCHAR 子字段上进行文本匹配\{#text-matching-on-varchar-subfields}

在兼容 Milvus v3.0.x 的集群上，同时配置了 `enable_analyzer=True` 和 `enable_match=True` 的标量 `VARCHAR` 子字段支持在 `element_filter` 内以及所有五个 `MATCH_*` 量词（`MATCH_ANY`、`MATCH_ALL`、`MATCH_LEAST`、`MATCH_MOST` 和 `MATCH_EXACT`）中使用 `TEXT_MATCH`、`PHRASE_MATCH` 和 `TEXT_MATCH_FUZZY`。

这些函数接受与顶层 `VARCHAR` 字段相同的 Analyzer 配置和参数——例如 `minimum_should_match`、短语 `slop` 和 `max_edit_distance`（这三个参数都必须是整数）。以下示例是过滤表达式，请将表达式作为字符串传入相应的 API：

```text
# Keyword match with minimum_should_match
element_filter(chunks, TEXT_MATCH($[text], "vector index", minimum_should_match=2))

# A review element must be English AND contain the exact phrase
MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))

# Phrase match with slop combined with another subfield predicate
MATCH_ANY(chunks, $[section] == "index" && PHRASE_MATCH($[text], "vector index", 2))

# Exact count of elements matching a phrase
MATCH_EXACT(chunks, PHRASE_MATCH($[text], "hybrid search", 1), threshold=1)

# Fuzzy text match with max_edit_distance
MATCH_ANY(chunks, TEXT_MATCH_FUZZY($[text], "vectro", max_edit_distance=1))
```

请注意以下行为和约束：

- **同元素条件**：当 `element_filter` 或 `MATCH_*` 谓词通过 `&&` 组合多个子字段条件时，所有条件必须由同一个 Struct 元素满足。`MATCH_ANY(reviews, $[lang] == "en" && PHRASE_MATCH($[body], "new york"))` 仅当某个评论元素的 `lang` 设置为 `"en"` 且其 `body` 包含精确短语 `"new york"` 时，才会选择该 Entity。包含不同正文的英文评论加上另一条正文包含该短语的独立评论，不匹配该过滤条件。

- **逐元素索引与短语隔离**：每个 Struct 元素都会作为其自身的文档，按照元素偏移顺序进行索引。短语位置在各个元素内部相互隔离，因此无论 slop 值如何，短语都不能跨两个独立元素匹配。例如，存储在两个独立元素中的评论正文 `"new"` 和 `"york"` 永远不会满足 `PHRASE_MATCH($[body], "new york")`。

- **NULL 与空数组语义**：NULL 子字段值会保留其元素位置和有效性，并遵循上述元素级 NULL 规则：谓词结果未知，且外层量词会将该元素计为未命中（请参阅[元素级谓词中的 NULL 值](#null-values-in-element-level-predicates)）。空的 StructArray 贡献零个元素，`MATCH_ANY` 在其上返回 `false`，而 `MATCH_ALL` 在其上返回 `true`。

- **新增子字段**：文本匹配也适用于已添加到现有 Collection、并设置了 Analyzer 标志的标量 `VARCHAR` 子字段。早于该子字段的 Struct 元素将被读取为 NULL 值，并且永远不会匹配文本谓词。

- **Analyzer**：请使用 `analyzer_params` 配置单个 Analyzer。StructArray `VARCHAR` 子字段不支持 `multi_analyzer_params`，并且也不支持文本高亮（`LexicalHighlighter`）。

- **作用范围**：文本匹配函数仅支持在 `element_filter` 或 `MATCH_*` 内的 StructArray 标量 `VARCHAR` 子字段上使用。不支持在顶层 `Array<VARCHAR>` 字段、嵌套数组子字段或 `element_filter` / `MATCH_*` 之外的 `$[subfield]` 表达式上使用。

- **旧版 Collection**：在 StructArray 文本匹配支持之前创建、且已存储 `enable_analyzer` 或 `enable_match` 的 `VARCHAR` 子字段将保持不活跃状态。

</NextChannel>

## 不支持的谓词\{#unsupported-predicates}

Element-level `$[...]` 谓词不支持：

<NextChannel action="exclude">

- 文本匹配函数，例如 `text_match(field, "...")` 或 `phrase_match(field, "...")`。

- JSON path 语法、JSON path 上的 `exists`，或 `json_contains`、`json_contains_all`、`json_contains_any` 等 JSON 函数。

- 作用于标量子字段 `$[subfield]` 的 array 容器函数（如 `array_contains`）。标量 ARRAY 子字段除外：其 `$[tags]` 支持 `array_contains`、`array_contains_any`、`array_contains_all` 和 `array_length`，也支持 `$[tags] is null` / `is not null`；但比较操作符、`in`、`like` 及算术运算在 `$[tags]` 上会被拒绝。

- Geometry / GIS 函数。

- Timestamptz 表达式。

- `random_sample(...)`。

- Field-level Vector 谓词。

- 通用过滤函数调用，除非特定函数签名和执行路径明确支持 StructArray Element-level 谓词。

</NextChannel>

<NextChannel action="include">

- JSON path 语法、JSON path 上的 `exists`，或 `json_contains`、`json_contains_all`、`json_contains_any` 等 JSON 函数。

- 作用于标量子字段 `$[subfield]` 的 array 容器函数，例如 `array_contains`、`array_contains_all`、`array_contains_any` 或 `array_length`。请改为在行级谓词中的子字段路径（例如 `chunks[section]`）上使用这些函数。这些函数支持在 `$[tags]` 上用于标量 `ARRAY` 子字段。

- 对数组子字段的下标访问，例如 `$[tags][0]`，以及 `$[tags]` 上的 `like`。

- Geometry / GIS 函数。

- Timestamptz 表达式。

- `random_sample(...)`。

- 字段级向量谓词。

- 通用 filter 函数调用，除非特定函数签名和执行路径明确支持 StructArray 元素级谓词。

</NextChannel>

## 语法规则\{#syntax-rules}

- `MATCH_*` 操作符名称不区分大小写。

- 只在 `element_filter` 或 `MATCH_*` 谓词内部使用 `$[subfield]`。

- 不要将 `$[subfield]` 用作 JSON path、数组容器或 Vector Field 引用。

- 不要在另一个 StructArray 操作符中嵌套 `element_filter` 或 `MATCH_*`。

- 对 `MATCH_LEAST`、`MATCH_MOST` 和 `MATCH_EXACT` 使用具名参数 `threshold=N`。

- 空 StructArray 上的 `MATCH_ANY` 返回 `false`。

- 空 StructArray 上的 `MATCH_ALL` 返回 `true`。

- 仅在 `chunks is null` 这类整个 StructArray Field 上使用 `IS NULL` / `IS NOT NULL`，或在 `element_filter` / `MATCH_*` 中对 `$[subfield]` 使用；不要在 `chunks[section]` 这类子字段路径上使用它们。

## 另请参阅\{#see-also}

- [使用 StructArray 进行过滤搜索](./filtered-search-with-struct-arrays)

- [使用 StructArray 进行基础向量搜索](./search-with-struct-array)

- [为 StructArray Field 创建 Index](./index-struct-array)

- [StructArray 限制](./struct-array-limits)

