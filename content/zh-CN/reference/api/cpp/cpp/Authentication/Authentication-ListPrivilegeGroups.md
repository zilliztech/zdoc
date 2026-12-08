---
title: "ListPrivilegeGroups() | C++"
slug: /cpp/cpp/Authentication-ListPrivilegeGroups
sidebar_label: "ListPrivilegeGroups()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回所有权限组的列表。 | C++"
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

此操作返回所有权限组的列表。

```cpp
Status ListPrivilegeGroups(const ListPrivilegeGroupsRequest& request, ListPrivilegeGroupsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListPrivilegeGroupsRequest();
```

**请求方法：**

此请求没有构建器方法。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。权限组列表包含在响应对象中。

- **response** (*ListPrivilegeGroupsResponse*)

    - **Groups** (*const std::vector&lt;PrivilegeGroupInfo&gt;&*)

        获取权限组的信息。每个条目都是一个 `PrivilegeGroupInfo`，包含以下成员。

        - **Name** (*const std::string&*)

            权限组的名称。

        - **Privileges** (*const std::vector&lt;std::string&gt;&*)

            此组中包含的权限名称列表。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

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
