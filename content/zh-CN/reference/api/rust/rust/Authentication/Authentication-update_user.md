---
title: "update_user() | Rust"
slug: /rust/rust/Authentication-update_user
sidebar_label: "update_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "更新用户账户的可变属性。 | Rust"
type: origin
token: shared-Authentication-update_user
displayed_sidebar: rustSidebar

---

# update_user()

更新用户账户的可变属性。

```rust
pub async fn update_user(&self, request: UpdateUserRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
```

**请求字段：**

- `username: String`

    要更新的用户名称。必需。

- `description: String`

    用户的新描述。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
client.update_user(request).await?;
```
