---
title: "revoke_privilege() | Rust"
slug: /rust/rust/Authentication-revoke_privilege
sidebar_label: "revoke_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从角色撤销权限。 | Rust"
type: origin
token: shared-Authentication-revoke_privilege
displayed_sidebar: rustSidebar

---

# revoke_privilege()

从角色撤销权限。

```rust
pub async fn revoke_privilege(&self, request: RevokePrivilegeRequest) -> Result<()>
```

针对 Collection 范围的撤销操作使用 v2 权限 RPC；使用旧版 `object_type`/`object_name` 接口配置的撤销操作使用 v1 `OperatePrivilege` RPC。这两种接口互斥。

## 请求语法\{#request-syntax}

```rust
let request = RevokePrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
```

**参数：**

- `role_name: String`

    失去该权限的角色名称。必需。

- `database_name: String`

    目标资源所属的 Database。必需。

- `collection_name: String`

    该权限适用的 Collection 名称。除非使用旧版 `object_type`/`object_name` 接口，否则为必需。

- `privilege: String`

    要撤销的权限名称，例如 `Search`、`Query` 或 `Insert`。必需。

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
let request = RevokePrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
client.revoke_privilege(request).await?;
```
