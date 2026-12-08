---
title: "Search() | C++"
slug: /cpp/cpp/Vector-Search
sidebar_label: "Search()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "根据指定参数搜索 Collection 并返回结果。 | C++"
type: docx
token: QAA0daStropumHxwdk2cN4LUnPg
sidebar_position: 8
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - zilliz
  - zilliz cloud
  - cloud
  - Search()
  - cppv30
displayed_sidebar: cppSidebar

---

# Search()

**已弃用的重载。** 接受前置 `field_name` 的向量 `Add*` 重载已弃用。请设置一次 `AnnsField()`，然后使用不带 `field_name` 的对应重载。

根据指定参数搜索 Collection 并返回结果。

```cpp
Status Search(const SearchRequest& request, SearchResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = SearchRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .AddBinaryVector(vector)
    .AddFloatVector(vector)
    .AddSparseVector(vector)
    .AddFloat16Vector(vector)
    .AddBFloat16Vector(vector)
    .AddEmbeddedText(text)
    .AddInt8Vector(vector)
    .AddEmbeddingList(emb_list)
    .WithBinaryVectors(vectors)
    .WithFloatVectors(vectors)
    .WithSparseVectors(vectors)
    .WithFloat16Vectors(vectors)
    .WithBFloat16Vectors(vectors)
    .WithEmbeddedTexts(texts)
    .WithInt8Vectors(vectors)
    .WithEmbeddingLists(emb_lists)
    .WithIDs(id_array)
    .WithMetricType(metric_type)
    .AddExtraParam(key, value)
    .WithExtraParams(params)
    .WithLimit(limit)
    .WithFilter(filter)
    .WithAnnsField(ann_field)
    .AddFilterTemplate(key, filter_template)
    .WithFilterTemplates(filter_templates)
    .WithOffset(offset)
    .WithRoundDecimal(round_decimal)
    .WithIgnoreGrowing(ignore_growing)
    .WithGroupByField(field_name)
    .WithGroupSize(group_size)
    .WithStrictGroupSize(strict_group_size)
    .WithRadius(radius)
    .WithRangeFilter(filter)
    .SetRange(range_filter, radius)
    .WithRerank(ranker)
    .WithFunctionChains(function_chains)
    .AddFunctionChain(function_chain)
    .WithTimezone(timezone)
    .WithTimeFields(time_fields)
    .WithHighlighter(highlighter)
    .WithSearchAggregation(aggregation)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，将在整个 Collection 中查询。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，则查询整个 Collection。

- `AddPartitionName(const std::string& partition_name)`

    添加一个 Partition 名称。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    设置输出字段名称。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    设置输出字段名称。

- `AddOutputField(const std::string& output_field)`

    添加一个输出字段。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    设置一致性级别。请参见 [一致性级别](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    设置一致性级别。

- `AddBinaryVector(const std::string& vector)`

    向搜索请求中添加一个二进制向量。此方法会自动将字符串数组转换为 uint8 数组。

- `AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    向搜索请求中添加一个二进制向量。

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    向搜索请求中添加一个浮点向量。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    向搜索请求中添加一个稀疏向量。

- `AddSparseVector(const nlohmann::json& vector)`

    从受支持的 JSON 表示形式向搜索请求中添加一个稀疏向量。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    向搜索请求中添加一个 float16 向量。

- `AddFloat16Vector(const std::vector<float>& vector)`

    向搜索请求中添加一个 float16 向量。浮点值会转换为 float16。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    向搜索请求中添加一个 bfloat16 向量。

- `AddBFloat16Vector(const std::vector<float>& vector)`

    向搜索请求中添加一个 bfloat16 向量。浮点值会转换为 bfloat16。

- `AddEmbeddedText(const std::string& text)`

    向搜索请求中添加文本。仅适用于 BM25 函数。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    向搜索请求中添加一个 int8 向量。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    向搜索请求中添加用于结构体字段的嵌入列表。

- `WithBinaryVectors(const std::vector<std::string>& vectors)`

    为搜索请求指定二进制向量。此方法会自动将字符串数组转换为 uint8 数组。注意：此方法将重置请求中的向量列表。

- `WithBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    为搜索请求指定二进制向量。注意：此方法将重置请求中的向量列表。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    为搜索请求指定浮点向量。注意：此方法将重置请求中的向量列表。

- `WithSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    为搜索请求指定稀疏向量。注意：此方法将重置请求中的向量列表。

- `WithSparseVectors(const std::vector<nlohmann::json>& vectors)`

    从受支持的 JSON 表示形式为搜索请求指定稀疏向量。注意：此方法将重置请求中的向量列表。

- `WithFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 float16 向量。注意：此方法将重置请求中的向量列表。

- `WithFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    为搜索请求指定 float16 向量；浮点输入会转换为 float16。注意：此方法将重置请求中的向量列表。

- `WithBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 bfloat16 向量。注意：此方法将重置请求中的向量列表。

- `WithBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    为搜索请求指定 bfloat16 向量；浮点输入会转换为 bfloat16。注意：此方法将重置请求中的向量列表。

- `WithEmbeddedTexts(std::vector<std::string>&& texts)`

    为搜索请求指定文本。仅适用于 BM25 函数。注意：此方法将重置请求中的向量列表。

- `WithInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 int8 向量。注意：此方法将重置请求中的向量列表。

- `WithEmbeddingLists(std::vector<EmbeddingList>&& emb_lists)`

    为搜索请求指定用于结构体字段的嵌入列表。注意：此方法将重置请求中的向量列表。

- `WithIDs(std::vector<int64_t>&& id_array)`

    设置整数主键，其向量用作搜索目标。注意：不能同时指定 ID 和目标向量。

- `SetIDs(std::vector<int64_t>&& id_array)`

    设置整数主键，其向量用作搜索目标。注意：不能同时指定 ID 和目标向量。

- `WithIDs(std::vector<std::string>&& id_array)`

    设置字符串主键，其向量用作搜索目标。注意：不能同时指定 ID 和目标向量。

- `SetIDs(std::vector<std::string>&& id_array)`

    设置字符串主键，其向量用作搜索目标。注意：不能同时指定 ID 和目标向量。

- `WithMetricType(::milvus::MetricType metric_type)`

    指定度量类型。

- `SetMetricType(::milvus::MetricType metric_type)`

    指定度量类型。

- `AddExtraParam(const std::string& key, const std::string& value)`

    添加额外参数，例如 "nlist"、"ef"。

- `WithExtraParams(const std::unordered_map<std::string, std::string>& params)`

    添加额外参数，例如 "nlist"、"ef"。

- `WithLimit(int64_t limit)`

    设置搜索限制（topk）。注意：此值存储在 ExtraParams 中。

- `SetLimit(int64_t limit)`

    设置搜索限制（topk）。

- `WithFilter(std::string filter)`

    设置过滤表达式。

- `SetFilter(std::string filter)`

    设置过滤表达式。

- `WithAnnsField(const std::string& ann_field)`

    设置 ANN 搜索的目标字段。

- `SetAnnsField(const std::string& ann_field)`

    设置 ANN 搜索的目标字段。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    为过滤表达式中的占位符添加一个值。仅当请求包含非空过滤条件时使用，可避免重复解析较大的字面量值。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    替换过滤表达式使用的所有占位符值。键对应于 \{age\} 或 \{city\} 等占位符；值可以是布尔值、数值、字符串或数组数据。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤模板。

- `WithOffset(int64_t offset)`

    设置偏移量。注意：此值存储在 ExtraParams 中。

- `SetOffset(int64_t offset)`

    设置偏移量。注意：此值存储在 ExtraParams 中。

- `WithRoundDecimal(int64_t round_decimal)`

    设置小数舍入值。

- `SetRoundDecimal(int64_t round_decimal)`

    设置小数舍入值。

- `WithIgnoreGrowing(bool ignore_growing)`

    设置是否忽略 growing 的标志。

- `SetIgnoreGrowing(bool ignore_growing)`

    设置是否忽略 growing 的标志。

- `WithGroupByField(const std::string& field_name)`

    设置分组字段值。

- `SetGroupByField(const std::string& field_name)`

    设置分组字段值。

- `WithGroupSize(int64_t group_size)`

    设置分组大小值。

- `SetGroupSize(int64_t group_size)`

    设置分组大小值。

- `WithStrictGroupSize(bool strict_group_size)`

    设置严格分组大小标志。

- `SetStrictGroupSize(bool strict_group_size)`

    设置严格分组大小标志。

- `WithRadius(double radius)`

    设置范围半径。注意：此值存储在 ExtraParams 中。

- `SetRadius(double value)`

    设置范围半径。注意：此值存储在 ExtraParams 中。

- `WithRangeFilter(double filter)`

    设置范围过滤条件。注意：此值存储在 ExtraParams 中。

- `SetRangeFilter(double value)`

    设置范围过滤条件。注意：此值存储在 ExtraParams 中。

- `SetRange(double range_filter, double radius)`

    同时设置范围过滤条件和半径。`radius` 设定搜索的外边界，而 `range_filter` 可选择用于定义内边界，从而创建一个距离范围，向量必须落在此范围内才被视为匹配。注意：此值存储在 ExtraParams 中。

- `WithRerank(const FunctionScorePtr& ranker)`

    设置重排器。允许多种重排函数，例如 Boost/Decay/Model, 等。请阅读 [Boost Ranker](https://milvus.io/docs/boost-ranker.md) 及其同级页面。

- `SetRerank(const FunctionScorePtr& ranker)`

    设置重排器。允许多种重排函数，例如 Boost/Decay/Model, 等。有关更多信息，请阅读文档：https://milvus.io/docs/boost-ranker.md

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置用于对搜索结果进行后处理的函数链。[Function](./Function-Function) 链和重排不能一起使用。请参见 [FunctionChain](./FunctionChain-FunctionChain)。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置函数链。[Function](./Function-Function) 链和重排不能一起使用。

- `AddFunctionChain(const FunctionChain& function_chain)`

    添加用于对搜索结果进行后处理的函数链。[Function](./Function-Function) 链和重排不能一起使用。

- `WithTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。有关更多信息，请阅读 [为搜索临时设置时区](https://milvus.io/docs/single-vector-search.md#Temporarily-set-a-timezone-for-a-search)。

- `SetTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。注意：此值存储在 ExtraParams 中。

- `TimeFields() const`

    获取要从 Timestamptz 字段中提取的时间戳元素。返回逗号分隔的列表，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `SetTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `WithTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `WithHighlighter(const HighlighterPtr& highlighter)`

    设置搜索高亮器。请参见 [Highlighter](./Highlighter-Highlighter)。

- `SetHighlighter(const HighlighterPtr& highlighter)`

    设置搜索高亮器。请参见 [Highlighter](./Highlighter-Highlighter)。

- `WithSearchAggregation(const SearchAggregationPtr& aggregation)`

    设置搜索聚合设置。请参见 [SearchAggregation](./Vector-SearchAggregation)。

- `SetSearchAggregation(const SearchAggregationPtr& aggregation)`

    设置搜索聚合设置。请参见 [SearchAggregation](./Vector-SearchAggregation)。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对搜索结果排序的字段。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对搜索结果排序的字段。

- `AddOrderByField(OrderByField order_by_field)`

    添加用于对搜索结果排序的字段。

### 查询向量类型\{#query-vector-types}

请求接受一种与目标字段的 [DataType](./Collections-DataType) 匹配的查询向量表示形式。请使用对应的添加方法或批量构建方法；这些属于查询输入，而非 Collection 列数据。

<table>
   <tr>
     <th><p>Schema [DataType](./Collections-DataType)</p></th>
     <th><p>请求方法</p></th>
     <th><p>C++ 表示形式</p></th>
     <th><p>说明</p></th>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR</p></td>
     <td><p>AddFloatVector(), WithFloatVectors()</p></td>
     <td><p>std::vector&lt;float&gt;</p></td>
     <td><p>稠密 float 向量。</p></td>
   </tr>
   <tr>
     <td><p>BINARY_VECTOR</p></td>
     <td><p>AddBinaryVector(), WithBinaryVectors()</p></td>
     <td><p>二进制字节或字符串便捷输入</p></td>
     <td><p>使用专用的二进制向量表示形式。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR</p></td>
     <td><p>AddSparseVector(), WithSparseVectors()</p></td>
     <td><p>std::map\<uint32_t, float> 或支持的 JSON 形式</p></td>
     <td><p>稀疏索引值对。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT16_VECTOR</p></td>
     <td><p>AddFloat16Vector(), WithFloat16Vectors()</p></td>
     <td><p>std::vector&lt;uint16_t&gt; 或可转换的 float 向量</p></td>
     <td><p>float 重载会执行转换。</p></td>
   </tr>
   <tr>
     <td><p>BFLOAT16_VECTOR</p></td>
     <td><p>AddBFloat16Vector(), WithBFloat16Vectors()</p></td>
     <td><p>std::vector&lt;uint16_t&gt; 或可转换的 float 向量</p></td>
     <td><p>float 重载会执行转换。</p></td>
   </tr>
   <tr>
     <td><p>INT8_VECTOR</p></td>
     <td><p>AddInt8Vector(), WithInt8Vectors()</p></td>
     <td><p>std::vector&lt;int8_t&gt;</p></td>
     <td><p>稠密有符号字节向量。</p></td>
   </tr>
   <tr>
     <td><p>[Function](./Function-Function) 或结构体字段输入</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string or EmbeddingList</p></td>
     <td><p>对于支持的函数，使用嵌入文本；对于结构体字段 ANN 搜索，使用嵌入列表。</p></td>
   </tr>
</table>

- `SetSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段数据载荷使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的载荷形式，请参见该页面。

### EmbeddingList\{#embeddinglist}

请参见 [EmbeddingList](./Vector-EmbeddingList)。

### SearchResults\{#searchresults}

`SearchResponse::Results()` 为完整搜索调用返回一个 `SearchResults` 对象。`SearchResults` 为每个查询向量包含一个 `SingleResult`，并保持查询向量的顺序。

通过在 `SearchResponse` 或 `HybridSearchResponse` 上调用 `Results()` 可返回此类的实例。

```cpp
SearchResults();
explicit SearchResults(std::vector<SingleResult>&& results);
```

**方法：**

- `const std::vector<SingleResult>& Results() const`

    为每个查询向量返回一个 `SingleResult`，顺序与向量添加到请求中的顺序一致。

- `const std::vector<float>& Recalls() const`

    每个查询向量的召回率值。仅当搜索在 Zilliz Cloud 实例上运行且 `enable_recall_calculation` 设置为 `true` 时才会填充。否则该向量为空。

#### SearchResponse 统计信息\{#searchresponse-statistics}

`SearchResponse` 对象提供描述搜索开销的执行统计信息。

**方法：**

- `int64_t Cost() const`

    以成本单位返回搜索的执行成本，未报告时为 -1。

- `int64_t ScannedRemoteBytes() const`

    返回从远程存储扫描的字节数。

- `int64_t ScannedTotalBytes() const`

    返回扫描的总字节数。

- `float CacheHitRatio() const`

    返回缓存命中率，值为 0.0 到 1.0 之间的数值。

- `uint64_t SessionTs() const`

    返回搜索的会话时间戳，用于保证会话内的一致性。

- `const AggregationBuckets& AggregationBuckets() const`

    返回按搜索查询分组的聚合桶。外层向量遵循查询顺序；没有桶的查询会保留空内层向量，使其索引与搜索请求保持一致。请参见 [SearchAggregation](./Vector-SearchAggregation)。

#### SingleResult\{#singleresult}

`SingleResult` 包含一个查询向量的 top-k 命中结果，包括分数、主键和请求的输出字段。`SearchResults` 是包含这些按查询划分结果的外层 Collection。

```cpp
struct SingleResult {
    SingleResult(const std::string& pk_name, const std::string& score_name,
                 std::vector<FieldDataPtr>&& output_fields,
                 const std::set<std::string>& output_names);
};

using SingleResultPtr = std::shared_ptr<SingleResult>;
```

**方法：**

- `const std::vector<float>& Scores() const`

    返回此查询向量的相似度分数或距离。

- `IDArray Ids() const`

    返回命中结果的主键值。如果需要保留主键字段类型，请优先使用 OutputField()。

- `const std::string& PrimaryKeyName() const`

    返回服务器报告的主键字段名称。

- `const std::string& ScoreName() const`

    返回结果的分数字段名称，包括任何用于避免冲突的前缀。

- `FieldDataPtr OutputField(const std::string& name) const`

    按名称返回一个请求的输出字段；模板重载会将其转换为请求的具体 [FieldData](./Vector-FieldData) 类型。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    以 FieldDataPtr 值的形式返回所有请求的输出字段。

- `const std::set<std::string>& OutputFieldNames() const`

    返回请求的输出字段的名称。

- `Status OutputRows(EntityRows& rows) const`

    将所有命中结果实例化为行式 Entity 数据。

- `Status OutputRow(int i, EntityRow& row) const`

    按从 0 开始的索引实例化一个命中结果。

- `uint64_t GetRowCount() const`

    返回此结果中的命中数量。

- `Status OutputHighlightResult(int i, HighlightResults& result) const`

    返回一行的高亮结果。如果索引越界，返回 `INVALID_ARGUMENT`。

- `SingleResult& WithHighlightResults(std::vector<HighlightResults>&& highlight_results)`

    设置此搜索结果中每个字段的高亮结果。

- `void Clear()`

    清除结果数据。

- `Status FilterRows(const std::vector<uint64_t>& keep_indices)`

    仅保留索引位于 `keep_indices` 中的行，丢弃其余行。用于搜索迭代器的客户端分页过滤器。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

#### 输出字段类型\{#output-field-types}

请求的 Entity 字段通过 `FieldDataPtr` 返回。具体的 `XxxFieldData` 类型遵循字段的 Schema [DataType](./Collections-DataType)；使用 `OutputField(name)` 获取基指针，或使用 `OutputField<T>(name)` 进行带检查的共享指针转换。

指针约定为 `XxxFieldDataPtr = std::shared_ptr<XxxFieldData>`。此结果表示形式由搜索和查询接口共用，不会使指针别名成为单独的 API 页面。

### FunctionScore\{#functionscore}

请参见 [FunctionScore](./Vector-FunctionScore)。

## 示例\{#example}

演示如何使用 C++ SDK 调用 Search()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::SearchRequest();
milvus::SearchResponse response;
util::CheckStatus(client->Search(request, response));
```
