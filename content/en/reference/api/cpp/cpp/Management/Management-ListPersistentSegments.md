---
title: "ListPersistentSegments() | C++"
slug: /cpp/cpp/Management-ListPersistentSegments
sidebar_label: "ListPersistentSegments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation retrieves information about persisted segments from data nodes. | C++"
type: docx
token: XhwtdeOEmoyc9YxuVpqck1ejnNe
sidebar_position: 16
keywords: 
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - lexical search
  - zilliz
  - zilliz cloud
  - cloud
  - ListPersistentSegments()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPersistentSegments()

This operation retrieves information about persisted segments from data nodes.

```cpp
Status ListPersistentSegments(const ListPersistentSegmentsRequest& request, ListPersistentSegmentsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListPersistentSegmentsRequest()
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

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The persisted segment information is carried in the response object.

- **response** (*ListPersistentSegmentsResponse*)

    - **Result** (*const std::vector&lt;SegmentInfo&gt;&*)

        Get information of segments. Each entry is a `SegmentInfo` with the following members.

        - **CollectionID** (*int64_t*)

            Collection ID which the segment belongs to.

        - **CollectionName** (*const std::string&*)

            Collection name which the segment belongs to.

        - **IsSorted** (*bool*)

            Whether the segment is sorted.

        - **Level** (*SegmentLevel*)

            Level of the segment.
            See SegmentLevel.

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

milvus::ListPersistentSegmentsResponse response;
status = client->ListPersistentSegments(
    milvus::ListPersistentSegmentsRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Segment count: " << response.Result().size() << std::endl;
```
