---
title: "HybridSearch() | C++"
slug: /cpp/cpp/Vector-HybridSearch
sidebar_label: "HybridSearch()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "根据给定参数对 Collection 执行混合搜索并返回结果。 | C++"
type: docx
token: EHmkdGRrlooizbxSZ8wc9CYgnAb
sidebar_position: 3
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - HybridSearch()
  - cppv30
displayed_sidebar: cppSidebar

---

# HybridSearch()

根据给定参数对 Collection 执行混合搜索并返回结果。

```cpp
Status HybridSearch(const HybridSearchRequest& request, HybridSearchResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = HybridSearchRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .WithSubRequests(requests)
    .AddSubRequest(request)
    .WithRerank(rerank)
    .WithFunctionChains(function_chains)
    .AddFunctionChain(function_chain)
    .WithLimit(limit)
    .WithOffset(offset)
    .WithRoundDecimal(round_decimal)
    .WithIgnoreGrowing(ignore_growing)
    .AddExtraParam(key, value)
    .WithTimeFields(time_fields)
    .WithGroupByField(field_name)
    .WithGroupSize(group_size)
    .WithStrictGroupSize(strict_group_size);
```

### HybridSearchRequest\{#hybridsearchrequest}

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，如果为空则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，如果为空则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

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

    设置一致性级别。有关详情，请参阅[一致性级别](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    设置一致性级别。

- `WithSubRequests(std::vector<SubSearchRequestPtr>&& requests)`

    设置子搜索请求。

- `SetSubRequests(std::vector<SubSearchRequestPtr>&& requests)`

    设置子搜索请求。

- `AddSubRequest(const SubSearchRequestPtr& request)`

    添加子搜索请求。

- `WithRerank(const FunctionPtr& rerank)`

    设置 rerank，例如 RRF/Weighted 函数。请参阅 [Weighted Ranker](https://milvus.io/docs/weighted-ranker.md) 及其同级页面。

- `SetRerank(const FunctionPtr& rerank)`

    设置 rerank，例如 RRF/Weighted 函数。阅读文档了解更多信息：https://milvus.io/docs/reranking.md

- `WithLimit(int64_t limit)`

    设置搜索数量上限（topk）。

- `SetLimit(int64_t limit)`

    设置搜索数量上限（topk）。

- `WithOffset(int64_t offset)`

    设置偏移量。注意：该值存储在 ExtraParams 中。

- `SetOffset(int64_t offset)`

    设置偏移量。注意：该值存储在 ExtraParams 中。

- `WithRoundDecimal(int64_t round_decimal)`

    设置舍入小数位数。

- `SetRoundDecimal(int64_t round_decimal)`

    设置舍入小数位数。

- `WithIgnoreGrowing(bool ignore_growing)`

    设置是否忽略 growing 的标志。

- `SetIgnoreGrowing(bool ignore_growing)`

    设置是否忽略 growing 的标志。

- `AddExtraParam(const std::string& key, const std::string& value)`

    添加额外参数，例如 "nlist"、"ef"。

- `WithGroupByField(const std::string& field_name)`

    设置分组字段值。

- `SetGroupByField(const std::string& field_name)`

    设置分组字段值。

- `WithGroupSize(int64_t group_size)`

    设置分组大小值。

- `SetGroupSize(int64_t group_size)`

    设置分组大小值。

- `WithStrictGroupSize(bool strict_group_size)`

    设置是否启用严格分组大小的标志。

- `SetStrictGroupSize(bool strict_group_size)`

    设置是否启用严格分组大小的标志。

- `TimeFields() const`

    获取要从 Timestamptz 字段中提取的时间戳元素。返回逗号分隔的列表，例如 `"year, month, day"`。注意：该值存储在 ExtraParams 中。

- `SetTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：该值存储在 ExtraParams 中。

- `WithTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：该值存储在 ExtraParams 中。

### SubSearchRequest\{#subsearchrequest}

```cpp
SubSearchRequest()
    .WithAnnsField(field_name)
    .WithLimit(limit)
    .WithFilter(filter)
    .WithMetricType(metric_type)
    .WithTimezone(tz)
    .AddFloatVector(vector)       // or any Add*/With* vector method
    .WithFloatVectors(vectors);   // batch assignment
```

**请求方法：**

- `WithAnnsField(const std::string& ann_field)`

    设置 ANN 搜索的目标字段。

- `WithLimit(int64_t limit)`

    设置此子搜索的搜索数量上限（topk）。

- `SetLimit(int64_t limit)`

    设置搜索数量上限（topk）。

- `WithFilter(std::string filter)`

    设置此子搜索的过滤表达式。

- `WithMetricType(milvus::MetricType metric_type)`

    指定此子搜索的度量类型。

- `WithTimezone(const std::string& timezone)`

    设置时区；该设置对 Timestamptz 字段生效。

**继承的向量方法**（均返回 `SubSearchRequest&` 以支持链式调用）：

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    追加一个稠密浮点向量。

- `AddBinaryVector(const std::string& vector)`

    追加一个二进制向量；字符串重载会将字符串转换为二进制字节。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    从索引-值数据追加一个稀疏向量。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    追加一个 float16 向量。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    追加一个 bfloat16 向量。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    追加一个稠密 int8 向量。

- `AddEmbeddedText(const std::string& text)`

    为支持的文本嵌入函数（例如 BM25）追加嵌入文本。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    为结构字段 ANN 搜索添加嵌入列表。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    批量设置稠密浮点向量。

- `WithSparseVectors(...)`、`WithFloat16Vectors(...)` 等。

    对应添加方法的批量变体。

### 查询向量类型\{#query-vector-types}

每个 `SubSearchRequest` 接受一种与目标字段的 [数据类型](./Collections-DataType) 相匹配的查询向量表示形式。请使用相应的添加或批量构建器方法；这些是查询输入，而不是 Collection 的列数据负载。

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
     <td><p>稠密浮点向量。</p></td>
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
     <td><p>std::map\<uint32_t, float> 或受支持的 JSON 形式</p></td>
     <td><p>稀疏索引-值对。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT16_VECTOR</p></td>
     <td><p>AddFloat16Vector(), WithFloat16Vectors()</p></td>
     <td><p>std::vector&lt;uint16_t&gt; 或可转换的浮点向量</p></td>
     <td><p>浮点重载会执行转换。</p></td>
   </tr>
   <tr>
     <td><p>BFLOAT16_VECTOR</p></td>
     <td><p>AddBFloat16Vector(), WithBFloat16Vectors()</p></td>
     <td><p>std::vector&lt;uint16_t&gt; 或可转换的浮点向量</p></td>
     <td><p>浮点重载会执行转换。</p></td>
   </tr>
   <tr>
     <td><p>INT8_VECTOR</p></td>
     <td><p>AddInt8Vector(), WithInt8Vectors()</p></td>
     <td><p>std::vector&lt;int8_t&gt;</p></td>
     <td><p>稠密有符号字节向量。</p></td>
   </tr>
   <tr>
     <td><p>[Function](./Function-Function) 或结构字段输入</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string 或 EmbeddingList</p></td>
     <td><p>对受支持的函数使用嵌入文本，对结构字段 ANN 搜索使用嵌入列表。</p></td>
   </tr>
</table>

- `SetSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `AddFunctionChain(const FunctionChain& function_chain)`

    添加一个重新排序函数链。函数链和 rerank 不能同时使用。请参阅 [FunctionChain](./FunctionChain-FunctionChain)。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置应用于混合搜索结果的重新排序函数链。函数链和 rerank 不能同时使用。

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置应用于混合搜索结果的重新排序函数链。函数链和 rerank 不能同时使用。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段负载使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的负载形式，请参阅该页面。

### EmbeddingList\{#embeddinglist}

请参阅 [EmbeddingList](./Vector-EmbeddingList)。

### SearchResults\{#searchresults}

`SearchResponse::Results()` 针对完整的搜索调用返回一个 `SearchResults` 对象。`SearchResults` 为每个查询向量包含一个 `SingleResult`，并保持查询向量的顺序。

此类通过在 `SearchResponse` 或 `HybridSearchResponse` 上调用 `Results()` 返回。

```cpp
SearchResults();
explicit SearchResults(std::vector<SingleResult>&& results);
```

**方法：**

- `const std::vector<SingleResult>& Results() const`

    按查询向量返回一个 `SingleResult`，顺序与向量添加到请求中的顺序相同。

- `const std::vector<float>& Recalls() const`

    每个查询向量的召回率值。仅当在将 `enable_recall_calculation` 设置为 `true` 的 Zilliz Cloud 实例上运行搜索时才会填充。否则，该向量为空。

#### SearchResponse 统计信息\{#searchresponse-statistics}

`HybridSearchResponse` 对象提供执行统计信息，用于描述搜索的成本。

**方法：**

- `int64_t Cost() const`

    返回搜索的执行成本（以成本单位计），未报告时为 -1。

- `int64_t ScannedRemoteBytes() const`

    返回从远程存储扫描的字节数。

- `int64_t ScannedTotalBytes() const`

    返回扫描的总字节数。

- `float CacheHitRatio() const`

    返回缓存命中率，值介于 0.0 和 1.0 之间。

- `uint64_t SessionTs() const`

    返回搜索的会话时间戳，用于保证会话内的一致性。

- `const AggregationBuckets& AggregationBuckets() const`

    返回按搜索查询分组的聚合桶。外层向量遵循查询顺序；没有桶的查询会保留空的内层向量，使其索引与搜索请求保持一致。请参阅 [SearchAggregation](./Vector-SearchAggregation)。

#### SingleResult\{#singleresult}

`SingleResult` 包含一个查询向量的 top-k 个命中结果，包括分数、主键和请求的输出字段。`SearchResults` 是包含这些按查询结果的外部 Collection。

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

    返回该查询向量的相似度分数或距离。

- `IDArray Ids() const`

    返回命中结果的主键值。如果必须保留主键字段类型，请优先使用 OutputField()。

- `const std::string& PrimaryKeyName() const`

    返回服务器报告的主键字段名称。

- `const std::string& ScoreName() const`

    返回结果的分数-字段名称，包括任何用于避免冲突的前缀。

- `FieldDataPtr OutputField(const std::string& name) const`

    按名称返回一个所请求的输出字段；模板重载会将其转换为所请求的具体 [FieldData](./Vector-FieldData) 类型。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    以 FieldDataPtr 值的形式返回所有请求的输出字段。

- `const std::set<std::string>& OutputFieldNames() const`

    返回所请求输出字段的名称。

- `Status OutputRows(EntityRows& rows) const`

    将所有命中结果物化为面向行的 Entity 数据。

- `Status OutputRow(int i, EntityRow& row) const`

    按从零开始的索引物化一个命中结果。

- `uint64_t GetRowCount() const`

    返回此结果中的命中数量。

- `Status OutputHighlightResult(int i, HighlightResults& result) const`

    返回一行的突出显示结果。如果索引超出范围，则返回 `INVALID_ARGUMENT`。

- `SingleResult& WithHighlightResults(std::vector<HighlightResults>&& highlight_results)`

    设置此搜索结果各字段的突出显示结果。

- `void Clear()`

    清除结果数据。

- `Status FilterRows(const std::vector<uint64_t>& keep_indices)`

    仅保留索引位于 `keep_indices` 中的行，丢弃其余行。用于搜索迭代器的客户端分页过滤器。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

#### 输出字段类型\{#output-field-types}

请求的 Entity 字段通过 `FieldDataPtr` 返回。具体的 `XxxFieldData` 类型遵循字段的 Schema [数据类型](./Collections-DataType)；使用 `OutputField(name)` 获取基类指针，或使用 `OutputField<T>(name)` 获取经过检查的共享指针转换。

指针约定为 `XxxFieldDataPtr = std::shared_ptr<XxxFieldData>`。此结果表示形式由搜索和查询接口共用，指针别名并不会因此成为单独的 API 页面。

## 示例\{#example}

演示如何通过 C++ SDK 使用 HybridSearch()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::HybridSearchRequest();
milvus::HybridSearchResponse response;
util::CheckStatus(client->HybridSearch(request, response));
```
