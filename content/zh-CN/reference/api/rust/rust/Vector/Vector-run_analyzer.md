---
title: "run_analyzer() | Rust"
slug: /rust/rust/Vector-run_analyzer
sidebar_label: "run_analyzer()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "对提供的文本运行 Analyzer，并返回生成的 token。 | Rust"
type: origin
token: shared-Vector-run_analyzer
displayed_sidebar: rustSidebar

---

# run_analyzer()

对提供的文本运行 Analyzer，并返回生成的 token。

```rust
pub async fn run_analyzer(&self, request: RunAnalyzerRequest) -> Result<RunAnalyzerResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = RunAnalyzerRequest::builder()
    .collection_name("books")
    .field_name("title")
    .texts(["The quick brown fox"])
    .with_detail(true)
    .build()?;
```

**参数：**

- `analyzer_params: Option<serde_json::Value>`

    以内联方式提供的 Analyzer 配置，采用 JSON 对象形式。如果提供此参数，则不需要 `collection_name` 和 `field_name`；否则将使用 Collection 的字段 Analyzer。

- `texts: Vec<String>`

    要分析的文本。至少需要一个文本。

- `with_detail: bool`

    是否在响应中包含 token 的详细信息，例如偏移量和位置。

- `with_hash: bool`

    是否在响应中包含 token 哈希。

- `database_name: Option<String>`

    目标 Database 的名称；该值为空时，使用默认 Database。

- `collection_name: String`

    拥有字段 Analyzer 的 Collection 名称。未提供 `analyzer_params` 时，此参数为必需。

- `field_name: String`

    要使用其 Analyzer 的字段的名称。未提供 `analyzer_params` 时，此参数为必需。

- `analyzer_names: Vec<String>`

    要运行的 Analyzer 名称。

**返回类型：**

*Result\<RunAnalyzerResponse\>*

**返回：**

一个 **RunAnalyzerResponse**，包含为每个已分析文本生成的 token。如果操作失败，则返回 `Error`。

```rust
RunAnalyzerResponse
    results() // -> &[AnalyzerResult]
```

**方法：**

<NextChannel action="exclude">

- `results()` (*&[AnalyzerResult]*) -

    Analyzer 结果，每个输入文本对应一个结果。

    - `get_tokens()` (*&[AnalyzerToken]*) -

        Analyzer 生成的 token。

        - `get_text()` (*&str*) -

            token 文本。

        - `get_start_offset()` (*i64*) -

            token 在输入文本中的起始偏移量。

        - `get_end_offset()` (*i64*) -

            token 在输入文本中的结束偏移量。

        - `get_position()` (*i64*) -

            token 的位置。

        - `get_position_length()` (*i64*) -

            token 跨越的位置数。

        - `get_hash()` (*u32*) -

            token 的哈希。

</NextChannel>

<NextChannel action="include">

- `results()` (*&[AnalyzerResult]*)

    Analyzer 结果，每个输入文本对应一个结果。

    - `get_tokens()` (*&[AnalyzerToken]*)

        Analyzer 生成的 token。

        - `get_text()` (*&str*)

            token 文本。

        - `get_start_offset()` (*i64*)

            token 在输入文本中的起始偏移量。

        - `get_end_offset()` (*i64*)

            token 在输入文本中的结束偏移量。

        - `get_position()` (*i64*)

            token 的位置。

        - `get_position_length()` (*i64*)

            token 跨越的位置数。

        - `get_hash()` (*u32*)

            token 的哈希。

</NextChannel>

## 示例\{#example}

```rust
let request = RunAnalyzerRequest::builder()
    .collection_name("books")
    .field_name("title")
    .texts(["The quick brown fox"])
    .with_detail(true)
    .build()?;
let resp = client.run_analyzer(request).await?;
```
