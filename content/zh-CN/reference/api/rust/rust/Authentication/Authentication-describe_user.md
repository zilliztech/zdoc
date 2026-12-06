---
title: "describe_user() | Rust"
slug: /rust/rust/Authentication-describe_user
sidebar_label: "describe_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "获取用户及其角色分配。 | Rust"
type: origin
token: shared-Authentication-describe_user
displayed_sidebar: rustSidebar

---

# describe_user()

获取用户及其角色分配。

```rust
pub async fn describe_user(&self, request: DescribeUserRequest) -> Result<DescribeUserResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
```

**请求字段：**

- `username: String`

    要描述的用户名称。必需。

- `include_roles: bool`

    响应是否包含分配给该用户的角色。该值默认为 `true`。

**返回类型：**

*Result\<DescribeUserResponse\>*

**返回：**

一个包含用户描述的 **DescribeUserResponse**。如果操作失败，则返回 `Error`。

```rust
DescribeUserResponse
    users() // -> &[UserDescription]
```

**方法：**

<NextChannel action="exclude">

- `users()` （*&[UserDescription]*） -

    用户描述，包括其角色和权限。

    - `get_username()` （*&str*） -

        用户名称。

    - `get_description()` （*&str*） -

        用户描述。

    - `get_roles()` （*&[String]*） -

        分配给用户的角色。

</NextChannel>

<NextChannel action="include">

- `users()` (*&[UserDescription]*)

    用户描述，包括其角色和权限。

    - `get_username()` (*&str*)

        用户名称。

    - `get_description()` (*&str*)

        用户描述。

    - `get_roles()` (*&[String]*)

        分配给用户的角色。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
let resp = client.describe_user(request).await?;
for user in resp.users() {
    println!("{}: {:?}", user.get_username(), user.get_roles());
}
```
