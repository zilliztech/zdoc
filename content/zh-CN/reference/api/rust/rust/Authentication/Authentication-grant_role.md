---
title: "grant_role() | Rust"
slug: /rust/rust/Authentication-grant_role
sidebar_label: "grant_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "为用户分配角色。 | Rust"
type: origin
token: shared-Authentication-grant_role
displayed_sidebar: rustSidebar

---

# grant_role()

为用户分配角色。

```rust
pub async fn grant_role(&self, request: GrantRoleRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**请求字段：**

- `username: String`

    要向其分配角色的用户名。必需。

- `role_name: String`

    要分配的角色名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.grant_role(request).await?;
```
