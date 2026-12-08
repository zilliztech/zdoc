---
title: "RefreshLoad() | C++"
slug: /cpp/cpp/Management-RefreshLoad
sidebar_label: "RefreshLoad()"
beta: false
added_since: v2.6.3
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation refreshes a loaded collection in QueryNode memory. Use it after significant ingestion or compaction when you want the loaded data view to catch up immediately. | C++"
type: docx
token: YI1BdnZOMoPSOMxjVMEcrrCwnWh
sidebar_position: 21
keywords: 
  - vector similarity search
  - approximate nearest neighbor search
  - DiskANN
  - Sparse vector
  - zilliz
  - zilliz cloud
  - cloud
  - RefreshLoad()
  - cppv30
displayed_sidebar: cppSidebar

---

# RefreshLoad()

This operation refreshes a loaded collection in QueryNode memory. Use it after significant ingestion or compaction when you want the loaded data view to catch up immediately.

```cpp
Status RefreshLoad(const RefreshLoadRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = RefreshLoadRequest()
    .WithCollectionName(collection_name)
    .WithSync(sync)
    .WithTimeoutMs(timeout_ms);
```

**REQUEST METHODS:**

- `WithCollectionName(const std::string& collection_name)`

    Sets the collection name to refresh.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database. If omitted, the default database is used.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithSync(bool sync)`

    Controls whether the call blocks until refresh completes. Default is `true`.

- `SetSync(bool sync)`

    Set sync mode. Default value is true. True: wait the collection refresh to complete. False: return immediately.

- `WithTimeoutMs(int64_t timeout_ms)`

    Sets timeout in milliseconds for synchronous refresh. Default is `60000`.

- `SetTimeoutMs(int64_t timeout_ms)`

    Set timeout in milliseconds. Default value is 60000ms. Only works when Sync() is true.

**RETURNS:**

*[Status](./Client-Status)*

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status); check `status.Code()` and `status.Message()` for invalid collection names, load-state issues, or timeout failures. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RefreshLoad(
    milvus::RefreshLoadRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .WithTimeoutMs(60000));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
