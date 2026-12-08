---
title: "QueryIterator() | C++"
slug: /cpp/cpp/Vector-QueryIterator
sidebar_label: "QueryIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "根据过滤表达式获取基于一个或多个标量字段的 QueryIterator 对象。迭代器使用期间请勿断开 MilvusClientV2。请在请求中指定主键字段名。 | C++"
type: docx
token: T4HRdSHCboHtR4xmvxqcekTvnX7
sidebar_position: 6
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - QueryIterator()
  - cppv30
displayed_sidebar: cppSidebar

---

# QueryIterator()

根据过滤表达式获取基于一个或多个标量字段的 QueryIterator 对象。迭代器使用期间请勿断开 MilvusClientV2 连接。请在请求中指定主键字段名。

```cpp
Status QueryIterator(QueryIteratorRequest& request, QueryIteratorPtr& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = QueryIteratorRequest()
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
    .WithLimit(limit)
    .WithOffset(offset)
    .WithIgnoreGrowing(ignore_growing)
    .AddExtraParam(key, value)
    .WithTimezone(timezone)
    .WithOrderByFields(order_by_fields)
    .AddOrderByField(order_by_field)
    .WithReduceStopForBest(reduce_stop_for_best)
    .WithGroupByFields(group_by_fields)
    .WithCursor(cursor);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；若其为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；若其为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，则会在整个 Collection 中查询。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，则会在整个 Collection 中查询。

- `AddPartitionName(const std::string& partition_name)`

    添加 Partition 名称。

- `WithOutputFields(std::set<std::string>&& output_field_names)`

    设置输出字段名。

- `SetOutputFields(std::set<std::string>&& output_field_names)`

    设置输出字段名。

- `AddOutputField(const std::string& output_field)`

    添加输出字段。

- `WithConsistencyLevel(ConsistencyLevel consistency_level)`

    设置一致性级别。[一致性级别](https://milvus.io/docs/consistency.md#Consistency-Level)。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    设置一致性级别。

- `WithFilter(std::string filter)`

    设置过滤表达式。

- `SetFilter(std::string filter)`

    设置过滤表达式。

- `AddFilterTemplate(std::string key, const nlohmann::json& filter_template)`

    为过滤表达式中的占位符添加一个值。仅当请求包含非空过滤器时才会使用，可避免重复解析较大的字面量值。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    替换过滤表达式使用的所有占位符值。键对应 \{age\} 或 \{city\} 等占位符；值可以是布尔值、数值、字符串或数组数据。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤模板。更多信息请阅读文档：https://milvus.io/docs/filtering-templating.md#Filter-Templating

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

    设置时区，仅对 Timestamptz 字段生效。注意：此值存储在 ExtraParams 中。

- `SetTimezone(const std::string& timezone)`

    设置时区，仅对 Timestamptz 字段生效。注意：此值存储在 ExtraParams 中。

- `WithOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对查询结果排序的字段。

- `SetOrderByFields(std::vector<OrderByField>&& order_by_fields)`

    设置用于对查询结果排序的字段。

- `AddOrderByField(OrderByField order_by_field)`

    添加用于对查询结果排序的字段。

- `WithReduceStopForBest(bool reduce_stop_for_best)`

    设置内部检索策略的标志。

- `SetReduceStopForBest(bool reduce_stop_for_best)`

    设置内部检索策略的标志。

- `SetSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全策略的强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全策略的强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `SetGroupByFields(std::vector<std::string>&& group_by_fields)`

    设置用于对查询结果分组的字段。

- `WithGroupByFields(std::vector<std::string>&& group_by_fields)`

    设置用于对查询结果分组的字段。

- `SetExternalFilterFunc(const std::function<Status(SingleResult&)>& func)`

    设置应用于每个返回的命中结果页的客户端页面过滤器。仅 `SearchIterator` 支持此回调；对于查询迭代器，此回调不执行任何操作。

- `SetPkSchema(const FieldSchema& schema)`

    设置用于正确转义迭代器分页值的主键 Schema。

- `SetCollectionID(int64_t id)`

    当服务器端缓存行为需要时，为迭代器分页设置显式 Collection ID。

- `SetBatchSize(int64_t batch_size)`

    设置每个迭代器页请求的记录数。

- `Cursor() (*const QueryIteratorCursor*)`

    获取先前捕获的游标，用于从其位置恢复分页。未设置游标时返回 `nullptr`。

- `SetCursor(const QueryIteratorCursor& cursor)`

    设置先前捕获的游标，以从其位置恢复分页。

- `WithCursor(const QueryIteratorCursor& cursor)`

    设置先前捕获的游标，以从其位置恢复分页。恢复时会忽略请求中的 `Offset`：游标已经定位到已消费行之后。恢复元素过滤迭代器需要重新提供相同的 `element_filter(...)` 表达式，否则游标的元素偏移量会被静默丢弃。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段载荷使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的载荷形式，请参见该页面。

### QueryResults\{#queryresults}

此类保存由 `Query()` 调用返回的列式结果数据。可通过 `QueryResponse` 对象的 `Results()` 访问。

```cpp
const QueryResults& results = response.Results();
```

**方法：**

- `FieldDataPtr OutputField(const std::string& name) const`

    以 `FieldDataPtr` 形式返回指定名称的输出字段。使用 `std::dynamic_pointer_cast<Int64FieldData>(results.OutputField("id"))` 转换为具体类型。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    按服务器返回的顺序返回所有输出字段。

- `const std::set<std::string>& OutputFieldNames() const`

    返回查询中请求的输出字段名集合。

- `Status OutputRows(EntityRows& rows) const`

    将所有结果行转换为类似 JSON 的行映射向量，并将其存储在 `rows` 中。

- `Status OutputRow(int i, EntityRow& row) const`

    将索引 `i` 处的行转换为类似 JSON 的行映射。

- `uint64_t GetRowCount() const`

    返回的行数。当查询使用 `count(*)` 时，返回聚合计数。

- `const std::vector<std::vector<int64_t>>& ElementIndices() const`

    逐行元素索引。每个内部列表保存 Entity 内与 `element_filter` 查询匹配的元素偏移量；普通查询会将此项保留为空。查询迭代器则会将每个 Entity 展开为每个匹配元素一行，并附加 `offset` 列，因此其返回的页不包含元素索引。

### 输出字段类型\{#output-field-types}

请求的 Entity 字段通过 `FieldDataPtr` 返回。具体的 `XxxFieldData` 类型遵循字段的 Schema [DataType](./Collections-DataType)；使用 `OutputField(name)` 获取基础指针，或使用 `OutputField<T>(name)` 进行带检查的共享指针转换。

指针约定为 XxxFieldDataPtr = std::shared_ptr&lt;XxxFieldData&gt;。此结果表示形式由查询接口使用，不会使这些指针别名单独成为 API 页面。

### Iterator\{#iterator}

抽象基类。请勿直接实例化；请使用下方的 QueryIterator 别名。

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

    将当前位置捕获为可恢复的游标。仅 QueryIterator 支持此操作；SearchIterator 返回 `StatusCode::NOT_SUPPORTED`。

### QueryIterator\{#queryiterator}

遍历 `QueryIterator()` 调用产生的 `QueryResults` 批次。每次调用 `Next()` 都会用下一批行填充 `QueryResults`。

```cpp
using QueryIterator    = Iterator<QueryResults>;
using QueryIteratorPtr = std::shared_ptr<QueryIterator>;
```

通过 `MilvusClientV2::QueryIterator(QueryIteratorRequest&, QueryIteratorPtr&)` 获取。

### QueryIteratorCursor\{#queryiteratorcursor}

可序列化的 `QueryIterator` 位置快照，用于恢复分页。它会捕获原始迭代器的会话时间戳、最后返回的主键，以及（对于元素过滤迭代器）最后匹配的元素偏移量。通过请求的 `WithCursor()` 将其传回，以从此位置精确恢复。恢复元素过滤迭代器需要重新提供相同的 `element_filter(...)` 表达式；否则游标的元素偏移量会被静默丢弃。

```cpp
QueryIteratorCursor();
```

- `uint64_t SessionTs() const` / `Status SetSessionTs(uint64_t session_ts)` / `WithSessionTs(uint64_t session_ts)`

    获取或设置从原始迭代器固定下来的 MVCC 会话时间戳。

- `bool HasIntPk() const`

    是否存在 Int64 主键位置。

- `int64_t IntPk() const` / `Status SetIntPk(int64_t pk)` / `WithIntPk(int64_t pk)`

    获取或设置 Int64 主键位置。

- `bool HasStrPk() const`

    是否存在 VarChar 主键位置。

- `const std::string& StrPk() const` / `Status SetStrPk(const std::string& pk)` / `WithStrPk(const std::string& pk)`

    获取或设置 VarChar 主键位置。

- `bool HasLastElementOffset() const`

    是否存在最后一个主键内的元素位置。

- `int64_t LastElementOffset() const` / `Status SetLastElementOffset(int64_t offset)` / `WithLastElementOffset(int64_t offset)`

    获取或设置最后一个主键内的元素位置。仅对元素过滤迭代器有意义；普通迭代器会将其保留为未设置状态。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何通过 C++ SDK 使用 QueryIterator()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::QueryIteratorRequest();
milvus::QueryIteratorPtr response;
util::CheckStatus(client->QueryIterator(request, response));
```
