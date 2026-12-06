---
title: "describe_role() | Rust"
slug: /rust/rust/Authentication-describe_role
sidebar_label: "describe_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ロールとその割り当てを取得します。 | Rust"
type: origin
token: shared-Authentication-describe_role
displayed_sidebar: rustSidebar

---

# describe_role()

ロールとその割り当てを取得します。

```rust
pub async fn describe_role(&self, request: DescribeRoleRequest) -> Result<DescribeRoleResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeRoleRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .build()?;
```

**リクエストフィールド:**

- `role_name: String`

    取得対象のロールの名前です。必須です。

- `database_name: String`

    ロールの権限付与を解決するために使用するデータベーススコープです。

**戻り値の型:**

*Result\<DescribeRoleResponse\>*

**戻り値:**

ロールの説明を含む **DescribeRoleResponse** です。操作に失敗した場合は `Error` を返します。

```rust
DescribeRoleResponse
    description() // -> &RoleDescription
```

**メソッド:**

<NextChannel action="exclude">

- `description()` (*&RoleDescription*) -

    権限付与を含むロールの説明です。

    - `get_role_name()` (*&str*) -

        ロールの名前です。

    - `get_description()` (*&str*) -

        ロールの説明です。

    - `get_grant_items()` (*&[GrantItem]*) -

        ロールに付与された権限です。

        - `get_object_type()` (*&str*) -

            権限の適用対象となるオブジェクトの種類です。

        - `get_object_name()` (*&str*) -

            権限の適用対象となるオブジェクトの名前です。

        - `get_database_name()` (*&str*) -

            権限付与のデータベーススコープです。

        - `get_role_name()` (*&str*) -

            権限付与の対象となるロールです。

        - `get_privilege()` (*&str*) -

            付与された権限です。

        - `get_grantor_name()` (*&str*) -

            権限を付与したユーザーです。

</NextChannel>

<NextChannel action="include">

- `description()` (*&RoleDescription*)

    権限付与を含むロールの説明です。

    - `get_role_name()` (*&str*)

        ロールの名前です。

    - `get_description()` (*&str*)

        ロールの説明です。

    - `get_grant_items()` (*&[GrantItem]*)

        ロールに付与された権限です。

        - `get_object_type()` (*&str*)

            権限の適用対象となるオブジェクトの種類です。

        - `get_object_name()` (*&str*)

            権限の適用対象となるオブジェクトの名前です。

        - `get_database_name()` (*&str*)

            権限付与のデータベーススコープです。

        - `get_role_name()` (*&str*)

            権限付与の対象となるロールです。

        - `get_privilege()` (*&str*)

            付与された権限です。

        - `get_grantor_name()` (*&str*)

            権限を付与したユーザーです。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeRoleRequest::builder()
    .role_name("analyst")
    .build()?;
let resp = client.describe_role(request).await?;
for grant in resp.description().get_grant_items() {
    println!("grant: {} on {}", grant.get_privilege(), grant.get_object_name());
}
```
