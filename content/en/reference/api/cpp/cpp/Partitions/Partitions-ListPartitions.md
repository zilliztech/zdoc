---
title: "ListPartitions() | C++"
slug: /cpp/cpp/Partitions-ListPartitions
sidebar_label: "ListPartitions()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation lists the partitions in a collection. | C++"
type: docx
token: PwncdGtEvoxsajxmubhc5O6anqc
sidebar_position: 5
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - ListPartitions()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPartitions()

This operation lists the partitions in a collection.

```cpp
Status ListPartitions(const ListPartitionsRequest& request, ListPartitionsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListPartitionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name. The default database applies if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set database name. If database name is empty, will list collections of the default database.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection.

- `SetCollectionName(const std::string& collection_name)`

    Set name of the collection.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The list of partitions and their brief information are carried in the response object.

- **response** (*ListPartitionsResponse*)

    - **PartitionInfos** (*const std::vector&lt;PartitionInfo&gt;&*)

        Get information of partitions. Each entry is a `PartitionInfo` with the following members.

        - **Name** (*std::string*)

            Name of this partition.

        - **Id** (*int64_t*)

            Internal ID of this partition.

        - **CreatedUtcTimestamp** (*uint64_t*)

            UTC timestamp calculated by created_timestamp.

        - **InMemoryPercentage** (*int64_t*)

            **Deprecated.** Always returns `0`. Use `GetLoadState()` for the load state.

        - **Loaded** (*bool*)

            **Deprecated.** Always returns `false`. Use `GetLoadState()` for the load state.

    - **PartitionsNames** (*const std::vector&lt;std::string&gt;&*)

        Get partition names.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListPartitionsResponse resp_list_part;
status = client->ListPartitions(
    milvus::ListPartitionsRequest().WithDatabaseName(db_name).WithCollectionName(collection_name), resp_list_part);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\nPartitions of " << collection_name << ":" << std::endl;
for (auto& info : resp_list_part.PartitionInfos()) {
    std::cout << "\t" << info.Name() << std::endl;
}
```
