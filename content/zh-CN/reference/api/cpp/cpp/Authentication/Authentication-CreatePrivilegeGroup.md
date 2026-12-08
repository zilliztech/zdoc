---
title: "CreatePrivilegeGroup() | C++"
slug: /cpp/cpp/Authentication-CreatePrivilegeGroup
sidebar_label: "CreatePrivilegeGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会创建权限组。 | C++"
type: origin
token: shared-Authentication-CreatePrivilegeGroup
displayed_sidebar: cppSidebar

---

# CreatePrivilegeGroup()

此操作会创建权限组。

```cpp
Status CreatePrivilegeGroup(const CreatePrivilegeGroupRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = CreatePrivilegeGroupRequest()
    .WithGroupName(name);
```

**请求方法：**

- `WithGroupName(const std::string& name)`

    设置权限组的名称。

- `SetGroupName(const std::string& name)`

    设置权限组名称。

**返回：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认是否成功。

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

status = client->CreatePrivilegeGroup(
    milvus::CreatePrivilegeGroupRequest()
        .WithGroupName(privilege_group_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
