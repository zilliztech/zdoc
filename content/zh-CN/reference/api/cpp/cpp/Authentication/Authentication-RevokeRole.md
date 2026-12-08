---
title: "RevokeRole() | C++"
slug: /cpp/cpp/Authentication-RevokeRole
sidebar_label: "RevokeRole()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于撤销用户的角色。 | C++"
type: docx
token: EyJ4d9M4joZE3WxIoIac1hTNnng
sidebar_position: 19
keywords: 
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - zilliz
  - zilliz cloud
  - cloud
  - RevokeRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# RevokeRole()

此操作用于撤销用户的角色。

```cpp
Status RevokeRole(const RevokeRoleRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = RevokeRoleRequest()
    .WithUserName(name)
    .WithRoleName(name);
```

**请求方法：**

- `WithUserName(const std::string& name)`

    设置此操作目标用户的名称。

- `SetUserName(const std::string& name)`

    设置用户的名称，并向该用户授予角色。

- `WithRoleName(const std::string& name)`

    设置要撤销的角色的名称。

- `SetRoleName(const std::string& name)`

    设置角色的名称。

**返回值：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RevokeRole(
    milvus::RevokeRoleRequest()
        .WithUserName(user_name)
        .WithRoleName(role_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
