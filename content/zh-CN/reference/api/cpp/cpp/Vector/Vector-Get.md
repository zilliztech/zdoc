---
title: "Get() | C++"
slug: /cpp/cpp/Vector-Get
sidebar_label: "Get()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过主键发起查询，并返回记录列表。 | C++"
type: docx
token: Ve9xdWGNYobA52xfC7kcD4wMnkh
sidebar_position: 2
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - zilliz
  - zilliz cloud
  - cloud
  - Get()
  - cppv30
displayed_sidebar: cppSidebar

---

# Get()

此操作通过主键发起查询，并返回记录列表。

```cpp
Status Get(const GetRequest& request, GetResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GetRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names)
    .WithOutputFields(output_field_names)
    .WithConsistencyLevel(consistency_level)
    .WithIDs(id_array)
    .AddExtraParam(key, value);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；若为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。如果 Partition 名称为空，则查询整个 Collection。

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

    设置一致性级别。

- `SetConsistencyLevel(::milvus::ConsistencyLevel consistency_level)`

    设置一致性级别。

- `WithIDs(std::vector<int64_t>&& id_array)`

    设置整数 ID 数组。

- `SetIDs(std::vector<int64_t>&& id_array)`

    设置 ID 数组。注意：此方法会重置 ID 数组。

- `WithIDs(std::vector<std::string>&& id_array)`

    设置字符串 ID 数组。

- `SetIDs(std::vector<std::string>&& id_array)`

    设置 ID 数组。注意：此方法会重置 ID 数组。

- `SetSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `AddExtraParam(const std::string& key, const std::string& value)`

    添加一个对底层查询生效的额外参数，例如 `"time_fields"`。

**返回值：**

*[Status](./Client-Status)* 与 *GetResponse*

检查 `status.IsOk()` 以确认操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段负载使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的负载形式，请参阅该页面。

### QueryResults\{#queryresults}

此类保存 `Query()` 调用返回的列式结果数据。可通过 `QueryResponse` 对象上的 `Results()` 访问。

```cpp
const QueryResults& results = response.Results();
```

**方法：**

- `FieldDataPtr OutputField(const std::string& name) const`

    以 `FieldDataPtr` 形式返回指定名称的输出字段。可使用 `std::dynamic_pointer_cast<Int64FieldData>(results.OutputField("id"))` 转换为具体类型。

- `const std::vector<FieldDataPtr>& OutputFields() const`

    按服务器返回的顺序返回所有输出字段。

- `const std::set<std::string>& OutputFieldNames() const`

    返回查询中请求的输出字段名称集合。

- `Status OutputRows(EntityRows& rows) const`

    将所有结果行转换为类 JSON 的行映射向量，并将其存储在 `rows` 中。

- `Status OutputRow(int i, EntityRow& row) const`

    将索引 `i` 处的行转换为类 JSON 的行映射。

- `uint64_t GetRowCount() const`

    返回的行数。当查询使用 `count(*)` 时，返回聚合计数。

- `const std::vector<std::vector<int64_t>>& ElementIndices() const`

    每行对应的元素索引。每个内部列表保存 Entity 中与 `element_filter` 查询匹配的元素的偏移量；普通查询会将其留空。查询迭代器则会将每个 Entity 展开为每个匹配元素一行，并附加一个 `offset` 列，因此其交付的页面不包含元素索引。

- `void Clear()`

    清除结果数据。

#### GetResponse 统计信息\{#getresponse-statistics}

`GetResponse` 对象提供用于说明操作开销的执行统计信息。

**方法：**

- `int64_t Cost() const`

    返回操作的执行成本，以成本单位计；未报告时为 -1。

- `int64_t ScannedRemoteBytes() const`

    返回从远程存储扫描的字节数。

- `int64_t ScannedTotalBytes() const`

    返回扫描的总字节数。

- `float CacheHitRatio() const`

    返回缓存命中率，值为 0.0 到 1.0。

- `uint64_t SessionTs() const`

    返回用于一致性读取的会话时间戳。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参阅 [Status](./Client-Status)。

## 字段数据类型别名\{#field-data-type-aliases}

<table>
   <tr>
     <th><p>类别</p></th>
     <th><p>具体类型</p></th>
     <th><p>表示形式和说明</p></th>
   </tr>
   <tr>
     <td><p>标量</p></td>
     <td><p>BoolFieldData, Int8FieldData, Int16FieldData, Int32FieldData, Int64FieldData, FloatFieldData, DoubleFieldData, VarCharFieldData, JSONFieldData, GeometryFieldData, TimestamptzFieldData</p></td>
     <td><p>为 [FieldData](./Vector-FieldData)\<T, [DataType](./Collections-DataType)::…> 的别名。Geometry 使用 WKT 字符串；timestamptz 使用 ISO-8601 字符串。</p></td>
   </tr>
   <tr>
     <td><p>向量</p></td>
     <td><p>FloatVecFieldData, Float16VecFieldData, BFloat16VecFieldData, Int8VecFieldData, SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>稠密和稀疏向量容器。BinaryVecFieldData 是提供字符串转换辅助函数的派生类。</p></td>
   </tr>
   <tr>
     <td><p>数组和结构体</p></td>
     <td><p>ArrayBoolFieldData, ArrayInt8FieldData, ArrayInt16FieldData, ArrayInt32FieldData, ArrayInt64FieldData, ArrayFloatFieldData, ArrayDoubleFieldData, ArrayVarCharFieldData, StructFieldData</p></td>
     <td><p>ArrayFieldData&lt;T, Et&gt; 的别名；每个 Entity 行都是一个向量。结构体值使用 JSON 存储。</p></td>
   </tr>
   <tr>
     <td><p>共享指针</p></td>
     <td><p>XxxFieldDataPtr</p></td>
     <td><p>每个具体字段数据类型都有一个对应的 std::shared_ptr&lt;XxxFieldData&gt; 别名。</p></td>
   </tr>
</table>

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::vector<int64_t> ids = {5, 1, 10, 8};
auto request = milvus::GetRequest()
                   .WithCollectionName(collection_name)
                   .WithIDs(std::move(ids))
                   .AddOutputField(field_vector);

milvus::GetResponse response;
status = client->Get(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto query_results = response.Results();
milvus::EntityRows output_rows;
status = query_results.OutputRows(output_rows);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Get results:" << std::endl;
for (const auto& row : output_rows) {
    std::cout << "\t" << row << std::endl;
}
```
