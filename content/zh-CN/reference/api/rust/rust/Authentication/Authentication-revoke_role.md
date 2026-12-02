---
title: "revoke_role() | Rust"
slug: /rust/rust/Authentication-revoke_role
sidebar_label: "revoke_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从用户移除角色分配。 | Rust"
type: origin
token: shared-Authentication-revoke_role
displayed_sidebar: rustSidebar

---

# revoke_role()

从用户移除角色分配。

```rust
pub async fn revoke_role(&self, request: RevokeRoleRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**请求字段：**

- `username: String`

    要移除其角色的用户的名称。必填。

- `role_name: String`

    要移除的角色的名称。必填。

**返回类型：**

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.revoke_role(request).await?;
```
