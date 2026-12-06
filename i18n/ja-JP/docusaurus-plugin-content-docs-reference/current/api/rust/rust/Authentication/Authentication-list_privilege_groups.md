---
title: "list_privilege_groups() | Rust"
slug: /rust/rust/Authentication-list_privilege_groups
sidebar_label: "list_privilege_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "呼び出し元に表示される権限グループを一覧表示します。 | Rust"
type: origin
token: shared-Authentication-list_privilege_groups
displayed_sidebar: rustSidebar

---

# list_privilege_groups()

呼び出し元に表示される権限グループを一覧表示します。

```rust
pub async fn list_privilege_groups(&self, request: ListPrivilegeGroupsRequest) -> Result<ListPrivilegeGroupsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListPrivilegeGroupsRequest::builder()
    .build()?;
```

**リクエストフィールド：**

このリクエストはフィールドを受け取りません。

**戻り値の型：**

*Result\<ListPrivilegeGroupsResponse\>*

**戻り値：**

権限グループを含む **ListPrivilegeGroupsResponse** です。操作が失敗した場合は `Error` を返します。

```rust
ListPrivilegeGroupsResponse
    groups() // -> &[PrivilegeGroupInfo]
```

**メソッド：**

<NextChannel action="exclude">

- `groups()` (*&[PrivilegeGroupInfo]*) -

    クラスターで定義されている権限グループです。

    - `get_group_name()` (*&str*) -

        権限グループの名前です。

    - `get_privileges()` (*&[String]*) -

        グループ内の権限です。

</NextChannel>

<NextChannel action="include">

- `groups()` (*&[PrivilegeGroupInfo]*)

    クラスターで定義されている権限グループです。

    - `get_group_name()` (*&str*)

        権限グループの名前です。

    - `get_privileges()` (*&[String]*)

        グループ内の権限です。

</NextChannel>

## 例\{#example}

```rust
let request = ListPrivilegeGroupsRequest::builder().build()?;
let resp = client.list_privilege_groups(request).await?;
for group in resp.groups() {
    println!("{}: {:?}", group.get_group_name(), group.get_privileges());
}
```
