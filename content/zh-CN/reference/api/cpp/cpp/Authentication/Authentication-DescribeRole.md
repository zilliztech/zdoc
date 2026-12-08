---
title: "DescribeRole() | C++"
slug: /cpp/cpp/Authentication-DescribeRole
sidebar_label: "DescribeRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作提供指定角色的详细信息。 | C++"
type: docx
token: U8KCdu2BRohC5CxZK7vch6TGnrc
sidebar_position: 6
keywords: 
  - AI 幻觉
  - AI 智能体
  - 语义搜索
  - 异常检测
  - Zilliz
  - Zilliz Cloud
  - 云
  - DescribeRole()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeRole()

此操作提供指定角色的详细信息。

```cpp
Status DescribeRole(const DescribeRoleRequest& request, DescribeRoleResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DescribeRoleRequest()
    .WithRoleName(name)
    .WithDatabaseName(db_name);
```

**请求方法：**

- `WithRoleName(const std::string& name)`

    设置要描述的角色名称。

- `SetRoleName(const std::string& name)`

    设置角色的名称。

- `WithDatabaseName(const std::string& db_name)`

    设置角色作用范围内的 Database 名称。可选。

- `SetDatabaseName(const std::string& db_name)`

    设置分配给该角色的 Database 名称。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，用于指示操作是否成功。

- **response** (*DescribeRoleResponse*)

    - **Desc** (*const RoleDesc&*)

        获取角色描述。以下成员属于 `RoleDesc`。

        - **Name** (*const std::string&*)

            角色的名称。

        - **Description** (*const std::string&*)

            获取角色描述。

        - **GrantItems** (*const std::vector&lt;GrantItem&gt;&*)

            授予该角色的权限列表。每个条目都是一个 `GrantItem` 普通结构体，包含以下字段。

            - **object_type_** (*std::string*)

                权限类型，例如 `Global` 或 `Collection`。

            - **object_name_** (*std::string*)

                权限对象名称，例如 Collection 名称或 `*`。

            - **db_name_** (*std::string*)

                该权限生效的 Database。

            - **role_name_** (*std::string*)

                被授予该权限的角色。

            - **privilege_** (*std::string*)

                权限名称，例如 `Insert` 或 `Search`。

            - **grantor_name_** (*std::string*)

                授予该权限的用户的名称。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

连接 MilvusClientV2 后，描述名为 &lt;role_name&gt; 的角色。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeRoleRequest()
    .WithRoleName(name)
    .WithDatabaseName(db_name);
milvus::DescribeRoleResponse response;
status = client->DescribeRole(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
