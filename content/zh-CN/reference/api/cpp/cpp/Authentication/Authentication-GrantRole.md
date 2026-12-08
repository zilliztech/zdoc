---
title: "GrantRole() | C++"
slug: /cpp/cpp/Authentication-GrantRole
sidebar_label: "GrantRole()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于向用户授予角色。 | C++"
type: docx
token: HTwuddpIBoOKoMxhde4c9BMHnwd
sidebar_position: 12
keywords: 
  - private llms
  - nn search
  - llm eval
  - Sparse vs Dense
  - zilliz
  - zilliz cloud
  - cloud
  - GrantRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# GrantRole()

此操作用于向用户授予角色。

```cpp
Status GrantRole(const GrantRoleRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GrantRoleRequest()
    .WithUserName(name)
    .WithRoleName(name);
```

**请求方法：**

- `WithUserName(const std::string& name)`

    设置此操作的目标用户名。

- `SetUserName(const std::string& name)`

    设置用户的名称，并向该用户授予角色。

- `WithRoleName(const std::string& name)`

    设置要授予的角色名称。

- `SetRoleName(const std::string& name)`

    设置角色名称。

**返回值：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作是否成功。

**异常处理：**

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

status = client->GrantRole(
    milvus::GrantRoleRequest()
        .WithUserName(user_name)
        .WithRoleName(role_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
