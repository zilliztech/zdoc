---
title: "StructArray 限制"
description: "StructArray 支持范围涵盖 Schema 定义、insert payload、Index、Search mode，以及 StructArray 专用 Filter。在生产中依赖 StructArray 行为前，请使用本文作为限制参考。"
---

# StructArray 限制

StructArray 支持范围涵盖 Schema 定义、insert payload、Index、Search mode，以及 StructArray 专用 Filter。在生产中依赖 StructArray 行为前，请使用本文作为限制参考。

大多数 StructArray 限制来自三个方面：StructArray Schema 模型、为 Vector subfield 选择的 Search mode，以及 Collection 运行所在的 Zilliz Cloud 版本。

## 限制概览 \{#limits-at-a-glance}

| 范围 | 限制 |
| --- | --- |
| Schema 形状 | Struct 只能用作 Array Field 的 element type。不支持将 Struct 作为顶层 Collection Field。 |
| Subfield Schema | 同一个 StructArray Field 中的所有 Struct 元素共享一个预定义 Struct Schema。 |
| Capacity | `max_capacity` 是必需的，并限制一个 Entity 可以在 StructArray Field 中存储多少个 Struct 元素。 |
| Subfield 变更 | 可向现有 StructArray Field 添加 element-nullable 子字段，或从中删除单个子字段。 |
| Subfield path | 对 Index、Search 目标、Output Field 和 Filter 使用 `chunks[emb]` 等 `structArray[subfield]` path。不要使用 `chunks.emb`。 |
| Insert 形状 | 将 StructArray Field 作为对象数组插入。不要在 insert payload 内使用路径语法。 |
| Vector Index | 一个 Vector Field 或 Vector subfield 只能接受一个 Index。EmbeddingList Search 和 Element-level Search 请使用独立的 Vector subfield。 |
| Functions | StructArray Field 内部的 Field 或 subfield 不支持 Field function。 |
| Nullable Field | Nullable StructArray Field 的行级 null 作用于整个 Field。此外，子字段可允许单个 Struct 元素中的 null：标量或向量子字段设置 `nullable=True`，array 子字段设置 `element_nullable=True`。Struct 元素本身不能为 null。 |
| Dynamic add Field | 向现有 Collection 添加 StructArray Field 受版本限制，并要求新增 Field 为 Nullable。 |
| 嵌套 subfield | Struct 可以包含一层嵌套的标量 array 子字段。任何情况下都不支持嵌套 `Struct`、`ArrayOfStruct` 和 JSON 子字段，内层数组不能持有向量。 |

## Schema 限制 \{#schema-limits}

| 限制 | 详情 |
| --- | --- |
| Struct 不是顶层 Field type。 | 使用 `datatype=DataType.ARRAY`、`element_type=DataType.STRUCT` 和 `struct_schema` 创建 StructArray Field。 |
| 所有元素共享一个 Schema。 | StructArray Field 中的每个 Struct 元素都遵循相同的 subfield 列表和 subfield 数据类型。 |
| `max_capacity` 是必需的。 | 一个 Entity 中 Struct 元素数量不能超过 StructArray Field 配置的 `max_capacity`。 |
| 子字段可变更。 | 可向现有 StructArray Field 添加 element-nullable 子字段，或按路径（如 `chunks[lang]`）删除单个子字段。不能删除最后一个子字段、Collection 的最后一个向量字段或被 Function 使用的子字段。 |
| 嵌套 Struct 不受支持。 | Struct 可以包含一层嵌套的标量 array 子字段；不支持嵌套 `Struct`、`ArrayOfStruct` 或 JSON 子字段，内层数组不能持有向量。 |
| StructArray 内部不支持 Function。 | 不要为 StructArray Field 或其 subfield 定义 Field function。 |
| 标量 array 子字段有各自的 `max_capacity`。 | 标量 array 子字段为其内层数组声明 `max_capacity`；Struct 元素的内层数组超过该子字段声明的容量时会被拒绝。各子字段的值无需一致。该值必须大于 0 且不超过 `proxy.maxArrayCapacity`（默认 4096）。 |
| StructArray Field 的 Field 属性受限。 | 对 StructArray Field 或其子字段路径调用 `alter_collection_field()` 仅接受 `mmap.enabled`、`field.description` 和 `warmup`；其他属性（如 `max_capacity`、`max_length`）会被拒绝。 |
| subfield 不支持文本分析。 | 在 Struct 子字段上设置 `enable_match` 或 `enable_analyzer` 会被拒绝。文本索引只为顶层 Field 构建。 |

<NextChannel action="exclude">

| 限制 | 详情 |
| --- | --- |
| Struct 不是顶层 Field type。 | 使用 `datatype=DataType.ARRAY`、`element_type=DataType.STRUCT` 和 `struct_schema` 创建 StructArray Field。 |
| 所有元素共享一个 Schema。 | StructArray Field 中的每个 Struct 元素都遵循相同的 subfield 列表和 subfield 数据类型。 |
| `max_capacity` 是必需的。 | 一个 Entity 中 Struct 元素数量不能超过 StructArray Field 配置的 `max_capacity`。 |
| 子字段可变更。 | 可向现有 StructArray Field 添加 element-nullable 子字段，或按路径（如 `chunks[lang]`）删除单个子字段。不能删除最后一个子字段、Collection 的最后一个向量字段或被 Function 使用的子字段。 |
| 嵌套 Struct 不受支持。 | Struct 可以包含一层嵌套的标量 array 子字段；不支持嵌套 `Struct`、`ArrayOfStruct` 或 JSON 子字段，内层数组不能持有向量。 |
| StructArray 内部不支持 Function。 | 不要为 StructArray Field 或其 subfield 定义 Field function。 |
| 标量 array 子字段有各自的 `max_capacity`。 | 标量 array 子字段为其内层数组声明 `max_capacity`；Struct 元素的内层数组超过该子字段声明的容量时会被拒绝。各子字段的值无需一致。该值必须大于 0 且不超过 `proxy.maxArrayCapacity`（默认 4096）。 |
| StructArray Field 的 Field 属性受限。 | 对 StructArray Field 或其子字段路径调用 `alter_collection_field()` 仅接受 `mmap.enabled`、`field.description` 和 `warmup`；其他属性（如 `max_capacity`、`max_length`）会被拒绝。 |
| 仅标量 `VARCHAR` 子字段支持文本匹配。 | 在兼容 Milvus v3.0.x 的集群上，标量 `VARCHAR` 子字段同时设置 `enable_analyzer=True` 和 `enable_match=True` 后，支持 `TEXT_MATCH`、`PHRASE_MATCH` 和 `TEXT_MATCH_FUZZY`。Zilliz Cloud 会自动构建文本索引。 |

</NextChannel>

<NextChannel action="include">

| 限制 | 详情 |
| --- | --- |
| Struct 不是顶层 Field type。 | 使用 `datatype=DataType.ARRAY`、`element_type=DataType.STRUCT` 和 `struct_schema` 创建 StructArray Field。 |
| 所有元素共享一个 Schema。 | StructArray Field 中的每个 Struct 元素都遵循相同的 subfield 列表和 subfield 数据类型。 |
| `max_capacity` 是必需的。 | 一个 Entity 中 Struct 元素数量不能超过 StructArray Field 配置的 `max_capacity`。 |
| 标量 `ARRAY` 子字段具有各自独立的 `max_capacity`。 | 标量 `ARRAY` 子字段会为其内部数组声明 `max_capacity`，如果 Struct 元素的内部数组超过该子字段声明的容量，Zilliz Cloud 会拒绝该元素。不同子字段的值无需保持一致。该值必须大于 0，且不得超过 `proxy.maxArrayCapacity`（默认值为 4096）。 |
| 子字段可变更。 | 可向现有 StructArray Field 添加 element-nullable 子字段，或按路径删除子字段（例如 `chunks[lang]`）。不能删除 StructArray Field 的最后一个子字段、Collection 中的最后一个向量 Field，或 Function 正在使用的子字段。 |
| 不支持嵌套 Struct。 | Struct 不能包含嵌套的 `Struct`、`ArrayOfStruct` 或 JSON 子字段。Struct 可以包含一层嵌套的标量 `ARRAY` 子字段。`ARRAY` 子字段不能存储向量。 |
| StructArray 内不支持 Function。 | 请勿为 StructArray Field 或其子字段定义 Field Function。 |
| StructArray Field 上的 Field 属性受限。 | StructArray Field 或子字段路径上的 `alter_collection_field()` 仅接受 `mmap.enabled`、`field.description` 和 `warmup`。其他属性（如 `max_capacity` 和 `max_length`）会被拒绝。 |
| 文本匹配仅适用于标量 `VARCHAR` 子字段。 | 在兼容 Milvus v3.0.x 的集群上，同时配置了 `enable_analyzer=True` 和 `enable_match=True` 的标量 `VARCHAR` 子字段支持 `TEXT_MATCH`、`PHRASE_MATCH` 和 `TEXT_MATCH_FUZZY`。Zilliz Cloud 会自动构建文本索引。 |

</NextChannel>

关于 Schema 创建示例，请参阅 [创建 StructArray Field](./create-struct-array)。

## 支持的 subfield 数据类型 \{#supported-subfield-data-types}

StructArray subfield 会映射到物理上的数组式存储。下表列出支持和不支持的物理类型。

| Struct subfield 物理类型 | 支持情况 | 说明 |
| --- | --- | --- |
| `Array<Array>` | 支持 | 将子字段定义为 `DataType.ARRAY`，设置标量 `element_type` 和内层数组的 `max_capacity`。每个 Struct 元素持有一个内层数组。在子字段上设置 `nullable=True` 允许内层数组为 null，设置 `element_nullable=True` 允许内层数组中的值为 null。 |
| `Array<Bool>` | 支持 | 将 subfield 定义为 `DataType.BOOL`。 |
| `Array<Int8/Int16/Int32/Int64>` | 支持 | 将 subfield 定义为 `DataType.INT8`、`DataType.INT16`、`DataType.INT32` 或 `DataType.INT64`。 |
| `Array<Float/Double>` | 支持 | 将 subfield 定义为 `DataType.FLOAT` 或 `DataType.DOUBLE`。 |
| `Array<VarChar>` | 支持 | 将 subfield 定义为 `DataType.VARCHAR` 并设置 `max_length`。 |
| `ArrayOfVector<FloatVector>` | 支持 | 将 subfield 定义为 `DataType.FLOAT_VECTOR` 并设置 `dim`。 |
| `ArrayOfVector<Float16Vector>` | 支持 | 将 subfield 定义为 `DataType.FLOAT16_VECTOR` 并设置 `dim`。 |
| `ArrayOfVector<BFloat16Vector>` | 支持 | 将 subfield 定义为 `DataType.BFLOAT16_VECTOR` 并设置 `dim`。 |
| `ArrayOfVector<Int8Vector>` | 支持 | 将 subfield 定义为 `DataType.INT8_VECTOR` 并设置 `dim`。 |
| `ArrayOfVector<BinaryVector>` | 支持 | 将 subfield 定义为 `DataType.BINARY_VECTOR` 并设置 `dim`。 |
| `ArrayOfVector<SparseFloatVector>` | 不支持 | StructArray Field 不支持 Sparse vector subfield。 |
| `Array<String>` | 不支持 | 使用 `VARCHAR`，不要使用 `String`。 |
| `Array<JSON>` | 不支持 | StructArray Field 不支持 JSON subfield。 |
| `Array<Geometry>` | 不支持 | StructArray Field 不支持 Geometry subfield 和 GIS function。 |
| `Array<Text>` | 不支持 | StructArray Field 不支持 Text subfield。 |
| `Array<Timestamptz>` | 不支持 | StructArray Field 不支持 Timestamptz subfield 和 time-specific expression。 |
| 嵌套的 `Array`、`ArrayOfVector`、`Struct` 或 `ArrayOfStruct` | 不支持 | StructArray Field 不支持嵌套数组、Vector 数组、Struct 或 Array-of-Struct subfield。 |

## Nullable 和 dynamic schema 限制 \{#nullable-and-dynamic-schema-limits}

Nullable StructArray 行为和动态添加 StructArray Field 都受版本限制。

| 能力 | 限制 |
| --- | --- |
| Nullable StructArray Field | 仅在包含 Nullable StructArray 和 Nullable Vector 数组支持的版本中可用。 |
| Python 中的 null value | 在 Python 中使用 `None` 插入 null StructArray value。不要使用 `Null` 或 `null`。 |
| Null 作用范围 | Null 作用于整个 StructArray Field。例如，只有当 `chunks` 为 Nullable 时，`chunks=None` 才有效。 |
| 部分为 null 的 StructArray value | 当 StructArray Field 包含有效数组值时，不要在同一个 value 中混合 null subfield array 和有效 subfield array。 |
| Dynamic add StructArray Field | 仅在包含 dynamic StructArray Field 支持的版本中可用。 |
| Dynamic add 的 Nullable 要求 | 向现有 Collection 添加的 StructArray Field 必须是 Nullable，因为已有 Entity 没有新 Field 的值。 |
| Dynamic add 后的已有 Entity | 已有 Entity 会在新增 StructArray Field 的所有 subfield 上返回 `null`。 |
| 元素级 null（Element-level null） | 标量、向量或 array 子字段可允许单个 Struct 元素中的该子字段为 null：标量或向量子字段设置 `nullable=True`，array 子字段设置 `element_nullable=True`。行级 `nullable` 仍来自 StructArray 父 Field；在子字段上设置 `nullable=True` 启用的是元素级 null，而非行级 null。 |
| 可省略子字段 | element-nullable 子字段可以在 Struct 元素中省略，Milvus 会为其存储 null。非 element-nullable 子字段必须出现在每个 Struct 元素中。 |
| Dynamic add 子字段 | 向现有 StructArray Field 添加的子字段必须以 `nullable=True` 创建；array 子字段还需 `element_nullable=True`。已有 Entity 的新子字段在每个 Struct 元素中返回 null，StructArray Field 为 null 的 Entity 保持 null。已有子字段不能事后改为元素级 null（element_nullable）。 |

在兼容 Milvus v3.0.x 的 Dedicated 和湖检索型中，Nullable StructArray Field 和动态添加 StructArray Field 可用。Nullable Vector 数组、元素级 null 值、标量 Array 子字段，以及对现有 StructArray Field 的子字段增删，在兼容 Milvus v3.0.x 的 Dedicated 集群上可用，但 湖检索型暂不支持这些能力。

关于 Nullable StructArray Field 的插入示例，请参阅 [向 StructArray Field 插入数据](./insert-struct-array)。

## 插入限制 \{#insert-limits}

| 限制 | 详情 |
| --- | --- |
| Payload 结构 | 将 StructArray Field 作为 Struct 对象数组插入，例如 `chunks: [{"text": "...", "emb": [...]}]`。 |
| Subfield 名称 | 在每个 Struct 对象内部使用 `text` 和 `emb` 等 subfield 名称，不要使用 `chunks[text]` 等 path。 |
| Schema 对齐 | 每个 Struct 元素都必须匹配 Struct Schema。element-nullable 子字段可在 Struct 元素中省略或设置为 `null`。 |
| 容量 | 一个 Entity 中 Struct 元素数量不能超过 `max_capacity`。 |
| Vector dimension | Vector 值必须匹配对应 Vector subfield 配置的 `dim`。 |
| 搜索模式重复 | 如果同时需要 EmbeddingList Search 和 Element-level Search，请将 Vector 写入两个独立的 Vector subfield。 |

## Index 和 metric 限制 \{#index-and-metric-limits}

StructArray Vector subfield 可以为 EmbeddingList Search 或 Element-level Search 创建 Index。同一个 Vector subfield 不能同时使用两个 metric 类型族，因为每个 Vector Field 或 Vector subfield 只能接受一个 Index。

| Search mode | Metric 类型族 | 结果层级 |
| --- | --- | --- |
| EmbeddingList Search | `MAX_SIM`、`MAX_SIM_COSINE`、`MAX_SIM_IP`、`MAX_SIM_L2`，或 binary `MAX_SIM_*` metric | Entity 级结果。 |
| Element-level Search | `L2`、`IP`、`COSINE`、`HAMMING` 或 `JACCARD` 等常规 Vector metric | Element-level 结果，可包含匹配元素偏移量。 |

同时需要两种模式时，请使用独立的 Vector subfield。例如，使用 `chunks[emb_list_vector]` 做 EmbeddingList Search，使用 `chunks[emb]` 做 Element-level Search。

规划 Collection Schema 时，StructArray Vector subfield 会计入 Vector subfield。请确保 Vector Field 和 Vector subfield 总数符合目标版本和服务层级的限制。

StructArray Field 也计入 Collection 级字段数上限 `proxy.maxFieldNum`（默认 256）：每个 StructArray Field 计为 1 加上其子字段的数量，动态字段（`$meta`）不计入。向现有 Collection 添加 Field 时同样受此限制。

element-nullable 向量子字段仅支持使用常规向量度量进行元素级搜索。`MAX_SIM*` 度量、EmbeddingList 索引和 EmbeddingList 搜索在其上会被拒绝，`AUTOINDEX` 也不会为其选择 `MAX_SIM*` 度量。null 向量不参与搜索。element-nullable 子字段和标量 array 子字段不支持标量索引。

关于支持的 Index type 和 metric type matrix，请参阅 [为 StructArray Field 创建 Index](./index-struct-array)。

## Search 限制 \{#search-limits}

| Search 行为 | 支持情况和限制 |
| --- | --- |
| Basic EmbeddingList Search | 支持在使用 `MAX_SIM*` metric 创建 Index 的 StructArray Vector subfield 上执行。返回 Entity 级结果。 |
| Basic Element-level Search | 支持在使用常规 Vector metric 创建 Index 的 StructArray Vector subfield 上执行。可以返回匹配元素偏移量。 |
| Range Search | 根据目标版本的 Search mode 和 Index/metric 支持情况而定。对于 Element-level StructArray request 的 Hybrid Search range 行为，请检查目标版本。 |
| Grouping Search | Element-level Grouping Search 可以返回偏移量。Element-level StructArray request 的 Hybrid Search group-by 行为受版本限制。 |
| Hybrid Search | 只有目标版本支持对应搜索组合时，Hybrid Search request 才可以包含 StructArray Vector subfield request。每个 request 仍遵循已创建 Index 的 Vector subfield metric 类型族。 |
| Offset output | 偏移量可用于 Element-level Search 结果。EmbeddingList Search 返回 Entity 级结果，并且不以元素偏移量作为主要结果单元。 |

## Filter 和 operator 限制 \{#filter-and-operator-limits}

StructArray Scalar Filtering 由 `element_filter` 和 `MATCH_*` family 等 StructArray operator 处理。详细 predicate support matrix 请参阅 [StructArray 操作符](./struct-array-filtering)。

概括来说：

<NextChannel action="exclude">

- 只在 StructArray operator 内部使用 `$[subfield]`。

- 使用 Scalar subfield 编写 Scalar predicate。

- 不要将 Vector subfield 用作 `$[...]` Scalar predicate 输入。

- StructArray 元素级 predicate 不支持 JSON path syntax、JSON function、text match function、Geometry / GIS function 和 Timestamptz expression。标量 array 子字段支持在 `$[tags]` 上使用 `array_contains`、`array_contains_any`、`array_contains_all` 和 `array_length`，且每种子字段类型都支持 `$[subfield] is null` / `is not null`。

- Struct 元素中的 null 子字段值会使元素 predicate 为 unknown 而非 false。`element_filter` 只保留 predicate 为 true 的元素，`MATCH_*` 将 unknown 元素计为未命中。详情参见[StructArray 操作符](./struct-array-filtering)。

- 优先使用 `$[has_code] == true` 等显式布尔比较，而不是裸布尔表达式。

</NextChannel>

<NextChannel action="include">

- 只在 StructArray operator 内部使用 `$[subfield]`。

- 行级过滤表达式也可以直接引用 StructArray 路径：`chunks[0][section]` 用于访问单个元素位置，`array_length(chunks)` 用于获取元素数量，`array_contains(chunks[section], ...)` 用于获取跨元素的子字段值，`chunks is null` 可用于可为空的 StructArray 字段。

- 使用 Scalar subfield 编写 Scalar predicate。

- 不要将 Vector subfield 用作 `$[...]` Scalar predicate 输入。

- StructArray 元素级 predicate 不支持 JSON path syntax、JSON function、Geometry / GIS function 和 Timestamptz expression。标量 `ARRAY` 子字段支持在 `$[subfield]` 上使用 `array_contains`、`array_contains_any`、`array_contains_all` 和 `array_length`，且 `$[subfield] is null` / `is not null` 支持用于每种子字段类型。

- 在兼容 Milvus v3.0.x 的集群上，只有同时设置了 `enable_analyzer=True` 和 `enable_match=True` 的标量 `VARCHAR` 子字段才支持 `TEXT_MATCH`、`PHRASE_MATCH` 和 `TEXT_MATCH_FUZZY`。嵌套数组子字段不支持这些函数。如果在支持 StructArray 文本匹配之前的版本中为 `VARCHAR` 子字段设置了 Analyzer 标志，升级后这些标志仍不会生效。

- Struct 元素中的 null 子字段值会使元素 predicate 变为 unknown，而不是 false。`element_filter` 仅保留 predicate 为 true 的元素，`MATCH_*` 将 unknown 元素计为未命中。有关详细信息，请参见 [StructArray operator](./struct-array-filtering)。

- 建议使用显式的布尔比较，例如 `$[has_code] == true`，而不是裸露的布尔表达式。

</NextChannel>

<a id="import-limits"></a>
<a id="Import-limits"></a>

## 导入和存储限制\{#import-and-storage-limits}

| 限制 | 详情 |
| --- | --- |
| 源文件格式 | JSON、JSONL、CSV 和 Parquet 文件可以携带 StructArray 字段。NumPy 文件会为每个顶层字段保存一个文件，无法提供 StructArray 数据；对于包含 StructArray 字段的 Collection，请使用 JSON、CSV 或 Parquet 文件。有关文件形态，请参见[准备源数据](./use-bulkwriter#structarray-fields-in-source-files)。 |
| 备份和快照导入 | 对于包含元素可为 null 的子字段或标量 `ARRAY` 子字段的 Collection，Binlog 导入（例如备份恢复）和快照源导入会被拒绝。 |

## StructArray 特性矩阵\{#structarray-features-across-cluster-types}

下表详细比较了 External Collection 和 Managed Collection 在 StructArray 字段相关操作上的区别。

| 特性 | Dedicated / Managed Coll. | On-Demand / Managed Coll. | On-Demand / External Coll. |
| --- | --- | --- | --- |
| 创建带 StructArray 字段的 Collection | ✅ | ✅ | ❌ |
| 插入、Upsert 及部分更新 | ✅ | ❌ | ❌ |
| 在带 StructArray 的 Collection 中执行批量导入 | ✅ | ✅ | ❌ |
| 元素级搜索，包括 Range、Grouping 及混合搜索 | ✅ | ✅ | ❌ |
| ELEMENT_FILTER 和 MATCH family | ✅ | ✅ | ❌ |
| EmbeddingList 搜索 (MAX_SIM) | ✅ | ✅ | ❌ |
| 添加 StructArray 字段 (须为 Nullable) | ✅ | ✅ | ❌ |
| 删除 StructArray 字段 | ✅ | ✅ | ❌ |
| 元素子字段可为空 | ✅ | ❌ | ❌ |
| 向 StructArray 字段中添加子字段 | ✅ | ❌ | ❌ |
| 删除子字段 | ✅ | ❌ | ❌ |

<NextChannel action="include">

有关备份和恢复流程，请参见 [Milvus Backup](https://milvus.io/docs/milvus_backup_overview.md)。

</NextChannel>

## 相关页面 \{#related-pages}

- 要创建 StructArray Field，请阅读 [创建 StructArray Field](./create-struct-array)。

- 要插入数据，请阅读 [向 StructArray Field 插入数据](./insert-struct-array)。

- 要创建 Vector 和 Scalar Index，请阅读 [为 StructArray Field 创建 Index](./index-struct-array)。

- 要查看 StructArray Filter syntax，请阅读 [StructArray 操作符](./struct-array-filtering)。

