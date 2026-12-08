---
title: "Insert() | C++"
slug: /cpp/cpp/Vector-Insert
sidebar_label: "Insert()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Insert data into a collection. You can input column-based data or row-based data. | C++"
type: docx
token: MI1HdCRUbo7J60xbMsic3P9qnIb
sidebar_position: 4
keywords: 
  - Vector Dimension
  - ANN Search
  - What are vector embeddings
  - vector database tutorial
  - zilliz
  - zilliz cloud
  - cloud
  - Insert()
  - cppv30
displayed_sidebar: cppSidebar

---

# Insert()

Insert data into a collection. You can input column-based data or row-based data.

```cpp
Status Insert(const InsertRequest& request, InsertResponse& response)
```

## Request Syntax\{#request-syntax}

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

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithCollectionName(const std::string& collection_name)`

    Set name of the collection.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithPartitionName(const std::string& partition_name)`

    Set the partition name. If partition name is empty, will use the default partition.

- `SetPartitionName(const std::string& partition_name)`

    Set the partition name. If partition name is empty, will use the default partition.

- `WithColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    Set fields data with fluent interface. Not allow to set ColumnsData and RowsData both.

- `SetColumnsData(std::vector<FieldDataPtr>&& columns_data)`

    Set fields data. ColumnsData and RowsData cannot both be set.

- `AddColumnData(const FieldDataPtr& column_data)`

    Set a field data with fluent interface. Not allow to set ColumnsData and RowsData both.

- `WithRowsData(EntityRows&& rows_data)`

    Set entity rows with fluent interface. Not allow to set ColumnsData and RowsData both.

- `SetRowsData(EntityRows&& rows_data)`

    Set entity rows. ColumnsData and RowsData cannot both be set.

- `AddRowData(EntityRow&& row_data)`

    Add an entity row with fluent interface. Not allow to set ColumnsData and RowsData both.

### Column payload types\{#column-payload-types}

The collection schema uses [DataType](./Collections-DataType) to declare each field's logical type. For `Insert()` and `Upsert()`, supply the corresponding column container through the common `FieldDataPtr` base pointer.

<table>
   <tr>
     <th><p>Schema [DataType](./Collections-DataType)</p></th>
     <th><p>Column payload type</p></th>
     <th><p>C++ representation</p></th>
     <th><p>Notes</p></th>
   </tr>
   <tr>
     <td><p>BOOL</p></td>
     <td><p>BoolFieldData</p></td>
     <td><p>bool</p></td>
     <td><p>Boolean scalar values.</p></td>
   </tr>
   <tr>
     <td><p>INT8, INT16, INT32, INT64</p></td>
     <td><p>Matching Int&ast;[FieldData](./Vector-FieldData)</p></td>
     <td><p>Matching fixed-width integer</p></td>
     <td><p>Choose the container matching the schema type.</p></td>
   </tr>
   <tr>
     <td><p>FLOAT, DOUBLE</p></td>
     <td><p>FloatFieldData, DoubleFieldData</p></td>
     <td><p>float, double</p></td>
     <td><p>Floating-point scalar values.</p></td>
   </tr>
   <tr>
     <td><p>VARCHAR, JSON, GEOMETRY, TIMESTAMPTZ</p></td>
     <td><p>VarCharFieldData or JSONFieldData</p></td>
     <td><p>std::string or nlohmann::json</p></td>
     <td><p>Geometry and timestamptz are transported through string payload aliases.</p></td>
   </tr>
   <tr>
     <td><p>FLOAT_VECTOR, FLOAT16_VECTOR, BFLOAT16_VECTOR, INT8_VECTOR</p></td>
     <td><p>Matching dense-vector [FieldData](./Vector-FieldData) class</p></td>
     <td><p>std::vector&lt;float&gt;, std::vector&lt;uint16_t&gt;, or std::vector&lt;int8_t&gt;</p></td>
     <td><p>Choose the container matching the vector encoding.</p></td>
   </tr>
   <tr>
     <td><p>SPARSE_FLOAT_VECTOR, BINARY_VECTOR</p></td>
     <td><p>SparseFloatVecFieldData, BinaryVecFieldData</p></td>
     <td><p>std::map\<uint32_t, float> or dedicated binary storage</p></td>
     <td><p>Binary vectors use a dedicated class.</p></td>
   </tr>
   <tr>
     <td><p>ARRAY, STRUCT</p></td>
     <td><p>Specialized Array&ast;[FieldData](./Vector-FieldData) or StructFieldData</p></td>
     <td><p>Element-specific container or array-style nlohmann::json storage</p></td>
     <td><p>Arrays declare an element type; structs use the array template with [DataType](./Collections-DataType)::STRUCT.</p></td>
   </tr>
   <tr>
     <td><p>UNKNOWN</p></td>
     <td><p>None</p></td>
     <td><p>None</p></td>
     <td><p>Has no insertion payload.</p></td>
   </tr>
</table>

For a concrete container `XxxFieldData`, the pointer alias `XxxFieldDataPtr` is `std::shared_ptr<XxxFieldData>`. DML requests accept these values through `FieldDataPtr`.

- `SetSkipRLS(bool skip_rls)`

    Sets whether to bypass row-level-security enforcement for this request.

- `WithSkipRLS(bool skip_rls)`

    Sets whether to bypass row-level-security enforcement for this request.

- `SetRLSPrincipal(const std::string& principal)`

    Sets the application-level row-level-security principal for this request.

- `WithRLSPrincipal(const std::string& principal)`

    Sets the application-level row-level-security principal for this request.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

### [FieldData](./Vector-FieldData)\{#fielddata}

Field payloads use [FieldData](./Vector-FieldData), its concrete aliases, and `FieldDataPtr`. See that page for template methods, array and binary specializations, and supported payload forms.

### DmlResults\{#dmlresults}

This class carries the outcome of a data-mutation operation (insert, upsert, or delete). It is accessed via `Results()` on `InsertResponse`, `UpsertResponse`, or `DeleteResponse`.

```cpp
const DmlResults& results = response.Results();
```

**METHODS:**

- `const IDArray& IdArray() const`

    The IDs of the entities that were inserted, upserted, or deleted. For auto-ID collections the server fills this in after insert. See IDArray for how to read integer or string IDs.

- `uint64_t Timestamp() const`

    Server-side operation timestamp. Can be passed as the `guarantee_timestamp` in subsequent search or query calls to ensure read-your-writes consistency.

- `uint64_t InsertCount() const`

    Number of rows that were inserted. Populated for `InsertResponse` and `UpsertResponse`.

- `uint64_t DeleteCount() const`

    Number of rows that were deleted. Populated for `DeleteResponse` and `UpsertResponse`.

- `uint64_t UpsertCount() const`

    Number of rows that were upserted (inserted as new or replaced existing). Populated for `UpsertResponse`.

- `int64_t Cost() const`

    Returns the operation cost in VCU reported by the server, -1 when unavailable.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates Insert() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::InsertRequest();
milvus::InsertResponse response;
util::CheckStatus(client->Insert(request, response));
```
