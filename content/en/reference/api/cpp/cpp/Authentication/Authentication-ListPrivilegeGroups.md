---
title: "ListPrivilegeGroups() | C++"
slug: /cpp/cpp/Authentication-ListPrivilegeGroups
sidebar_label: "ListPrivilegeGroups()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns a list of all privilege groups. | C++"
type: docx
token: JzwFd9yZqozzWdxQrHjcm8jynjc
sidebar_position: 13
keywords: 
  - Sparse vector
  - Vector Dimension
  - ANN Search
  - What are vector embeddings
  - zilliz
  - zilliz cloud
  - cloud
  - ListPrivilegeGroups()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPrivilegeGroups()

This operation returns a list of all privilege groups.

```cpp
Status ListPrivilegeGroups(const ListPrivilegeGroupsRequest& request, ListPrivilegeGroupsResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListPrivilegeGroupsRequest();
```

**REQUEST METHODS:**

This request has no builder methods.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The list of privilege groups is carried in the response object.

- **response** (*ListPrivilegeGroupsResponse*)

    - **Groups** (*const std::vector&lt;PrivilegeGroupInfo&gt;&*)

        Get information of privilege groups. Each entry is a `PrivilegeGroupInfo` with the following members.

        - **Name** (*const std::string&*)

            Name of the privilege group.

        - **Privileges** (*const std::vector&lt;std::string&gt;&*)

            List of privilege names included in this group.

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

milvus::ListPrivilegeGroupsRequest request;
milvus::ListPrivilegeGroupsResponse response;
status = client->ListPrivilegeGroups(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
