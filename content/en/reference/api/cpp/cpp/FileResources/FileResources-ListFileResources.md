---
title: "ListFileResources() | C++"
slug: /cpp/cpp/FileResources-ListFileResources
sidebar_label: "ListFileResources()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation lists registered file resources. Use it to discover resource names and paths available to server-side features. | C++"
type: docx
token: LHdcdoz6OoQajtx3SMMcGLjcnFh
sidebar_position: 2
keywords: 
  - milvus database
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - ListFileResources()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListFileResources()

This operation lists registered file resources. Use it to discover resource names and paths available to server-side features.

```cpp
Status ListFileResources(const ListFileResourcesRequest& request, ListFileResourcesResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::ListFileResourcesRequest();
```

**REQUEST METHODS:**

This request has no builder methods.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The list of registered file resources is carried in the response object.

- **response** (*ListFileResourcesResponse*)

    - **Resources** (*const std::vector&lt;FileResourceInfo&gt;&*)

        Get the file resources. Each entry is a `FileResourceInfo` with the following members.

        - **Name** (*const std::string&*)

            Name of the resource.

        - **Path** (*const std::string&*)

            File path of the resource.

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

auto request = milvus::ListFileResourcesRequest();
milvus::ListFileResourcesResponse response;
status = client->ListFileResources(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

