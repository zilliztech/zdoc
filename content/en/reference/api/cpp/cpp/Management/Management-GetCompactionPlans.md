---
title: "GetCompactionPlans() | C++"
slug: /cpp/cpp/Management-GetCompactionPlans
sidebar_label: "GetCompactionPlans()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation fetches the current state and merge plans of a compaction job on a collection. Pass the compaction job ID returned by Compact(). | C++"
type: docx
token: Q9LBd7Mano2Sgyx3wJUcv4YrnLc
sidebar_position: 9
keywords: 
  - openai vector db
  - natural language processing database
  - cheap vector database
  - Managed vector database
  - zilliz
  - zilliz cloud
  - cloud
  - GetCompactionPlans()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetCompactionPlans()

This operation fetches the current state and merge plans of a compaction job on a collection. Pass the compaction job ID returned by Compact().

```cpp
Status GetCompactionPlans(const GetCompactionPlansRequest& request, GetCompactionPlansResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = GetCompactionPlansRequest()
    .WithCompactionID(id);
```

**REQUEST METHODS:**

- `WithCompactionID(int64_t id)`

    Sets the ID of the compaction job to query, which is returned by Compact().

- `SetCompactionID(int64_t id)`

    Set compaction job ID returned by Compact().

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The compaction state and merge plans are carried in the response: call Plans() to get the list of plans, each [CompactionPlan](./Management-CompactionPlan) mapping its source segments to its output targets, and State() for the [CompactionStateCode](./Management-CompactionStateCode).

- **response** (*GetCompactionPlansResponse*)

    - **Plans** (*const CompactionPlans&*)

        Get plans of the compaction.
        See [CompactionPlan](./Management-CompactionPlan).

    - **CompactionID** (*int64_t*)

        Get the id of the compaction.

    - **State** (*CompactionStateCode*)

        Get the state of the compaction.
        See [CompactionStateCode](./Management-CompactionStateCode).

    - **CollectionName** (*const std::string&*)

        Get the collection name to which the compaction tasks belong.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call GetCompactionPlans() on a connected MilvusClientV2 to fetch the state and merge plans of a compaction job.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

int64_t compaction_id = 448702239994542855;

auto request = milvus::GetCompactionPlansRequest().WithCompactionID(compaction_id);
milvus::GetCompactionPlansResponse response;
status = client->GetCompactionPlans(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::cout << "compaction state: " << static_cast<int>(response.State()) << std::endl;
for (const auto& plan : response.Plans()) {
    std::cout << "plan merges " << plan.SourceSegments().size() << " segments into segment "
              << plan.DestinySegemnt() << std::endl;
}
```
