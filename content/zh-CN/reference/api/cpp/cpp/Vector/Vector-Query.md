---
title: "Query() | C++"
slug: /cpp/cpp/Vector-Query
sidebar_label: "Query()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "根据一组条件进行查询，返回与查询条件完全匹配的记录列表。 | C++"
type: docx
token: LtZhdRryBo4vAwxHJmDcbsKvnhK
sidebar_position: 5
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - zilliz
  - Zilliz Cloud
  - 云
  - Query()
  - cppv30
displayed_sidebar: cppSidebar

---

# Query()

根据一组条件进行查询，返回与查询条件完全匹配的记录列表。

```cpp
Status Query(const QueryRequest& request, QueryResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = QueryRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .AddPartitionName(partition_name)
    .WithOutputFields(output_field_names)
    .AddOutputField(output_field)
    .WithConsistencyLevel(consistency_level)
    .WithFilter(filter)
    .AddFilterTemplate(key, filter_template)
    .WithFilterTemplates(filter_templates)
    .WithIDs(int64_id_array)
    .WithIDs(string_id_array)
    .WithLimit(limit)
    .WithOffset(offset)
    .WithIgnoreGrowing(ignore_growing)
    .AddExtraParam(key, value)
    .WithTimezone(timezone)
    .WithTimeFields(time_fields)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field)
    .WithGroupByFields(group_by_fields);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，若为空则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，若为空则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，将在整个 Collection 中进行查询。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，将查询整个 Collection。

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

- `WithFilter(std::string filter)`

    设置过滤表达式。

- `SetFilter(std::string filter)`

    设置过滤表达式。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    为过滤表达式中的占位符添加一个值。仅在请求包含非空过滤条件时使用，可避免重复解析较大的字面量值。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    替换过滤表达式使用的所有占位符值。键对应于 \{age\} 或 \{city\} 等占位符；值可以是布尔值、数值、字符串或数组数据。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤模板。更多信息请阅读文档：https://milvus.io/docs/filtering-templating.md#Filter-Templating

- `WithIDs(std::vector<int64_t>&& id_array)`

    设置要返回其记录的整数主键。注意：IDs 和 filter 不能同时设置。

- `SetIDs(std::vector<int64_t>&& id_array)`

    设置要查询的整数 ID。注意：IDs 和 filter 不能同时设置。

- `WithIDs(std::vector<std::string>&& id_array)`

    设置要返回其记录的字符串主键。注意：IDs 和 filter 不能同时设置。

- `SetIDs(std::vector<std::string>&& id_array)`

    设置要查询的字符串 ID。注意：IDs 和 filter 不能同时设置。

- `WithLimit(int64_t limit)`

    设置 limit 值，仅在表达式为空时可用。注意：此值存储在 ExtraParams 中。

- `SetLimit(int64_t limit)`

    设置 limit 值，仅在表达式为空时可用。注意：此值存储在 ExtraParams 中。

- `WithOffset(int64_t offset)`

    设置 offset 值，仅在表达式为空时可用。注意：此值存储在 ExtraParams 中。

- `SetOffset(int64_t offset)`

    设置 offset 值，仅在表达式为空时可用。注意：此值存储在 ExtraParams 中。

- `WithIgnoreGrowing(bool ignore_growing)`

    设置是否忽略正在增长的 Segment。注意：此值存储在 ExtraParams 中。

- `SetIgnoreGrowing(bool ignore_growing)`

    设置是否忽略正在增长的 Segment。注意：此值存储在 ExtraParams 中。

- `AddExtraParam(const std::string& key, const std::string& value)`

    添加额外参数。

- `WithTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。注意：此值存储在 ExtraParams 中。

- `SetTimezone(const std::string& timezone)`

    设置时区，对 Timestamptz 字段生效。注意：此值存储在 ExtraParams 中。

- `TimeFields() const`

    获取要从 Timestamptz 字段中提取的时间戳元素。返回以逗号分隔的列表，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `SetTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `WithTimeFields(const std::string& time_fields)`

    设置要从 Timestamptz 字段中提取的时间戳元素，例如 `"year, month, day"`。注意：此值存储在 ExtraParams 中。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对查询结果排序的字段。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对查询结果排序的字段。

- `AddOrderByField(OrderByField order_by_field)`

    添加一个用于对查询结果排序的字段。

- `SetSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `SetGroupByFields(std::vector<std::string>&& group_by_fields)`

    设置用于对查询结果分组的字段。

- `WithGroupByFields(std::vector<std::string>&& group_by_fields)`

    设置用于对查询结果分组的字段。

**返回值：**

*[Status](./Client-Status)*

返回一个指示操作是否成功的状态。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段载荷使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的载荷形式，请参见该页面。

### QueryResults\{#queryresults}

此类保存由 `Query()` 调用返回的列式结果数据。您可以通过 `QueryResponse` 对象上的 `Results()` 访问该数据。

```cpp
const QueryResults& results = response.Results();
```

**方法：**

- `FieldDataPtr GetFieldByName(const std::string& name)`

    **已弃用。** 返回指定名称的输出字段。请改用 `OutputField()`。

- `FieldDataPtr OutputField(const std::string& name) const`

    以 `FieldDataPtr` 形式返回指定名称的输出字段。可使用 `std::dynamic_pointer_cast<Int64FieldData>(results.OutputField("id"))` 将其转换为具体类型。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    按服务端返回的顺序返回所有输出字段。

- `const std::set<std::string>& OutputFieldNames() const`

    返回查询中请求的输出字段名称集合。

- `Status OutputRows(EntityRows& rows) const`

    将所有结果行转换为类 JSON 的行映射向量，并将其存储在 `rows` 中。

- `Status OutputRow(int i, EntityRow& row) const`

    将索引为 `i` 的行转换为类 JSON 的行映射。

- `uint64_t GetRowCount() const`

    返回的行数。当查询使用 `count(*)` 时，此方法返回聚合计数。

- `const std::vector<std::vector<int64_t>>& ElementIndices() const`

    每行的元素索引。每个内部列表保存匹配 `element_filter` 查询的 Entity 内的元素偏移量；普通查询会将其留空。查询迭代器则会将每个 Entity 展开为每个匹配元素一行，并附加 `offset` 列，因此其交付的页面不携带元素索引。

- `void Clear()`

    清除结果数据。

#### QueryResponse 统计信息\{#queryresponse-statistics}

`QueryResponse` 对象提供描述查询开销的执行统计信息。

**方法：**

- `int64_t Cost() const`

    以成本单位返回查询的执行成本；未报告时返回 -1。

- `int64_t ScannedRemoteBytes() const`

    返回从远程存储中扫描的字节数。

- `int64_t ScannedTotalBytes() const`

    返回扫描的字节总数。

- `float CacheHitRatio() const`

    返回介于 0.0 和 1.0 之间的缓存命中率。

- `uint64_t SessionTs() const`

    返回查询的会话时间戳，用于保证会话内的一致性。

#### 输出字段类型\{#output-field-types}

请求的 Entity 字段通过 `FieldDataPtr` 返回。具体的 `XxxFieldData` 类型遵循字段的 Schema [DataType](./Collections-DataType)；请使用 `OutputField(name)` 获取基类指针，或使用 `OutputField<T>(name)` 进行带检查的共享指针转换。

指针命名约定为 `XxxFieldDataPtr = std::shared_ptr<XxxFieldData>`。此结果表示形式由搜索和查询接口共用，指针别名不会因此成为单独的 API 页面。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 调用 Query()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::QueryRequest();
milvus::QueryResponse response;
util::CheckStatus(client->Query(request, response));
```
