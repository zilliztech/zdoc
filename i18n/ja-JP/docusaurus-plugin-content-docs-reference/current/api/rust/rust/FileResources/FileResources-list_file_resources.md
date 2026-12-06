---
title: "list_file_resources() | Rust"
slug: /rust/rust/FileResources-list_file_resources
sidebar_label: "list_file_resources()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "登録済みのすべてのファイルリソースを一覧表示します。 | Rust"
type: origin
token: shared-FileResources-list_file_resources
displayed_sidebar: rustSidebar

---

# list_file_resources()

登録済みのすべてのファイルリソースを一覧表示します。

```rust
pub async fn list_file_resources(
    &self,
    request: ListFileResourcesRequest,
) -> Result<ListFileResourcesResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListFileResourcesRequest::builder().build()?;
```

**戻り値の型：**

*Result\<ListFileResourcesResponse\>*

**戻り値：**

登録済みのファイルリソースを含む **ListFileResourcesResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListFileResourcesResponse
    resources() // -> &[FileResourceInfo]
```

**メソッド：**

<NextChannel action="exclude">

- `resources()` (*&[FileResourceInfo]*) -

    登録済みのファイルリソースです。

    - `get_name()` (*&str*) -

        ファイルリソースの名前です。

    - `get_path()` (*&str*) -

        ファイルリソースのストレージパスです。

</NextChannel>

<NextChannel action="include">

- `resources()` (*&[FileResourceInfo]*)

    登録済みのファイルリソースです。

    - `get_name()` (*&str*)

        ファイルリソースの名前です。

    - `get_path()` (*&str*)

        ファイルリソースのストレージパスです。

</NextChannel>

## 例\{#example}

```rust
let request = ListFileResourcesRequest::builder().build()?;
let resp = client.list_file_resources(request).await?;
for resource in resp.resources() {
    println!("name={}, path={}", resource.get_name(), resource.get_path());
}
```
