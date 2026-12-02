---
title: "alter_role() | Rust"
slug: /rust/rust/Authentication-alter_role
sidebar_label: "alter_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ロールの変更可能なプロパティを更新します。 | Rust"
type: origin
token: shared-Authentication-alter_role
displayed_sidebar: rustSidebar

---

# alter_role()

ロールの変更可能なプロパティを更新します。

```rust
pub async fn alter_role(&self, request: AlterRoleRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
```

**リクエストフィールド：**

- `role_name: String`

    更新するロールの名前です。必須です。

- `description: String`

    ロールの新しい説明です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
client.alter_role(request).await?;
```
