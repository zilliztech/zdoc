---
title: "add_privileges_to_group() | Rust"
slug: /rust/rust/Authentication-add_privileges_to_group
sidebar_label: "add_privileges_to_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向权限组添加权限。 | Rust"
type: origin
token: shared-Authentication-add_privileges_to_group
displayed_sidebar: rustSidebar

---

# add_privileges_to_group()

向权限组添加权限。

```rust
pub async fn add_privileges_to_group(&self, request: AddPrivilegesToGroupRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privileges(["Search", "Query"])
    .build()?;
```

**请求字段：**

- `group_name: String`

    要更新的权限组名称。必需。

- `privileges: HashSet<String>`

    要添加到该权限组的权限。至少需要一个非空权限。使用 `privilege()` 添加一个权限。

**返回类型：**

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privilege("Search")
    .privilege("Query")
    .build()?;
client.add_privileges_to_group(request).await?;
```
