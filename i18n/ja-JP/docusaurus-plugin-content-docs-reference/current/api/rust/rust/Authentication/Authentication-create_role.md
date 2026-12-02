---
title: "create_role() | Rust"
slug: /rust/rust/Authentication-create_role
sidebar_label: "create_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "権限を受け取ることができるロールを作成します。 | Rust"
type: origin
token: shared-Authentication-create_role
displayed_sidebar: rustSidebar

---

# create_role()

権限を受け取ることができるロールを作成します。

```rust
pub async fn create_role(&self, request: CreateRoleRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .build()?;
```

**リクエストフィールド：**

- `role_name: String`

    作成するロールの名前です。必須です。

- `description: String`

    ロールの説明です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries")
    .build()?;
client.create_role(request).await?;
```
