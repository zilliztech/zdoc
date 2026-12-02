---
title: "create_user() | Rust"
slug: /rust/rust/Authentication-create_user
sidebar_label: "create_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "使用用户名和密码创建用户账户。 | Rust"
type: origin
token: shared-Authentication-create_user
displayed_sidebar: rustSidebar

---

# create_user()

使用用户名和密码创建用户账户。

```rust
pub async fn create_user(&self, request: CreateUserRequest) -> Result<()>
```

调用方必须具有相应的管理权限。Milvus 可以在禁用授权的情况下接受 RBAC 管理调用；当部署必须为后续操作强制执行由此产生的权限时，需要启用授权。

## 请求语法\{#request-syntax}

```rust
let request = CreateUserRequest::builder()
    .username("alice")
    .password("Test1234!")
    .build()?;
```

**请求字段：**

- `username: String`

    要创建的用户的名称。必填。

- `password: String`

    用户的密码。必填。

- `description: Option<String>`

    用户的描述（可选）。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateUserRequest::builder()
    .username("alice")
    .password("Test1234!")
    .description("data engineer")
    .build()?;
client.create_user(request).await?;
```
