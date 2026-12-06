---
title: "query_iterator() | Rust"
slug: /rust/rust/Vector-query_iterator
sidebar_label: "query_iterator()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个迭代器，以有限大小的批次检索查询结果。 | Rust"
type: origin
token: shared-Vector-query_iterator
displayed_sidebar: rustSidebar

---

# query_iterator()

创建一个迭代器，以有限大小的批次检索查询结果。

```rust
pub async fn query_iterator(&self, request: QueryIteratorRequest) -> Result<QueryIterator>
```

## 请求语法\{#request-syntax}

```rust
let request = QueryIteratorRequest::builder()
    .query(
        QueryRequest::builder()
            .collection_name("books")
            .filter("id > 0")
            .output_fields(["id", "title"])
            .build()?,
    )
    .batch_size(100)
    .limit(10)
    .build()?;
let mut iterator = client.query_iterator(request).await?;
```

**请求字段：**

- `query: QueryRequest`

    定义 Collection、过滤器、输出字段和行级安全设置的 `QueryRequest`。查询迭代器不接受主键 ID、`order_by_fields` 或 `group_by_fields`。**[必需]**。

- `batch_size: usize`

    每次调用 `next()` 返回的行数。该值默认为 `1000`。对于 `element_filter` 迭代器，每页的行数受匹配元素数量限制。

- `reduce_stop_for_best: bool`

    一旦找到最佳结果，迭代器是否就停止获取某一页。该值默认为 `true`。

- `limit: Option<i64>`

    可选的最大迭代行数，达到该数量后停止。`None` 表示迭代所有匹配的行。对于 `element_filter` 迭代器，该限制统计的是匹配元素（与 pymilvus 一致）；否则统计的是结果行/entities.

- `cursor: Option<QueryCursor>`

    可恢复的主键游标，用于固定 MVCC 快照并从捕获的位置继续分页。只能使用从 `QueryIterator::cursor` 获取的游标恢复。

**返回类型：**

*Result\<QueryIterator\>*

**返回：**

返回用于分批遍历查询结果的 **QueryIterator**。如果操作失败，则返回 `Error`。

```rust
QueryIterator
    next() // -> Result<Option<response::dql::QueryResponse>>
    close() // -> Result<()>
    cursor() // -> Option<QueryCursor>
```

**方法：**

<NextChannel action="exclude">

- `next()` (*Result&lt;Option&lt;response::dql::QueryResponse&gt;&gt;*) -

    获取下一批查询结果；当结果耗尽时返回 `None`。

- `close()` (*Result&lt;()&gt;*) -

    关闭迭代器并释放服务器资源。

- `cursor()` (*Option&lt;QueryCursor&gt;*) -

    当前游标位置（如果存在）。

    - `get_session_ts()` (*u64*) -

        游标的会话时间戳。

    - `get_pk()` (*&QueryCursorPk*) -

        最后返回行的主键。可能的值包括：

        - **Int64(i64)** - 主键为 Int64 值。

        - **VarChar(String)** - 主键为 VarChar 字符串值。

    - `get_last_element_offset()` (*Option&lt;i64&gt;*) -

        最后返回元素的偏移量（如果存在）。

</NextChannel>

<NextChannel action="include">

- `next()` (*Result&lt;Option&lt;response::dql::QueryResponse&gt;&gt;*)

    获取下一批查询结果；当结果耗尽时返回 `None`。

- `close()` (*Result&lt;()&gt;*)

    关闭迭代器并释放服务器资源。

- `cursor()` (*Option&lt;QueryCursor&gt;*)

    当前游标位置（如果存在）。

    - `get_session_ts()` (*u64*)

        游标的会话时间戳。

    - `get_pk()` (*&QueryCursorPk*)

        最后返回行的主键。可能的值包括：

        - **Int64(i64)**

            主键为 Int64 值。

        - **VarChar(String)**

            主键为 VarChar 字符串值。

    - `get_last_element_offset()` (*Option&lt;i64&gt;*)

        最后返回元素的偏移量（如果存在）。

</NextChannel>

## 示例\{#example}

```rust
let request = QueryIteratorRequest::builder()
    .query(
        QueryRequest::builder()
            .collection_name("books")
            .filter("id > 0")
            .output_fields(["id", "title"])
            .build()?,
    )
    .batch_size(100)
    .limit(10)
    .build()?;
let mut iterator = client.query_iterator(request).await?;
while let Some(batch) = iterator.next().await? {
    println!("got {} rows", batch.results().get_row_count());
}
```
