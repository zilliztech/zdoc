---
title: "ListSnapshots() | C++"
slug: /cpp/cpp/Snapshots-ListSnapshots
sidebar_label: "ListSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation lists snapshots for a collection. Use it to discover available restore points. | C++"
type: docx
token: GJDKdgCbpoAxYkxpXygcdfFQnFe
sidebar_position: 6
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - ListSnapshots()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListSnapshots()

This operation lists snapshots for a collection. Use it to discover available restore points.

```cpp
Status ListSnapshots(const ListSnapshotsRequest& request, ListSnapshotsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::ListSnapshotsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book");
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the database name.

- `SetDatabaseName(const std::string& db_name)`

    Set the target database name.

- `WithCollectionName(const std::string& collection_name)`

    Sets the collection name.

- `SetCollectionName(const std::string& collection_name)`

    Set the target collection name.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The snapshot names are carried in the response object.

- **response** (*ListSnapshotsResponse*)

    - **Snapshots** (*const std::vector&lt;std::string&gt;&*)

        Get the snapshot names.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListSnapshotsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book");
milvus::ListSnapshotsResponse response;
status = client->ListSnapshots(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

