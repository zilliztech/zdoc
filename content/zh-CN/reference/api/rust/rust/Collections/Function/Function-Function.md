---
title: "Function | Rust"
slug: /rust/rust/Function-Function
sidebar_label: "Function"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Collection 函数的定义，例如将输入字段映射到输出字段的 BM25 或文本嵌入函数。 | Rust"
type: origin
token: shared-Function-Function
displayed_sidebar: rustSidebar

---

# Function

Collection 函数的定义，例如将输入字段映射到输出字段的 BM25 或文本嵌入函数。

```rust
pub struct Function
```

**参数：**

- `id: i64`

    由服务器分配的函数 ID。

- `name: String`

    函数的名称。

- `description: String`

    函数的说明。

- `function_type: FunctionType`

    函数的类型。请参见 [FunctionType](./Collections-FunctionType)。

    搜索和混合搜索重排序所用的基于函数的重排器会解引用为 `Function`（请参见[相关类型](#related-types)）。

- `input_fields: Vec<String>`

    函数使用的输入字段的名称。

- `output_fields: Vec<String>`

    函数生成的输出字段的名称。

- `input_field_ids: Vec<i64>`

    由服务器分配的输入字段 ID。

- `output_field_ids: Vec<i64>`

    由服务器分配的输出字段 ID。

- `params: HashMap<String, String>`

    函数参数，例如 BM25 的 `enable_analyzer`。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` / `get_name()` - 设置或返回函数名称。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回说明。
- `function_type(value)` / `set_function_type(value)` / `get_function_type()` - 设置或返回函数类型。
- `input_fields(values)` / `set_input_fields(values)` / `get_input_fields()` - 设置或返回输入字段。
- `output_fields(values)` / `set_output_fields(values)` / `get_output_fields()` - 设置或返回输出字段。
- `get_id()` - 返回函数 ID。
- `params(value)` / `set_params(value)` / `get_params()` - 设置或返回函数参数。
- `add_input_field(value)` - 添加一个输入字段。
- `add_output_field(value)` - 添加一个输出字段。
- `param(key, value)` - 设置一个函数参数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用 SDK 默认值初始化的值。

- `name(value)` / `set_name(value)` / `get_name()`

    设置或返回函数名称。

- `description(value)` / `set_description(value)` / `get_description()`

    设置或返回说明。

- `function_type(value)` / `set_function_type(value)` / `get_function_type()`

    设置或返回函数类型。

- `input_fields(values)` / `set_input_fields(values)` / `get_input_fields()`

    设置或返回输入字段。

- `output_fields(values)` / `set_output_fields(values)` / `get_output_fields()`

    设置或返回输出字段。

- `get_id()`

    返回函数 ID。

- `params(value)` / `set_params(value)` / `get_params()`

    设置或返回函数参数。

- `add_input_field(value)`

    添加一个输入字段。

- `add_output_field(value)`

    添加一个输出字段。

- `param(key, value)`

    设置一个函数参数。

</NextChannel>

## 相关类型\{#related-types}

- [RRFRerank](./Function-RRFRerank)

- [WeightedRerank](./Function-WeightedRerank)

- [BoostRerank](./Function-BoostRerank)

- [DecayRerank](./Function-DecayRerank)

- [ModelRerank](./Function-ModelRerank)

## 示例\{#example}

```rust
let function = Function::new()
    .name("bm25_title")
    .function_type(FunctionType::Bm25)
    .add_input_field("title")
    .add_output_field("title_vector")
    .param("enable_analyzer", "true");

let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(function)
    .build()?;
client.add_function_field(request).await?;
```
