---
title: "AddPrivilegesToGroup() | C++"
slug: /cpp/cpp/Authentication-AddPrivilegesToGroup
sidebar_label: "AddPrivilegesToGroup()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会向权限组添加权限。 | C++"
type: origin
token: shared-Authentication-AddPrivilegesToGroup
displayed_sidebar: cppSidebar

---

# AddPrivilegesToGroup()

此操作会向权限组添加权限。

```cpp
Status AddPrivilegesToGroup(const AddPrivilegesToGroupRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = AddPrivilegesToGroupRequest()
    .WithGroupName(name)
    .WithPrivileges(privileges);
```

**请求方法：**

- `WithGroupName(const std::string& name)`

    设置此操作的目标权限组名称。

- `SetGroupName(const std::string& name)`

    设置此操作的目标权限组名称。

- `WithPrivileges(std::set<std::string>&& privileges)`

    设置要添加到指定组的权限。

- `SetPrivileges(std::set<std::string>&& privileges)`

    设置要添加到指定组的权限。

- `AddPrivilege(const std::string& privilege)`

    添加要授予指定组的一项权限。

**返回：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作成功。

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

std::set<std::string> privileges = {"Search", "Query"};
status = client->AddPrivilegesToGroup(
    milvus::AddPrivilegesToGroupRequest()
        .WithGroupName(privilege_group_name)
        .WithPrivileges(std::move(privileges))
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
