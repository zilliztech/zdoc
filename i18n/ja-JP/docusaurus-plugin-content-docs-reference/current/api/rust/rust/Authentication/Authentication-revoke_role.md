---
title: "revoke_role() | Rust"
slug: /rust/rust/Authentication-revoke_role
sidebar_label: "revoke_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザーからロールの割り当てを削除します。 | Rust"
type: origin
token: shared-Authentication-revoke_role
displayed_sidebar: rustSidebar

---

# revoke_role()

ユーザーからロールの割り当てを削除します。

```rust
pub async fn revoke_role(&self, request: RevokeRoleRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    ロールの割り当てを削除するユーザーの名前です。必須です。

- `role_name: String`

    削除するロールの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.revoke_role(request).await?;
```
