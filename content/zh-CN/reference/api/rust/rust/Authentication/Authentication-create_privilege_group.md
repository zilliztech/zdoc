---
title: "create_privilege_group() | Rust"
slug: /rust/rust/Authentication-create_privilege_group
sidebar_label: "create_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个具名权限组。 | Rust"
type: origin
token: shared-Authentication-create_privilege_group
displayed_sidebar: rustSidebar

---

# create_privilege_group()

创建一个具名权限组。

```rust
pub async fn create_privilege_group(&self, request: CreatePrivilegeGroupRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**请求字段：**

- `group_name: String`

    要创建的权限组名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.create_privilege_group(request).await?;
```
