---
title: "GrantPrivilege() | C++"
slug: /cpp/cpp/Authentication-GrantPrivilege
sidebar_label: "GrantPrivilege()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于针对特定对象向角色授予权限。 | C++"
type: docx
token: FPhDdyJa4oTIAxx6dHAcn9nynld
sidebar_position: 24
keywords: 
  - 自然语言处理
  - 神经网络
  - 深度学习
  - 知识库
  - Zilliz
  - Zilliz Cloud
  - 云
  - GrantPrivilege()
  - cppv30
displayed_sidebar: cppSidebar

---

# GrantPrivilege()

此操作用于针对特定对象向角色授予权限。

```cpp
Status GrantPrivilege(const GrantPrivilegeRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GrantPrivilegeRequest()
    .WithRoleName(name)
    .WithObjectType(object_type)
    .WithObjectName(object_name)
    .WithPrivilege(privilege)
    .WithDatabaseName(db_name);
```

**请求方法：**

- `WithRoleName(const std::string& name)`

    设置角色名称。

- `SetRoleName(const std::string& name)`

    设置角色的名称。

- `WithObjectType(const std::string& object_type)`

    设置目标对象的类型，例如 `Collection` 或 `Global`。

- `SetObjectType(const std::string& object_type)`

    设置权限所适用的对象类型。

- `WithObjectName(const std::string& object_name)`

    设置目标对象的名称。使用 `*` 可将权限应用于给定类型的所有对象。

- `SetObjectName(const std::string& object_name)`

    设置权限所适用的对象名称。

- `WithPrivilege(const std::string& privilege)`

    设置要授予的权限名称。有关可用权限，请参见 [授予权限](https://milvus.io/docs/grant_privileges.md)。

- `SetPrivilege(const std::string& privilege)`

    设置权限的名称。

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果该值为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置 Database 名称。

**返回值：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作成功。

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

status = client->GrantPrivilege(
    milvus::GrantPrivilegeRequest()
        .WithRoleName(role_name)
        .WithObjectType("Collection")
        .WithObjectName(collection_name)
        .WithPrivilege("Search")
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
