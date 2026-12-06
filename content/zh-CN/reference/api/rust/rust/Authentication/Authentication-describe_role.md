---
title: "describe_role() | Rust"
slug: /rust/rust/Authentication-describe_role
sidebar_label: "describe_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索角色及其分配项。 | Rust"
type: origin
token: shared-Authentication-describe_role
displayed_sidebar: rustSidebar

---

# describe_role()

检索角色及其分配项。

```rust
pub async fn describe_role(&self, request: DescribeRoleRequest) -> Result<DescribeRoleResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeRoleRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .build()?;
```

**请求字段：**

- `role_name: String`

    要描述的角色名称。必需。

- `database_name: String`

    用于解析该角色授权的 Database 范围。

**返回类型：**

*Result\<DescribeRoleResponse\>*

**返回：**

一个包含角色说明的 **DescribeRoleResponse**。如果操作失败，则返回 `Error`。

```rust
DescribeRoleResponse
    description() // -> &RoleDescription
```

**方法：**

<NextChannel action="exclude">

- `description()` （*&RoleDescription*） -

    角色说明，包括其授权。

    - `get_role_name()` （*&str*） -

        角色的名称。

    - `get_description()` （*&str*） -

        角色的说明。

    - `get_grant_items()` （*&[GrantItem]*） -

        授予该角色的权限。

        - `get_object_type()` （*&str*） -

            权限适用的对象类型。

        - `get_object_name()` （*&str*） -

            权限适用的对象名称。

        - `get_database_name()` （*&str*） -

            授权的 Database 范围。

        - `get_role_name()` （*&str*） -

            授权所属的角色。

        - `get_privilege()` （*&str*） -

            授予的权限。

        - `get_grantor_name()` （*&str*） -

            授予该权限的用户。

</NextChannel>

<NextChannel action="include">

- `description()` (*&RoleDescription*)

    角色说明，包括其授权。

    - `get_role_name()` (*&str*)

        角色的名称。

    - `get_description()` (*&str*)

        角色的说明。

    - `get_grant_items()` (*&[GrantItem]*)

        授予该角色的权限。

        - `get_object_type()` (*&str*)

            权限适用的对象类型。

        - `get_object_name()` (*&str*)

            权限适用的对象名称。

        - `get_database_name()` (*&str*)

            授权的 Database 范围。

        - `get_role_name()` (*&str*)

            授权所属的角色。

        - `get_privilege()` (*&str*)

            授予的权限。

        - `get_grantor_name()` (*&str*)

            授予该权限的用户。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeRoleRequest::builder()
    .role_name("analyst")
    .build()?;
let resp = client.describe_role(request).await?;
for grant in resp.description().get_grant_items() {
    println!("grant: {} on {}", grant.get_privilege(), grant.get_object_name());
}
```
