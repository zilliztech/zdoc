---
title: "Insert() | C++"
slug: /cpp/cpp/Vector-Insert
sidebar_label: "Insert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "向 Collection 中插入数据。您可以输入基于列的数据或基于行的数据。 | C++"
type: docx
token: MI1HdCRUbo7J60xbMsic3P9qnIb
sidebar_position: 4
keywords: 
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - Zilliz
  - Zilliz Cloud
  - 云
  - Insert()
  - cppv30
displayed_sidebar: cppSidebar

---

# Insert()

向 Collection 中插入数据。您可以输入基于列的数据或基于行的数据。

```cpp
Status Insert(const InsertRequest& request, InsertResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = InsertRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithColumnsData(columns_data)
    .AddColumnData(column_data)
    .WithRowsData(rows_data)
    .AddRowData(row_data);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果该名称为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果该名称为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionName(const std::string& partition_name)`

    设置 Partition 名称。如果 Partition 名称为空，将使用默认 Partition。

- `SetPartitionName(const std::string& partition_name)`

    设置 Partition 名称。如果 Partition 名称为空，将使用默认 Partition。

- `WithColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    通过流式接口设置字段数据。不可同时设置 ColumnsData 和 RowsData。

- `SetColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    设置字段数据。不能同时设置 ColumnsData 和 RowsData。

- `AddColumnData(const FieldDataPtr& column_data)`

    通过流式接口设置单个字段的数据。不可同时设置 ColumnsData 和 RowsData。

- `WithRowsData(EntityRows&& rows_data)`

    通过流式接口设置 Entity 行数据。不可同时设置 ColumnsData 和 RowsData。

- `SetRowsData(EntityRows&& rows_data)`

    设置 Entity 行。不能同时设置 ColumnsData 和 RowsData。

- `AddRowData(EntityRow&& row_data)`

    通过流式接口添加一个 Entity 行。不允许同时设置 ColumnsData 和 RowsData。

### 列负载类型\{#column-payload-types}

Collection Schema 使用 [DataType](./Collections-DataType) 声明每个字段的逻辑类型。对于 `Insert()` 和 `Upsert()`，请通过公共基指针 `FieldDataPtr` 传入对应的列容器。

<table>
   <tr>
     <th><p>Schema [DataType](./Collections-DataType)</p></th>
     <th><p>列负载类型</p></th>
     <th><p>C++ 表示</p></th>
     <th><p>说明</p></th>
   </tr>
   <tr>
     <td><p>BOOL</p></td>
     <td><p>BoolFieldData</p></td>
     <td><p>bool</p></td>
     <td><p>布尔标量值。</p></td>
   </tr>
   <tr>
     <td><p>INT8, INT16, INT32, INT64</p></td>
     <td><p>匹配的 Int&ast;[FieldData](./Vector-FieldData)</p></td>
     <td><p>匹配的定宽整数</p></td>
     <td><p>选择与 Schema 类型匹配的容器。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT, DOUBLE</p></td>
     <td><p>FloatFieldData, DoubleFieldData</p></td>
     <td><p>float, double</p></td>
     <td><p>浮点标量值。</p></td>
   </tr>
   <tr>
     <td><p>VARCHAR, JSON, GEOMETRY, TIMESTAMPTZ</p></td>
     <td><p>VarCharFieldData 或 JSONFieldData</p></td>
     <td><p>std::string 或 nlohmann::json</p></td>
     <td><p>Geometry 和 timestamptz 通过字符串负载别名传输。</p></td>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR, FLOAT16_VECTOR, BFLOAT16_VECTOR, INT8_VECTOR</p></td>
     <td><p>匹配的稠密向量 [FieldData](./Vector-FieldData) 类</p></td>
     <td><p>std::vector&lt;float&gt;、std::vector&lt;uint16_t&gt; 或 std::vector&lt;int8_t&gt;</p></td>
     <td><p>选择与向量编码匹配的容器。</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR, BINARY_VECTOR</p></td>
     <td><p>SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>std::map\<uint32_t, float> 或专用二进制存储</p></td>
     <td><p>二进制向量使用专用类。</p></td>
   </tr>
   <tr>
     <td><p>ARRAY, STRUCT</p></td>
     <td><p>专用 Array&ast;[FieldData](./Vector-FieldData) 或 StructFieldData</p></td>
     <td><p>特定于元素的容器或数组式 nlohmann::json 存储</p></td>
     <td><p>数组声明元素类型；结构体使用带有 [DataType](./Collections-DataType)::STRUCT 的数组模板。</p></td>
   </tr>
   <tr>
     <td><p>UNKNOWN</p></td>
     <td><p>None</p></td>
     <td><p>None</p></td>
     <td><p>没有插入负载。</p></td>
   </tr>
</table>

对于具体容器 `XxxFieldData`，其指针别名 `XxxFieldDataPtr` 为 `std::shared_ptr<XxxFieldData>`。DML 请求通过 `FieldDataPtr` 接收这些值。

- `SetSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制。

- `WithSkipRLS(bool skip_rls)`

    设置此请求是否绕过行级安全强制。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

**返回：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段负载使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的负载形式，请参见该页面。

### DmlResults\{#dmlresults}

该类承载数据变更操作（插入、Upsert 或删除）的结果。可通过 `InsertResponse`、`UpsertResponse` 或 `DeleteResponse` 上的 `Results()` 访问。

```cpp
const DmlResults& results = response.Results();
```

**方法：**

- `const IDArray& IdArray() const`

    已插入、Upsert 或删除的 Entity ID。对于自动 ID Collection，服务端会在插入后填充此字段。有关如何读取整型 ID 或字符串 ID，请参阅 IDArray。

- `uint64_t Timestamp() const`

    服务端操作时间戳。可在后续的搜索或查询调用中将其作为 `guarantee_timestamp` 传入，以确保读己之写一致性。

- `uint64_t InsertCount() const`

    已插入的行数。在 `InsertResponse` 和 `UpsertResponse` 中填充此值。

- `uint64_t DeleteCount() const`

    已删除的行数。在 `DeleteResponse` 和 `UpsertResponse` 中填充此值。

- `uint64_t UpsertCount() const`

    已 Upsert 的行数（作为新行插入或替换现有行）。在 `UpsertResponse` 中填充此值。

- `int64_t Cost() const`

    返回服务端报告的操作成本（以 VCU 计）；不可用时为 -1。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 调用 Insert()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::InsertRequest();
milvus::InsertResponse response;
util::CheckStatus(client->Insert(request, response));
```
