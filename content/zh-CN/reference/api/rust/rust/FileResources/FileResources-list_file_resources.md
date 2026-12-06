---
title: "list_file_resources() | Rust"
slug: /rust/rust/FileResources-list_file_resources
sidebar_label: "list_file_resources()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出所有已注册的文件资源。 | Rust"
type: origin
token: shared-FileResources-list_file_resources
displayed_sidebar: rustSidebar

---

# list_file_resources()

列出所有已注册的文件资源。

```rust
pub async fn list_file_resources(
    &self,
    request: ListFileResourcesRequest,
) -> Result<ListFileResourcesResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListFileResourcesRequest::builder().build()?;
```

**返回类型：**

*Result\<ListFileResourcesResponse\>*

**返回：**

一个包含已注册文件资源的 **ListFileResourcesResponse**。如果操作失败，则返回 `Error`。

```rust
ListFileResourcesResponse
    resources() // -> &[FileResourceInfo]
```

**方法：**

<NextChannel action="exclude">

- `resources()`（*&[FileResourceInfo]*）-

    已注册的文件资源。

    - `get_name()`（*&str*）-

        文件资源的名称。

    - `get_path()`（*&str*）-

        文件资源的存储路径。

</NextChannel>

<NextChannel action="include">

- `resources()` (*&[FileResourceInfo]*)

    已注册的文件资源。

    - `get_name()` (*&str*)

        文件资源的名称。

    - `get_path()` (*&str*)

        文件资源的存储路径。

</NextChannel>

## 示例\{#example}

```rust
let request = ListFileResourcesRequest::builder().build()?;
let resp = client.list_file_resources(request).await?;
for resource in resp.resources() {
    println!("name={}, path={}", resource.get_name(), resource.get_path());
}
```
