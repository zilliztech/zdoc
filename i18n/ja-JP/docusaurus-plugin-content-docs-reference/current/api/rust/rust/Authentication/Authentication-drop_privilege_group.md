---
title: "drop_privilege_group() | Rust"
slug: /rust/rust/Authentication-drop_privilege_group
sidebar_label: "drop_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "特権グループを削除します。 | Rust"
type: origin
token: shared-Authentication-drop_privilege_group
displayed_sidebar: rustSidebar

---

# drop_privilege_group()

特権グループを削除します。

```rust
pub async fn drop_privilege_group(&self, request: DropPrivilegeGroupRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**リクエストフィールド：**

- `group_name: String`

    削除する特権グループの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.drop_privilege_group(request).await?;
```
