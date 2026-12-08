---
title: "SearchIterator() | C++"
slug: /cpp/cpp/Vector-SearchIterator
sidebar_label: "SearchIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "创建按批次返回向量搜索结果的迭代器。迭代器使用期间，请保持 MilvusClientV2 连接。结果顺序无法保证。由于 SDK 会在内部设置主键字段名，因此该请求可变。 | C++"
type: docx
token: UJArdNCrIoKR78xBrKqcwtgUnQc
sidebar_position: 9
keywords: 
  - Serverless 向量 Database
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - SearchIterator()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# SearchIterator()

**已弃用的重载。** 接受前导 `field_name` 的向量 `Add*` 重载已弃用。请设置一次 `AnnsField()`，然后使用不带 `field_name` 的相应重载。

创建一个迭代器，以批量方式返回向量搜索结果。迭代器使用期间，请保持 MilvusClientV2 连接。结果顺序无法保证。该请求是可变的，因为 SDK 会在内部设置主键字段名。

```cpp
Status SearchIterator(SearchIteratorRequest& request, SearchIteratorPtr& response)
```

<Admonition type="info" icon="📘" title="Notes">

迭代器使用期间，请勿断开 MilvusClientV2。返回 Entity 的顺序无法保证。有关更多信息，请阅读 [此文档](https://milvus.io/docs/with-iterators.md)。

</Admonition>

## 请求语法\{#request-syntax}

```cpp
auto request = SearchIteratorRequest()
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

    设置一致性级别。[一致性级别](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    设置一致性级别。

- `AddBinaryVector(const std::string& vector)`

    向搜索请求添加二进制向量。此方法会自动将字符串数组转换为 uint8 数组。

- `AddBinaryVector(const BinaryVecFieldData::ElementT& vector)`

    向搜索请求添加二进制向量。

- `AddFloatVector(const FloatVecFieldData::ElementT& vector)`

    向搜索请求添加 float 向量。

- `AddSparseVector(const SparseFloatVecFieldData::ElementT& vector)`

    向搜索请求添加稀疏向量。

- `AddSparseVector(const nlohmann::json& vector)`

    从支持的 JSON 表示形式向搜索请求添加稀疏向量。

- `AddFloat16Vector(const Float16VecFieldData::ElementT& vector)`

    向搜索请求添加 float16 向量。

- `AddFloat16Vector(const std::vector<float>& vector)`

    向搜索请求添加 float16 向量。float 值会转换为 float16。

- `AddBFloat16Vector(const BFloat16VecFieldData::ElementT& vector)`

    向搜索请求添加 bfloat16 向量。

- `AddBFloat16Vector(const std::vector<float>& vector)`

    向搜索请求添加 bfloat16 向量。float 值会转换为 bfloat16。

- `AddEmbeddedText(const std::string& text)`

    向搜索请求添加文本。仅适用于 BM25 函数。

- `AddInt8Vector(const Int8VecFieldData::ElementT& vector)`

    向搜索请求添加 int8 向量。

- `AddEmbeddingList(EmbeddingList&& emb_list)`

    向 struct 字段上的搜索请求添加嵌入列表。

- `WithBinaryVectors(const std::vector<std::string>& vectors)`

    为搜索请求指定二进制向量。此方法会自动将字符串数组转换为 uint8 数组。注意：此方法会重置请求的向量列表。

- `WithBinaryVectors(std::vector<BinaryVecFieldData::ElementT>&& vectors)`

    为搜索请求指定二进制向量。注意：此方法会重置请求的向量列表。

- `WithFloatVectors(std::vector<FloatVecFieldData::ElementT>&& vectors)`

    为搜索请求指定 float 向量。注意：此方法会重置请求的向量列表。

- `WithSparseVectors(std::vector<SparseFloatVecFieldData::ElementT>&& vectors)`

    为搜索请求指定稀疏向量。注意：此方法会重置请求的向量列表。

- `WithSparseVectors(const std::vector<nlohmann::json>& vectors)`

    从支持的 JSON 表示形式为搜索请求指定稀疏向量。注意：此方法会重置请求的向量列表。

- `WithFloat16Vectors(std::vector<Float16VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 float16 向量。注意：此方法会重置请求的向量列表。

- `WithFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    为搜索请求指定 float16 向量；float 输入会转换为 float16。注意：此方法会重置请求的向量列表。

- `WithBFloat16Vectors(std::vector<BFloat16VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 bfloat16 向量。注意：此方法会重置请求的向量列表。

- `WithBFloat16Vectors(const std::vector<std::vector<float>>& vectors)`

    为搜索请求指定 bfloat16 向量；float 输入会转换为 bfloat16。注意：此方法会重置请求的向量列表。

- `WithEmbeddedTexts(std::vector<std::string>&& texts)`

    为搜索请求指定文本。仅适用于 BM25 函数。注意：此方法会重置请求的向量列表。

- `WithInt8Vectors(std::vector<Int8VecFieldData::ElementT>&& vectors)`

    为搜索请求指定 int8 向量。注意：此方法会重置请求的向量列表。

- `WithEmbeddingLists(std::vector<EmbeddingList>&& emb_lists)`

    为 struct 字段上的搜索请求指定嵌入列表。注意：此方法会重置请求的向量列表。

- `WithMetricType(::milvus::MetricType metric_type)`

    指定度量类型。

- `SetMetricType(::milvus::MetricType metric_type)`

    指定度量类型。

- `AddExtraParam(const std::string& key, const std::string& value)`

    添加额外参数，例如“nlist”、“ef”。

- `WithExtraParams(const std::unordered_map<std::string, std::string>& params)`

    添加额外参数，例如“nlist”、“ef”。

- `WithLimit(int64_t limit)`

    设置搜索限制（topk）。注意：该值存储在 ExtraParams 中。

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

    为过滤表达式中的占位符添加一个值。仅当请求具有非空过滤条件时使用，可避免重复解析大型字面量值。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    替换过滤表达式使用的所有占位符值。键对应 \{age\} 或 \{city\} 等占位符；值可以是布尔值、数值、字符串或数组数据。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤模板。

- `WithOffset(int64_t offset)`

    设置偏移值。注意：该值存储在 ExtraParams 中。

- `SetOffset(int64_t offset)`

    设置偏移值。注意：该值存储在 ExtraParams 中。

- `WithRoundDecimal(int64_t round_decimal)`

    设置小数舍入值。

- `SetRoundDecimal(int64_t round_decimal)`

    设置小数舍入值。

- `WithIgnoreGrowing(bool ignore_growing)`

    设置忽略增长数据的标志。

- `SetIgnoreGrowing(bool ignore_growing)`

    设置忽略增长数据的标志。

- `WithGroupByField(const std::string& field_name)`

    设置用于分组的字段值。

- `SetGroupByField(const std::string& field_name)`

    设置用于分组的字段值。

- `WithGroupSize(int64_t group_size)`

    设置分组大小值。

- `SetGroupSize(int64_t group_size)`

    设置分组大小值。

- `WithStrictGroupSize(bool strict_group_size)`

    设置严格分组大小标志。

- `SetStrictGroupSize(bool strict_group_size)`

    设置严格分组大小标志。

- `WithRadius(double radius)`

    设置范围半径。注意：该值存储在 ExtraParams 中。

- `SetRadius(double value)`

    设置范围半径。注意：该值存储在 ExtraParams 中。

- `WithRangeFilter(double filter)`

    设置范围过滤条件。注意：该值存储在 ExtraParams 中。

- `SetRangeFilter(double value)`

    设置范围过滤条件。注意：该值存储在 ExtraParams 中。

- `SetRange(double range_filter, double radius)`

    同时设置范围过滤条件和半径。`radius` 设定搜索的外边界，而 `range_filter` 可选择用于定义内边界，从而创建一个距离范围，向量必须落在该范围内才会被视为匹配。注意：该值存储在 ExtraParams 中。

- `WithRerank(const FunctionScorePtr& ranker)`

    设置重排器。支持 Boost/Decay/Model, 等多种重排函数。请阅读 [Boost Ranker](https://milvus.io/docs/boost-ranker.md) 及其同级页面。

- `SetRerank(const FunctionScorePtr& ranker)`

    设置重排器。支持 Boost/Decay/Model, 等多种重排函数。有关更多信息，请阅读文档：https://milvus.io/docs/boost-ranker.md

- `WithFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置用于后处理搜索结果的函数链。[Function](./Function-Function) 链和重排不能一起使用。请参见 [FunctionChain](./FunctionChain-FunctionChain)。

- `SetFunctionChains(std::vector<FunctionChain>&& function_chains)`

    设置函数链。[Function](./Function-Function) 链和重排不能一起使用。

- `AddFunctionChain(const FunctionChain& function_chain)`

    添加一个用于后处理搜索结果的函数链。[Function](./Function-Function) 链和重排不能一起使用。

- `WithTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。有关搜索的更多信息，请阅读 [临时设置时区](https://milvus.io/docs/single-vector-search.md#Temporarily-set-a-timezone-for-a-search)。

- `SetTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。注意：该值存储在 ExtraParams 中。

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

    添加一个用于对搜索结果排序的字段。

### 查询向量类型\{#query-vector-types}

该请求接受一种与目标字段 [DataType](./Collections-DataType) 匹配的查询向量表示形式。请使用相应的添加方法或批量构建器方法；这些是查询输入，而不是 Collection 列载荷。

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
     <td><p>[Function](./Function-Function) 或 struct 字段输入</p></td>
     <td><p>AddEmbeddedText() / WithEmbeddedTexts(); AddEmbeddingList() / WithEmbeddingLists()</p></td>
     <td><p>std::string 或 EmbeddingList</p></td>
     <td><p>支持的函数使用内嵌文本，struct 字段 ANN 搜索使用嵌入列表。</p></td>
   </tr>
</table>

- `SetSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用程序级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用程序级行级安全主体。

- `SetExternalFilterFunc(const std::function<Status(SingleResult&)>& func)`

    设置客户端分页过滤器，在迭代器返回每一页命中结果之前对该页应用此过滤器。

- `SetPkSchema(const FieldSchema& schema)`

    设置用于正确转义迭代器分页值的主键 Schema。

- `SetCollectionID(int64_t id)`

    在服务器端缓存行为需要时，设置用于迭代器分页的显式 Collection ID。

- `SetBatchSize(int64_t batch_size)`

    设置每个迭代器页中请求的记录数。

**返回：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段载荷使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的载荷形式，请参见该页面。

### EmbeddingList\{#embeddinglist}

请参见 [EmbeddingList](./Vector-EmbeddingList)。

### FunctionScore\{#functionscore}

请参见 [FunctionScore](./Vector-FunctionScore)。

### 输出字段类型\{#output-field-types}

请求的 Entity 字段通过 `FieldDataPtr` 返回。具体的 `XxxFieldData` 类型遵循该字段的 Schema [DataType](./Collections-DataType)；使用 `OutputField(name)` 获取基类指针，或使用 `OutputField<T>(name)` 获取经过检查的共享指针转换。

指针约定为 XxxFieldDataPtr = std::shared_ptr&lt;XxxFieldData&gt;。搜索结果接口使用此结果表示形式，这并不意味着这些指针别名是独立的 API 页面。

### Iterator\{#iterator}

抽象基类。请勿直接实例化它；请使用下面的 SearchIterator 别名。

```cpp
template <typename T>
class Iterator {
 public:
    virtual Status Next(T& results) = 0;
    virtual Status Cursor(QueryIteratorCursor& cursor) const;
};
```

- `virtual Status Next(T& results) = 0`

- `virtual Status Cursor(QueryIteratorCursor& cursor) const`

    将当前位置捕获为可恢复游标。仅 QueryIterator 支持此功能；SearchIterator 返回 `StatusCode::NOT_SUPPORTED`。请参见 [QueryIterator](./Vector-QueryIterator) 页面上的 [QueryIteratorCursor](./Vector-QueryIterator#queryiteratorcursor) 文档。

### SearchIterator\{#searchiterator}

迭代 `SearchIterator()` 调用返回的 `SingleResult` 批次。每次调用 `Next()` 都会用下一批命中项填充一个 `SingleResult`。

```cpp
using SearchIterator    = Iterator<SingleResult>;
using SearchIteratorPtr = std::shared_ptr<SearchIterator>;
```

通过 `MilvusClientV2::SearchIterator(SearchIteratorRequest&, SearchIteratorPtr&)` 获取。

**异常处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详细信息。

## 示例\{#example}

演示如何通过 C++ SDK 使用 SearchIterator()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::SearchIteratorRequest();
milvus::SearchIteratorPtr response;
util::CheckStatus(client->SearchIterator(request, response));
```
