---
title: "ListRestoreSnapshotJobs() | C++"
slug: /cpp/cpp/Snapshots-ListRestoreSnapshotJobs
sidebar_label: "ListRestoreSnapshotJobs()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation lists restore-snapshot jobs. Use it to inspect restore history and active restore operations. | C++"
type: docx
token: ObE8dlNmooAuRQxQnyEci9RInxH
sidebar_position: 5
keywords: 
  - Zilliz Cloud
  - what is milvus
  - milvus database
  - milvus lite
  - zilliz
  - zilliz cloud
  - cloud
  - ListRestoreSnapshotJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRestoreSnapshotJobs()

This operation lists restore-snapshot jobs. Use it to inspect restore history and active restore operations.

```cpp
Status ListRestoreSnapshotJobs(const ListRestoreSnapshotJobsRequest& request, ListRestoreSnapshotJobsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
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

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The restore job list is carried in the response object.

- **response** (*ListRestoreSnapshotJobsResponse*)

    - **Jobs** (*const std::vector&lt;RestoreSnapshotJobInfo&gt;&*)

        Get the restore jobs.
        See [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo).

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

auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
milvus::ListRestoreSnapshotJobsResponse response;
status = client->ListRestoreSnapshotJobs(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

