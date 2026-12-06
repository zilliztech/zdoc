---
title: "ModelRerank | Rust"
slug: /rust/rust/Function-ModelRerank
sidebar_label: "ModelRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由已配置模型提供支持的 Reranker。使用 `ModelRerank::new()` 构建它，并将其添加到传给 search 的 `rerank(...)` 的 FunctionScore 中。它会解引用为 Function，因此所有 `Function` 成员均可用。 | Rust"
type: origin
token: shared-Function-ModelRerank
displayed_sidebar: rustSidebar

---

# ModelRerank

由已配置模型提供支持的 Reranker。使用 `ModelRerank::new()` 构建它，并将其添加到传给 [search](./Vector-search) 的 `rerank(...)` 的 [FunctionScore](./Vector-FunctionScore) 中。它会解引用为 [Function](./Function-Function)，因此所有 `Function` 成员均可使用。

```rust
pub struct ModelRerank
```

**METHODS：**

<NextChannel action="exclude">

- `new()` - 创建一个使用 SDK 默认值初始化的值。
- `name(value)` - 设置名称并返回更新后的值。
- `provider(value)` - 设置模型提供商并返回更新后的值。
- `queries(value)` - 设置查询并返回更新后的值。
- `endpoint(value)` - 设置模型 Endpoint 并返回更新后的值。
- `max_client_batch_size(value)` - 设置客户端最大批处理大小并返回更新后的值。
- `function(value)` / `set_function(value)` / `get_function()` - 设置或返回底层函数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用 SDK 默认值初始化的值。

- `name(value)`

    设置名称并返回更新后的值。

- `provider(value)`

    设置模型提供商并返回更新后的值。

- `queries(value)`

    设置查询并返回更新后的值。

- `endpoint(value)`

    设置模型 Endpoint 并返回更新后的值。

- `max_client_batch_size(value)`

    设置客户端最大批处理大小并返回更新后的值。

- `function(value)` / `set_function(value)` / `get_function()`

    设置或返回底层函数。

</NextChannel>

## 示例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .rerank(
        FunctionScore::new().add_function(
            ModelRerank::new()
                .provider("tei")
                .endpoint("http://localhost:8080")
                .max_client_batch_size(16),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
