---
title: "create_privilege_group() | Rust"
slug: /rust/rust/Authentication-create_privilege_group
sidebar_label: "create_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "名前付き特権グループを作成します。 | Rust"
type: origin
token: shared-Authentication-create_privilege_group
displayed_sidebar: rustSidebar

---

# create_privilege_group()

名前付き特権グループを作成します。

```rust
pub async fn create_privilege_group(&self, request: CreatePrivilegeGroupRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**リクエストフィールド：**

- `group_name: String`

    作成する特権グループの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.create_privilege_group(request).await?;
```
