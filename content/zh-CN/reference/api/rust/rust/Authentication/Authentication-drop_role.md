---
title: "drop_role() | Rust"
slug: /rust/rust/Authentication-drop_role
sidebar_label: "drop_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除角色。 | Rust"
type: origin
token: shared-Authentication-drop_role
displayed_sidebar: rustSidebar

---

# drop_role()

删除角色。

```rust
pub async fn drop_role(&self, request: DropRoleRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropRoleRequest::builder()
    .role_name("analyst")
    .build()?;
```

**请求字段：**

- `role_name: String`

    要删除的角色的名称。必需。

- `force: bool`

    即使角色仍分配给用户，是否也强制删除。该值默认为 `false`。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropRoleRequest::builder()
    .role_name("analyst")
    .force(true)
    .build()?;
client.drop_role(request).await?;
```
