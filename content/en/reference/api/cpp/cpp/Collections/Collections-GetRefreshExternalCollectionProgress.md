---
title: "GetRefreshExternalCollectionProgress() | C++"
slug: /cpp/cpp/Collections-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation gets progress for a refresh-external-collection job. Use it to poll job completion and inspect failure reasons. | C++"
type: docx
token: X9AodAxugobD0Yxt7S9c27z9nNg
sidebar_position: 39
keywords: 
  - Zilliz Cloud
  - what is milvus
  - milvus database
  - milvus lite
  - zilliz
  - zilliz cloud
  - cloud
  - GetRefreshExternalCollectionProgress()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetRefreshExternalCollectionProgress()

This operation gets progress for a refresh-external-collection job. Use it to poll job completion and inspect failure reasons.

```cpp
Status GetRefreshExternalCollectionProgress(const GetRefreshExternalCollectionProgressRequest& request, GetRefreshExternalCollectionProgressResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
```

**REQUEST METHODS:**

- `WithJobID(int64_t job_id)`

    Sets the refresh job ID returned by `RefreshExternalCollection()`.

- `SetJobID(int64_t job_id)`

    Set the refresh job identifier.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The refresh job information is carried in the response object.

- **response** (*GetRefreshExternalCollectionProgressResponse*)

    - **JobInfo** (*const RefreshExternalCollectionJobInfo&*)

        Get the refresh job information. The following members belong to `RefreshExternalCollectionJobInfo`.
        See [RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo).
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

auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
milvus::GetRefreshExternalCollectionProgressResponse response;
status = client->GetRefreshExternalCollectionProgress(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

