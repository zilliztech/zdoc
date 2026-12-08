---
title: "GetCompactionState() | C++"
slug: /cpp/cpp/Management-GetCompactionState
sidebar_label: "GetCompactionState()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation gets the status of a compaction job. | C++"
type: docx
token: G7OGdOxABoDWKMxUZDncelbanEd
sidebar_position: 10
keywords: 
  - Video similarity search
  - Vector retrieval
  - Audio similarity search
  - Elastic vector database
  - zilliz
  - zilliz cloud
  - cloud
  - GetCompactionState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetCompactionState()

This operation gets the status of a compaction job.

```cpp
Status GetCompactionState(const GetCompactionStateRequest& request, GetCompactionStateResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = GetCompactionStateRequest()
    .WithCompactionID(id);
```

**REQUEST METHODS:**

- `WithCompactionID(int64_t id)`

    Sets the compaction job ID returned by `Compact()`.

- `SetCompactionID(int64_t id)`

    Set compaction job ID returned by `Compact()`.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The compaction state is carried in the response object.

- **response** (*GetCompactionStateResponse*)

    - **State** (*const CompactionState&*)

        Get state of the compaction. The following members belong to `CompactionState`.

        - **CompletedPlan** (*int64_t*)

            Number of completed plans.

        - **ExecutingPlan** (*int64_t*)

            Executing plan ID.

        - **FailedPlan** (*int64_t*)

            Number of failed plans.

        - **State** (*CompactionStateCode*)

            Compaction state code.
            See [CompactionStateCode](./Management-CompactionStateCode).

        - **TimeoutPlan** (*int64_t*)

            Number of timeout plans.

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

int64_t compaction_id = 12345;  // obtained from Compact()

milvus::GetCompactionStateResponse response;
status = client->GetCompactionState(
    milvus::GetCompactionStateRequest()
        .WithCompactionID(compaction_id),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "State: " << static_cast<int>(response.State().State()) << std::endl;
```
