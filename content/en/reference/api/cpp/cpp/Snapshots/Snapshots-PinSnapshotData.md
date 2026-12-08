---
title: "PinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-PinSnapshotData
sidebar_label: "PinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation pins snapshot data for a time-to-live window. Use it to keep snapshot data available during restore or external copy workflows. | C++"
type: docx
token: Yblkdh1ynoi4Igxu4wac3Jdvn1g
sidebar_position: 7
keywords: 
  - Anomaly Detection
  - sentence transformers
  - Recommender systems
  - information retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - PinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# PinSnapshotData()

This operation pins snapshot data for a time-to-live window. Use it to keep snapshot data available during restore or external copy workflows.

```cpp
Status PinSnapshotData(const PinSnapshotDataRequest& request, PinSnapshotDataResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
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

    Sets the snapshot name.

- `SetSnapshotName(const std::string& snapshot_name)`

    Set the target snapshot name.

- `WithTtlSeconds(int64_t ttl_seconds)`

    Sets how long snapshot data should remain pinned.

- `SetTtlSeconds(int64_t ttl_seconds)`

    Set the pin TTL in seconds.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The pin ID is carried in the response object.

- **response** (*PinSnapshotDataResponse*)

    - **PinID** (*int64_t*)

        Get the pin identifier of the pinned data.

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

auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
milvus::PinSnapshotDataResponse response;
status = client->PinSnapshotData(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

