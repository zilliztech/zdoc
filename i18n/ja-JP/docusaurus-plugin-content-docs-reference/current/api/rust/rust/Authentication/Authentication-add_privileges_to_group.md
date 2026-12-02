---
title: "add_privileges_to_group() | Rust"
slug: /rust/rust/Authentication-add_privileges_to_group
sidebar_label: "add_privileges_to_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "権限グループに権限を追加します。 | Rust"
type: origin
token: shared-Authentication-add_privileges_to_group
displayed_sidebar: rustSidebar

---

# add_privileges_to_group()

権限グループに権限を追加します。

```rust
pub async fn add_privileges_to_group(&self, request: AddPrivilegesToGroupRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privileges(["Search", "Query"])
    .build()?;
```

**リクエストフィールド:**

- `group_name: String`

    更新する権限グループの名前です。必須です。

- `privileges: HashSet<String>`

    グループに追加する権限です。空でない権限が少なくとも 1 つ必要です。1 つ追加するには、`privilege()` を使用します。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privilege("Search")
    .privilege("Query")
    .build()?;
client.add_privileges_to_group(request).await?;
```
