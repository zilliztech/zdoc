---
title: "grant_privilege() | Rust"
slug: /rust/rust/Authentication-grant_privilege
sidebar_label: "grant_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向角色授予对资源的权限。 | Rust"
type: origin
token: shared-Authentication-grant_privilege
displayed_sidebar: rustSidebar

---

# grant_privilege()

向角色授予对资源的权限。

```rust
pub async fn grant_privilege(&self, request: GrantPrivilegeRequest) -> Result<()>
```

Collection 范围的授权使用 v2 权限 RPC；通过旧版 `object_type`/`object_name` 接口配置的授权（例如 USER 对象或显式 GLOBAL 作用域）使用 v1 `OperatePrivilege` RPC。这两种接口互斥。

## 请求语法\{#request-syntax}

```rust
let request = GrantPrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
```

**请求字段：**

- `role_name: String`

    接收该权限的角色名称。必填。

- `database_name: String`

    拥有目标资源的 Database。必填。

- `collection_name: String`

    该权限适用的 Collection 名称。除非使用旧版 `object_type`/`object_name` 接口，否则为必填。

- `privilege: String`

    要授予的权限名称，例如 `Search`、`Query` 或 `Insert`。必填。

- `object_type: Option<String>`

    旧版 v1 对象类型，例如 `User` 或 `Global`。必须与 `object_name` 配对使用；与 `collection_name` 互斥。

- `object_name: Option<String>`

    旧版 v1 对象名称。必须与 `object_type` 配对使用；与 `collection_name` 互斥。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = GrantPrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
client.grant_privilege(request).await?;
```
