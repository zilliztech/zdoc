---
title: "DescribeIndex() | C++"
slug: /cpp/cpp/Management-DescribeIndex
sidebar_label: "DescribeIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation fetches the description of an index on a collection, including its parameters. | C++"
type: docx
token: WjEJdkVfTo20gWx0dWpcRy4Nnzh
sidebar_position: 4
keywords: 
  - how do vector databases work
  - vector db comparison
  - openai vector db
  - natural language processing database
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeIndex()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeIndex()

This operation fetches the description of an index on a collection, including its parameters.

```cpp
Status DescribeIndex(const DescribeIndexRequest& request, DescribeIndexResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .WithIndexName(index_name)
    .WithTimestamp(ts);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name. The default database is used if this is left empty.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithFieldName(const std::string& field_name)`

    Sets the name of the field that the index belongs to.

- `SetFieldName(const std::string& field_name)`

    Set name of the field.

- `WithIndexName(const std::string& index_name)`

    Sets the name of the index. If both field_name and index_name are specified, the index name takes precedence.

- `SetIndexName(const std::string& index_name)`

    Set name of the index. Note: if both field_name and index_name are specified, it will use index name firstly.

- `WithTimestamp(int64_t ts)`

    Sets a timestamp so that only segments generated before this timestamp are checked. All segments are checked if this value is zero.

- `SetTimestamp(int64_t ts)`

    Set a timestamp so that only segments generated before this timestamp are checked. All segments are checked if this value is zero.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The index description is carried in the DescribeIndexResponse object passed as the response parameter, where Descs() exposes the list of [IndexDesc](./Management-IndexDesc) entries.

- **response** (*DescribeIndexResponse*)

    - **Descs** (*const std::vector&lt;IndexDesc&gt;&*)

        Get index description. Each entry is an `IndexDesc` with the members documented on its own page.
        See [IndexDesc](./Management-IndexDesc).
**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call DescribeIndex() on a connected MilvusClientV2 to fetch the description of the index built on a field.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DescribeIndexResponse response;
auto request = milvus::DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexName(index_name);
status = client->DescribeIndex(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& index_desc : response.Descs()) {
    std::cout << "IndexName: " << index_desc.IndexName() << std::endl;
    std::cout << "FieldName: " << index_desc.FieldName() << std::endl;
}
```
