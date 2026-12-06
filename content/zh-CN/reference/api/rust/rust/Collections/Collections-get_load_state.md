---
title: "get_load_state() | Rust"
slug: /rust/rust/Collections-get_load_state
sidebar_label: "get_load_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回 Collection 或 Partition 的加载状态和加载进度。 | Rust"
type: origin
token: shared-Collections-get_load_state
displayed_sidebar: rustSidebar

---

# get_load_state()

返回 Collection 或 Partition 的加载状态和加载进度。

```rust
pub async fn get_load_state(&self, request: GetLoadStateRequest) -> Result<GetLoadStateResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetLoadStateRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要检查的 Collection 名称。必填。

- `partition_names: Vec<String>`

    要检查加载状态的 Partition 名称。使用 `partition_name()` 添加一个。

**返回类型：**

*Result\<GetLoadStateResponse\>*

**返回：**

一个 **GetLoadStateResponse**，其中包含目标的加载状态和进度。如果操作失败，则返回 `Error`。

```rust
GetLoadStateResponse
    state() // -> LoadState
    progress() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `state()` (*LoadState*) -

    Collection 或 Partition 的加载状态。

    此枚举表示 Collection 或 Partition 的加载状态，由 `GetLoadState()` 返回。

    ```rust
    pub enum LoadState {
        NotExist,
        NotLoad,
        Loading,
        Loaded,
        Unknown,
    }
    ```

    **常量：**

    - **NotExist**

        Collection 在服务器上不存在。这是默认值。

    - **NotLoad**

        Collection 存在，但其数据尚未加载。

    - **Loading**

        Collection 当前正在加载。

    - **Loaded**

        Collection 已完全加载，可用于查询。

    - **Unknown**

        无法确定加载状态。

- `progress()` (*i64*) -

    加载进度，以百分比表示。

</NextChannel>

<NextChannel action="include">

- `state()` (*LoadState*)

    Collection 或 Partition 的加载状态。

    此枚举表示 Collection 或 Partition 的加载状态，由 `GetLoadState()` 返回。

    ```rust
    pub enum LoadState {
        NotExist,
        NotLoad,
        Loading,
        Loaded,
        Unknown,
    }
    ```

    **常量：**

    - **NotExist**

        Collection 在服务器上不存在。这是默认值。

    - **NotLoad**

        Collection 存在，但其数据尚未加载。

    - **Loading**

        Collection 当前正在加载。

    - **Loaded**

        Collection 已完全加载，可用于查询。

    - **Unknown**

        无法确定加载状态。

- `progress()` (*i64*)

    加载进度，以百分比表示。

</NextChannel>

## 示例\{#example}

```rust
let request = GetLoadStateRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.get_load_state(request).await?;
println!("state: {:?}, progress: {}", resp.state(), resp.progress());
```
