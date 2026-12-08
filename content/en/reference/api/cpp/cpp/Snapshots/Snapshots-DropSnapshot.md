---
title: "DropSnapshot() | C++"
slug: /cpp/cpp/Snapshots-DropSnapshot
sidebar_label: "DropSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation drops a snapshot. Use it to remove snapshots that are no longer needed. | C++"
type: docx
token: M582dy1WyoYIbuxtun0cEc8ln3d
sidebar_position: 3
keywords: 
  - Sparse vs Dense
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - zilliz
  - zilliz cloud
  - cloud
  - DropSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropSnapshot()

This operation drops a snapshot. Use it to remove snapshots that are no longer needed.

```cpp
Status DropSnapshot(const DropSnapshotRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::DropSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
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

- `WithSnapshotName(const std::string& snapshot_name)`

    Sets the snapshot name to drop.

- `SetSnapshotName(const std::string& snapshot_name)`

    Set the target snapshot name.

**RETURNS:**

*[Status](./Client-Status)*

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

auto request = milvus::DropSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
status = client->DropSnapshot(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

