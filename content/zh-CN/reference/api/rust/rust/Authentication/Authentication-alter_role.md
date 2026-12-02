---
title: "alter_role() | Rust"
slug: /rust/rust/Authentication-alter_role
sidebar_label: "alter_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "更新角色的可变属性。 | Rust"
type: origin
token: shared-Authentication-alter_role
displayed_sidebar: rustSidebar

---

# alter_role()

更新角色的可变属性。

```rust
pub async fn alter_role(&self, request: AlterRoleRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
```

**请求字段：**

- `role_name: String`

    要更新的角色名称。必需。

- `description: String`

    角色的新描述。

**返回类型：**

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
client.alter_role(request).await?;
```
