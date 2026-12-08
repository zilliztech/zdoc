---
title: "ListQuerySegments() | C++"
slug: /cpp/cpp/Management-ListQuerySegments
sidebar_label: "ListQuerySegments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation retrieves information about loaded segments from query nodes. | C++"
type: docx
token: J946dq9upog3BoxXTaucrrqvn4g
sidebar_position: 17
keywords: 
  - Sparse vs Dense
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - zilliz
  - zilliz cloud
  - cloud
  - ListQuerySegments()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListQuerySegments()

This operation retrieves information about loaded segments from query nodes.

```cpp
Status ListQuerySegments(const ListQuerySegmentsRequest& request, ListQuerySegmentsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListQuerySegmentsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(name);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name. The default database applies if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set database name in which the collections are created.

- `WithCollectionName(const std::string& name)`

    Sets the name of the collection.

- `SetCollectionNames(const std::string& name)`

    Set collection name.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The loaded segment information is carried in the response object.

- **response** (*ListQuerySegmentsResponse*)

    - **Result** (*const std::vector&lt;QuerySegmentInfo&gt;&*)

        Get information of segments. Each entry is a `QuerySegmentInfo` with the following members.

        - **CollectionID** (*int64_t*)

            Collection ID which the segment belongs to.

        - **CollectionName** (*const std::string&*)

            Collection name which the segment belongs to.

        - **IndexID** (*int64_t*)

            Index ID of the segment.

        - **IndexName** (*std::string*)

            Index name of the segment.

        - **IsSorted** (*bool*)

            Whether the segment is sorted.

        - **Level** (*SegmentLevel*)

            Level of the segment.
            See SegmentLevel.

        - **MemSize** (*int64_t*)

            Memory size of the segment.

        - **NodeID** (*int64_t*)

            **Deprecated.** Since v2.4 a segment can load on multiple nodes. Use `NodeIDs()` instead.

        - **NodeIDs** (*const std::vector&lt;int64_t&gt;&*)

            Node ID list of the segment.

        - **PartitionID** (*int64_t*)

            Partition ID which the segment belongs to.

        - **RowCount** (*int64_t*)

            Row count of the segment.

        - **SegmentID** (*int64_t*)

            ID of the segment.

        - **State** (*SegmentState*)

            Current state of the segment.
            See SegmentState.

        - **StorageVersion** (*int64_t*)

            Storage version of the segment.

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

milvus::ListQuerySegmentsResponse response;
status = client->ListQuerySegments(
    milvus::ListQuerySegmentsRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Segment count: " << response.Result().size() << std::endl;
```
