---
title: "update_password() | Rust"
slug: /rust/rust/Authentication-update_password
sidebar_label: "update_password()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "更改现有用户的密码。 | Rust"
type: origin
token: shared-Authentication-update_password
displayed_sidebar: rustSidebar

---

# update_password()

更改现有用户的密码。

```rust
pub async fn update_password(&self, request: UpdatePasswordRequest) -> Result<()>
```

当请求设置 `reset_connection` 时，客户端会使用更新后的 username/password 凭据重新建立连接，以便后续请求使用新密码进行身份验证。密码更改会在连接重置之前应用于服务器端；如果重置失败，返回的错误会说明密码已更改，但连接无法重新建立。

## 请求语法\{#request-syntax}

```rust
let request = UpdatePasswordRequest::builder()
    .username("alice")
    .old_password("old_password")
    .new_password("new_password")
    .build()?;
```

**请求字段：**

- `username: String`

    要更改其密码的用户的名称。必需。

- `old_password: String`

    用户的当前密码。必需。

- `new_password: String`

    用户的新密码。必需。

- `description: Option<String>`

    用户的可选描述。

- `reset_connection: bool`

    是否在更新密码后使用新凭据重新建立连接。该值默认为 `false`。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = UpdatePasswordRequest::builder()
    .username("alice")
    .old_password("old_password")
    .new_password("new_password")
    .reset_connection(true)
    .build()?;
client.update_password(request).await?;
```
