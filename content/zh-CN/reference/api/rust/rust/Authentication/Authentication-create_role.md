---
title: "create_role() | Rust"
slug: /rust/rust/Authentication-create_role
sidebar_label: "create_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个可接收权限的角色。 | Rust"
type: origin
token: shared-Authentication-create_role
displayed_sidebar: rustSidebar

---

# create_role()

创建一个可接收权限的角色。

```rust
pub async fn create_role(&self, request: CreateRoleRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .build()?;
```

**请求字段：**

- `role_name: String`

    要创建的角色名称。必需。

- `description: String`

    角色的描述。

**返回类型：**

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries")
    .build()?;
client.create_role(request).await?;
```
