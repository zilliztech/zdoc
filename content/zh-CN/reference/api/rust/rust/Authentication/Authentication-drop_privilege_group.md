---
title: "drop_privilege_group() | Rust"
slug: /rust/rust/Authentication-drop_privilege_group
sidebar_label: "drop_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除权限组。 | Rust"
type: origin
token: shared-Authentication-drop_privilege_group
displayed_sidebar: rustSidebar

---

# drop_privilege_group()

删除权限组。

```rust
pub async fn drop_privilege_group(&self, request: DropPrivilegeGroupRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**请求字段：**

- `group_name: String`

    要删除的权限组名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.drop_privilege_group(request).await?;
```
