---
title: "Upsert() | C++"
slug: /cpp/cpp/Vector-Upsert
sidebar_label: "Upsert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Upsert Collection 中的 Entity。您可以输入列式数据或行式数据。 | C++"
type: docx
token: ZOzKddUzaoED8mxB0znc6njxngR
sidebar_position: 10
keywords: 
  - Annoy 向量搜索
  - Milvus
  - Zilliz
  - Milvus 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - Upsert()
  - cppv30
displayed_sidebar: cppSidebar

---

# Upsert()

Upsert Collection 中的 Entity。您可以输入列式数据或行式数据。

```cpp
Status Upsert(const UpsertRequest& request, UpsertResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = UpsertRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithColumnsData(columns_data)
    .AddColumnData(column_data)
    .WithRowsData(rows_data)
    .AddRowData(row_data)
    .WithPartialUpdate(partial_update)
    .WithFieldOps(field_ops)
    .AddFieldOp(field_op);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置 Database 名称。如果 Database 名称为空，将列出默认 Database 中的 Collection。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `WithPartitionName(const std::string& partition_name)`

    设置 Partition 的新名称。如果 Partition 名称为空，则会将数据插入默认 Partition。

- `SetPartitionName(const std::string& partition_name)`

    设置 Partition 名称。如果 Partition 名称为空，将使用默认 Partition。

- `WithColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    使用链式接口设置字段数据。不允许同时设置 ColumnsData 和 RowsData。

- `SetColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    设置字段数据。不能同时设置 ColumnsData 和 RowsData。

- `AddColumnData(const FieldDataPtr& column_data)`

    使用链式接口设置一个字段的数据。不允许同时设置 ColumnsData 和 RowsData。

- `WithRowsData(EntityRows&& rows_data)`

    使用链式接口设置 Entity 行。不允许同时设置 ColumnsData 和 RowsData。

- `SetRowsData(EntityRows&& rows_data)`

    设置 Entity 行。不能同时设置 ColumnsData 和 RowsData。

- `AddRowData(EntityRow&& row_data)`

    通过链式接口添加 Entity 行。不允许同时设置 ColumnsData 和 RowsData。

- `WithPartialUpdate(bool partial_update)`

    设置部分更新。如果为 True，则仅更新指定的字段，其他字段保持不变。默认为 False。

- `SetPartialUpdate(bool partial_update)`

    设置部分更新。如果为 True，则仅更新指定的字段，其他字段保持不变。默认为 False。

- `WithFieldOps(std::vector<FieldPartialUpdateOp>&& field_ops)`

    设置逐字段的部分更新操作（REPLACE、ARRAY_APPEND、ARRAY_REMOVE、PATH_REPLACE）；ARRAY_APPEND 和 ARRAY_REMOVE 会自动启用部分更新语义。可选。

- `SetFieldOps(std::vector<FieldPartialUpdateOp>&& field_ops)`

    设置逐字段的部分更新操作。ARRAY_APPEND 和 ARRAY_REMOVE 会自动启用部分更新语义。

- `AddFieldOp(FieldPartialUpdateOp field_op)`

    添加逐字段的部分更新操作。

### FieldPartialUpdateOp\{#fieldpartialupdateop}

说明字段值在部分 Upsert 期间的应用方式。通过 `FieldName()` 指定的字段也必须存在于 Upsert 载荷中。

```cpp
FieldPartialUpdateOp();
explicit FieldPartialUpdateOp(std::string field_name, OpType op_type = OpType::REPLACE);
```

**参数：**

- **field_name** (*std::string*)

    正在更新的字段名称。

- **op_type** (*OpType*)

    部分更新操作类型。默认值：`OpType::REPLACE`。

**方法：**

- `const std::string& FieldName() const` / `WithFieldName(std::string field_name)` / `SetFieldName(std::string field_name)`

    获取或设置正在更新的字段名称。

- `OpType GetOpType() const` / `WithOpType(OpType op_type)` / `SetOpType(OpType op_type)`

    获取或设置部分更新操作类型。

- `const std::string& Path() const` / `WithPath(std::string path)` / `SetPath(std::string path)`

    获取或设置 PATH_REPLACE 操作的路径。

`OpType` 枚举定义了在部分 Upsert 期间应用于匹配字段的操作：

```cpp
enum class OpType {
    REPLACE,
    ARRAY_APPEND,
    ARRAY_REMOVE,
    PATH_REPLACE,
};
```

**常量：**

- **REPLACE**

    覆盖现有字段值。支持所有字段类型；当没有操作针对某个字段时，这是默认行为。

- **ARRAY_APPEND**

    将提供的元素追加到现有数组字段。仅支持数组字段。结果数组的长度不得超过该字段的 `max_capacity`。

- **ARRAY_REMOVE**

    从现有数组字段中删除每个所提供元素的所有出现。仅支持数组字段。当现有数组为空或没有所提供元素匹配时，不会产生任何效果。

- **PATH_REPLACE**

    替换由相对于父字段的路径所选择的现有值。支持 struct 字段。使用 `[index]` 替换一个完整元素，或使用 `[index][child]` 替换一个 struct 子项。每个操作数行包含一个 struct 元素；子路径仅发送选定的子项，并且每个操作数都必须显式包含其键。

### 列载荷类型\{#column-payload-types}

Collection 的 Schema 使用 [DataType](./Collections-DataType) 声明每个字段的逻辑类型。对于 `Insert()` 和 `Upsert()`，请通过通用的 `FieldDataPtr` 基类指针提供相应的列容器。

<table>
   <tr>
     <th><p>Schema [DataType](./Collections-DataType)</p></th>
     <th><p>列载荷类型</p></th>
     <th><p>C++ 表示形式</p></th>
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
     <td><p>Geometry 和 timestamptz 通过字符串载荷别名传输。</p></td>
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
     <td><p>std::map\<uint32_t, float> 或专用的二进制存储</p></td>
     <td><p>二进制向量使用专用类。</p></td>
   </tr>
   <tr>
     <td><p>ARRAY, STRUCT</p></td>
     <td><p>专用的 Array&ast;[FieldData](./Vector-FieldData) 或 StructFieldData</p></td>
     <td><p>特定于元素的容器或数组式 nlohmann::json 存储</p></td>
     <td><p>数组会声明元素类型；struct 使用带有 [DataType](./Collections-DataType)::STRUCT 的数组模板。</p></td>
   </tr>
   <tr>
     <td><p>UNKNOWN</p></td>
     <td><p>None</p></td>
     <td><p>None</p></td>
     <td><p>没有插入载荷。</p></td>
   </tr>
</table>

对于具体容器 `XxxFieldData`，指针别名 `XxxFieldDataPtr` 为 `std::shared_ptr<XxxFieldData>`。DML 请求通过 `FieldDataPtr` 接受这些值。

- `SetSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用程序级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用程序级行级安全主体。

**返回：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

### [FieldData](./Vector-FieldData)\{#fielddata}

字段载荷使用 [FieldData](./Vector-FieldData)、其具体别名和 `FieldDataPtr`。有关模板方法、数组和二进制特化以及支持的载荷形式，请参见该页面。

### DmlResults\{#dmlresults}

此类承载数据变更操作（插入、Upsert 或删除）的结果。可通过 `InsertResponse`、`UpsertResponse` 或 `DeleteResponse` 上的 `Results()` 访问。

```cpp
const DmlResults& results = response.Results();
```

**方法：**

- `const IDArray& IdArray() const`

    已插入、Upsert 或删除的 Entity 的 ID。对于 auto-ID Collection，服务器会在插入后填充此值。有关如何读取整数或字符串 ID，请参见 IDArray。

- `uint64_t Timestamp() const`

    服务器端的操作时间戳。可在后续搜索或查询调用中将其作为 `guarantee_timestamp` 传入，以确保读己之写一致性。

- `uint64_t InsertCount() const`

    已插入的行数。`InsertResponse` 和 `UpsertResponse` 会填充此值。

- `uint64_t DeleteCount() const`

    已删除的行数。`DeleteResponse` 和 `UpsertResponse` 会填充此值。

- `uint64_t UpsertCount() const`

    已 Upsert 的行数（作为新行插入或替换现有行）。`UpsertResponse` 会填充此值。

- `int64_t Cost() const`

    返回服务器报告的操作成本（以 VCU 计）；不可用时为 -1。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 执行 Upsert()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::UpsertRequest();
milvus::UpsertResponse response;
util::CheckStatus(client->Upsert(request, response));
```
