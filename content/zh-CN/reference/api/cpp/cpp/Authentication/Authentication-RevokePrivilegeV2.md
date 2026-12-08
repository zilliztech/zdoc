---
title: "RevokePrivilegeV2() | C++"
slug: /cpp/cpp/Authentication-RevokePrivilegeV2
sidebar_label: "RevokePrivilegeV2()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于撤销角色的权限或权限组。 | C++"
type: docx
token: RC3FdSxLbov3uixeCBlcWud8nCd
sidebar_position: 18
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - zilliz
  - zilliz cloud
  - cloud
  - RevokePrivilegeV2()
  - cppv30
displayed_sidebar: cppSidebar

---

# RevokePrivilegeV2()

此操作用于撤销角色的权限或权限组。

```cpp
Status RevokePrivilegeV2(const RevokePrivilegeV2Request& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = RevokePrivilegeV2Request()
    .WithRoleName(name)
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPrivilege(privilege);
```

**请求方法：**

- `WithRoleName(const std::string& name)`

    设置角色名称。

- `SetRoleName(const std::string& name)`

    设置角色名称。

- `WithDatabaseName(const std::string& db_name)`

    设置角色所属的目标 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置角色关联的目标 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPrivilege(const std::string& privilege)`

    设置权限名称。可用权限请参阅[此页面](https://milvus.io/docs/grant_privileges.md)。

- `SetPrivilege(const std::string& privilege)`

    设置权限名称。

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

status = client->RevokePrivilegeV2(milvus::RevokePrivilegeV2Request()
                                       .WithRoleName(role_name)
                                       .WithPrivilege(privilege_group_name)
                                       .WithCollectionName(collection_name));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
