---
title: "drop_role() | Rust"
slug: /rust/rust/Authentication-drop_role
sidebar_label: "drop_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ロールを削除します。 | Rust"
type: origin
token: shared-Authentication-drop_role
displayed_sidebar: rustSidebar

---

# drop_role()

ロールを削除します。

```rust
pub async fn drop_role(&self, request: DropRoleRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropRoleRequest::builder()
    .role_name("analyst")
    .build()?;
```

**リクエストフィールド：**

- `role_name: String`

    削除するロールの名前です。必須です。

- `force: bool`

    ロールがまだユーザーに割り当てられている場合でも、強制的に削除するかどうかです。デフォルトは `false` です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropRoleRequest::builder()
    .role_name("analyst")
    .force(true)
    .build()?;
client.drop_role(request).await?;
```
