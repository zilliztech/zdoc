---
title: "drop_user() | Rust"
slug: /rust/rust/Authentication-drop_user
sidebar_label: "drop_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除用户账户。 | Rust"
type: origin
token: shared-Authentication-drop_user
displayed_sidebar: rustSidebar

---

# drop_user()

删除用户账户。

```rust
pub async fn drop_user(&self, request: DropUserRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
```

**请求字段：**

- `username: String`

    要删除的用户名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
client.drop_user(request).await?;
```
