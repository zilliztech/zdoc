---
title: "remove_privileges_from_group() | Rust"
slug: /rust/rust/Authentication-remove_privileges_from_group
sidebar_label: "remove_privileges_from_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "権限グループから権限を削除します。 | Rust"
type: origin
token: shared-Authentication-remove_privileges_from_group
displayed_sidebar: rustSidebar

---

# remove_privileges_from_group()

権限グループから権限を削除します。

```rust
pub async fn remove_privileges_from_group(&self, request: RemovePrivilegesFromGroupRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privileges(["Query"])
    .build()?;
```

**リクエストフィールド:**

- `group_name: String`

    更新する権限グループの名前です。必須です。

- `privileges: HashSet<String>`

    グループから削除する権限です。空でない権限が少なくとも 1 つ必要です。1 つ追加するには、`privilege()` を使用します。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privilege("Query")
    .build()?;
client.remove_privileges_from_group(request).await?;
```
