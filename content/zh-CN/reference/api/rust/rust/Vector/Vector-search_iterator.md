---
title: "search_iterator() | Rust"
slug: /rust/rust/Vector-search_iterator
sidebar_label: "search_iterator()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个迭代器，以分批方式检索搜索结果，同时在各个页面之间保留服务器搜索 token 和一个 MVCC 会话时间戳。 | Rust"
type: origin
token: shared-Vector-search_iterator
displayed_sidebar: rustSidebar

---

# search_iterator()

创建一个迭代器，以分批方式检索搜索结果，同时在各个页面之间保留服务器搜索 token 和一个 MVCC 会话时间戳。

```rust
pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>
```

## 请求语法\{#request-syntax}

```rust
let request = SearchIteratorRequest::builder()
    .search(
        SearchRequest::builder()
            .collection_name("books")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .limit(1000)
            .build()?,
    )
    .batch_size(100)
    .build()?;
let mut iterator = client.search_iterator(request).await?;
```

**请求字段：**

- `search: SearchRequest`

    定义 Collection、向量字段和查询向量的 `SearchRequest`。搜索迭代器不支持主键 ID 或 `order_by_fields`。必需。

- `batch_size: usize`

    每次调用 `next()` 返回的命中数。该值默认为 `1000`。

- `limit: Option<usize>`

    停止前要迭代的命中总数（可选）。

- `external_filter_func: Option<SearchIteratorFilter>`

    每页搜索结果都会调用一次的客户端回调。该回调可使用 `SingleResult::filter_rows()` 就地裁剪行；返回 `Ok(())` 会继续迭代，而返回 `Err` 会中止迭代。过滤后为空的页面会被跳过。

包装后的 `SearchRequest` 会携带迭代器所使用的行级安全设置 `rls_principal` 和 `skip_rls`。

**返回类型：**

*Result\<SearchIterator\>*

**返回：**

用于分批分页浏览搜索结果的 **SearchIterator**。如果操作失败，则返回 `Error`。

```rust
SearchIterator
    next() // -> Result<Option<response::dql::SearchResponse>>
    close() // -> Result<()>
```

**方法：**

<NextChannel action="exclude">

- `next()` (*Result&lt;Option&lt;response::dql::SearchResponse&gt;&gt;*) -

    获取下一批搜索结果；如果已耗尽，则返回 `None`。

- `close()` (*Result&lt;()&gt;*) -

    关闭迭代器并释放服务器资源。

</NextChannel>

<NextChannel action="include">

- `next()` (*Result&lt;Option&lt;response::dql::SearchResponse&gt;&gt;*)

    获取下一批搜索结果；如果已耗尽，则返回 `None`。

- `close()` (*Result&lt;()&gt;*)

    关闭迭代器并释放服务器资源。

</NextChannel>

## 示例\{#example}

```rust
let request = SearchIteratorRequest::builder()
    .search(
        SearchRequest::builder()
            .collection_name("books")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .limit(1000)
            .build()?,
    )
    .batch_size(100)
    .build()?;
let mut iterator = client.search_iterator(request).await?;
while let Some(batch) = iterator.next().await? {
    println!("got {} hits", batch.results().len());
}
```
