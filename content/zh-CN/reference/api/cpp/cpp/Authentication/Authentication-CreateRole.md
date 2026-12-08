---
title: "CreateRole() | C++"
slug: /cpp/cpp/Authentication-CreateRole
sidebar_label: "CreateRole()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建具有特定权限的角色。 | C++"
type: origin
token: shared-Authentication-CreateRole
displayed_sidebar: cppSidebar

---

# CreateRole()

创建具有特定权限的角色。

```cpp
Status CreateRole(const CreateRoleRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = CreateRoleRequest()
    .WithRoleName(name)
    .WithDescription(description);
```

**请求方法：**

- `WithRoleName(const std::string& name)`

    设置角色的名称。

- `SetRoleName(const std::string& name)`

    设置角色的名称。

- `WithDescription(const std::string& description)`

    设置角色的描述。

- `SetDescription(const std::string& description)`

    设置角色的描述。

**返回：**

*[Status](./Client-Status)*

返回一个状态，指示操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何通过 C++ SDK 使用 CreateRole()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::CreateRoleRequest();
util::CheckStatus(client->CreateRole(request));
```
