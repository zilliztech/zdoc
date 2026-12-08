---
title: "ListRoles() | C++"
slug: /cpp/cpp/Authentication-ListRoles
sidebar_label: "ListRoles()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会返回角色列表。 | C++"
type: docx
token: Syt3dskDpo3VcQxMu43cXcBFnre
sidebar_position: 14
keywords: 
  - 余弦距离
  - 什么是向量 Database
  - 向量数据库
  - 多模态向量 Database 检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListRoles()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRoles()

此操作会返回角色列表。

```cpp
Status ListRoles(const ListRolesRequest& request, ListRolesResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListRolesRequest();
```

**请求方法：**

此请求没有构建器方法。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。角色名称列表包含在响应对象中。

- **response** (*ListRolesResponse*)

    - **RoleNames** (*const std::vector&lt;std::string&gt;&*)

        获取角色名称。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListRolesRequest request;
milvus::ListRolesResponse response;
status = client->ListRoles(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
