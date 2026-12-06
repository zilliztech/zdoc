---
title: "DecayRerank | Rust"
slug: /rust/rust/Function-DecayRerank
sidebar_label: "DecayRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一种应用基于距离的分数衰减的重排器。使用 `DecayRerank::new()` 构建它，并将其添加到传给 search 的 `rerank(...)` 的 FunctionScore 中。它会解引用为 Function，因此所有 `Function` 成员均可使用。 | Rust"
type: origin
token: shared-Function-DecayRerank
displayed_sidebar: rustSidebar

---

# DecayRerank

一种应用基于距离的分数衰减的重排器。使用 `DecayRerank::new()` 构建它，并将其添加到传给 [search](./Vector-search) 的 `rerank(...)` 的 [FunctionScore](./Vector-FunctionScore) 中。它会解引用为 [Function](./Function-Function)，因此所有 `Function` 成员均可使用。

```rust
pub struct DecayRerank
```

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` - 设置名称并返回更新后的值。
- `decay_function(value)` - 设置衰减函数并返回更新后的值。
- `origin(value)` - 设置起点并返回更新后的值。
- `offset(value)` - 设置偏移量并返回更新后的值。
- `scale(value)` - 设置比例并返回更新后的值。
- `decay(value)` - 设置衰减因子并返回更新后的值。
- `function(value)` / `set_function(value)` / `get_function()` - 设置或返回底层函数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `name(value)`

    设置名称并返回更新后的值。

- `decay_function(value)`

    设置衰减函数并返回更新后的值。

- `origin(value)`

    设置起点并返回更新后的值。

- `offset(value)`

    设置偏移量并返回更新后的值。

- `scale(value)`

    设置比例并返回更新后的值。

- `decay(value)`

    设置衰减因子并返回更新后的值。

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
            DecayRerank::new()
                .decay_function("gauss")
                .origin(1900)
                .offset(50)
                .scale(10)
                .decay(0.1),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
