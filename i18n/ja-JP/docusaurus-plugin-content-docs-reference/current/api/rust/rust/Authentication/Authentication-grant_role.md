---
title: "grant_role() | Rust"
slug: /rust/rust/Authentication-grant_role
sidebar_label: "grant_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザーにロールを割り当てます。 | Rust"
type: origin
token: shared-Authentication-grant_role
displayed_sidebar: rustSidebar

---

# grant_role()

ユーザーにロールを割り当てます。

```rust
pub async fn grant_role(&self, request: GrantRoleRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    ロールを割り当てるユーザーの名前です。必須です。

- `role_name: String`

    割り当てるロールの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.grant_role(request).await?;
```
