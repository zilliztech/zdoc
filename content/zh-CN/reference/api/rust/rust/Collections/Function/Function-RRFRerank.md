---
title: "RRFRerank | Rust"
slug: /rust/rust/Function-RRFRerank
sidebar_label: "RRFRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 hybrid_search 使用、用于合并多个子搜索结果的倒数排名融合（RRF）重排配置。它会解引用为 Function，因此所有 `Function` 成员均可使用。 | Rust"
type: origin
token: shared-Function-RRFRerank
displayed_sidebar: rustSidebar

---

# RRFRerank

由 [hybrid_search](./Vector-hybrid_search) 使用、用于合并多个子搜索结果的倒数排名融合（RRF）重排配置。它会解引用为 [Function](./Function-Function)，因此所有 `Function` 成员均可使用。

```rust
pub struct RRFRerank
```

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用 SDK 默认值初始化的值（即 `k = 60` 的 RRF 重排器）。
- `k(value)` - 设置 `k` 参数并返回更新后的值。
- `function(value)` / `set_function(value)` / `get_function()` - 设置或返回底层函数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用 SDK 默认值初始化的值（即 `k = 60` 的 RRF 重排器）。

- `k(value)`

    设置 `k` 参数并返回更新后的值。

- `function(value)` / `set_function(value)` / `get_function()`

    设置或返回底层函数。

</NextChannel>

## 示例\{#example}

```rust
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .build()?,
    ])
    .rerank(RRFRerank::new().k(60))
    .limit(5)
    .build()?;
client.hybrid_search(request).await?;
```
