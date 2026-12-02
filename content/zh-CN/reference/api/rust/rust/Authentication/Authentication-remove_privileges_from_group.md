---
title: "remove_privileges_from_group() | Rust"
slug: /rust/rust/Authentication-remove_privileges_from_group
sidebar_label: "remove_privileges_from_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从权限组中移除权限。 | Rust"
type: origin
token: shared-Authentication-remove_privileges_from_group
displayed_sidebar: rustSidebar

---

# remove_privileges_from_group()

从权限组中移除权限。

```rust
pub async fn remove_privileges_from_group(&self, request: RemovePrivilegesFromGroupRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privileges(["Query"])
    .build()?;
```

**请求字段：**

- `group_name: String`

    要更新的权限组名称。必需。

- `privileges: HashSet<String>`

    要从权限组中移除的权限。至少需要一个非空权限。使用 `privilege()` 添加一个权限。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privilege("Query")
    .build()?;
client.remove_privileges_from_group(request).await?;
```
