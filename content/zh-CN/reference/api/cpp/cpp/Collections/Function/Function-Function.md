---
title: "Function | C++"
slug: /cpp/cpp/Function-Function
sidebar_label: "Function"
beta: false
added_since: v2.6.1
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此类是用于搜索重排和全文搜索的所有内置函数对象的基类。它也可用作 Schema 级函数（例如 BM25 分词器）的基类。将 `FunctionPtr`（`std:sharedptr`）传递给 `CollectionSchema::AddFunction()` 或 `FunctionScore::AddFunction()`。 | C++"
type: docx
token: MvE4d5F6vovZTUxxLtqcwedbndf
sidebar_position: 25
keywords: 
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - 向量 Database 示例
  - Zilliz
  - Zilliz Cloud
  - 云
  - Function
  - cppv30
displayed_sidebar: cppSidebar

---

# Function

此类是用于搜索重排和全文搜索的所有内置函数对象的基类。它也可用作 Schema 级函数（例如 BM25 分词器）的基类。将 `FunctionPtr`（`std::shared_ptr<Function>`）传递给 `CollectionSchema::AddFunction()` 或 [FunctionScore](./Vector-FunctionScore)`::AddFunction()`。

```cpp
Function();
Function(std::string name, FunctionType function_type, std::string description = "");

using FunctionPtr = std::shared_ptr<Function>;
```

**参数：**

- **name** (*std::string*)

    此函数实例的唯一名称。

- **function_type** (*FunctionType*)

    函数类型。可选值：`UNKNOWN=0`、`BM25=1`、`TEXTEMBEDDING=2`、`RERANK=3`、`MINHASH=4`、`MOLFINGERPRINT=5`。
    请参见 [FunctionType](./Collections-FunctionType)。

- **description** (*std::string*)

    可选说明。默认值：`""`。

**方法：**

- `const std::string& Name() const` / `Status SetName(std::string name)`

    获取或设置函数名称。

- `const std::string& Description() const` / `Status SetDescription(std::string description)`

    获取或设置可选的函数说明。

- `FunctionType GetFunctionType() const` / `virtual Status SetFunctionType(FunctionType ft)`

    获取或设置函数类型。请参见 [FunctionType](./Collections-FunctionType)。

- `const std::vector<std::string>& InputFieldNames() const` / `Status AddInputFieldName(std::string name)`

    获取或添加输入字段名称（此函数读取的字段）。

- `const std::vector<std::string>& OutputFieldNames() const` / `Status AddOutputFieldName(std::string name)`

    获取或添加输出字段名称（此函数写入的字段）。

- `virtual Status AddParam(const std::string& key, const std::string& value)`

    添加特定于函数类型的额外键值参数。

- `virtual const std::unordered_map<std::string, std::string>& Params() const`

    返回所有额外参数。

## 相关类型\{#related-types}

- [RRFRerank](./Function-RRFRerank)

- [WeightedRerank](./Function-WeightedRerank)

- [BoostRerank](./Function-BoostRerank)

- [DecayRerank](./Function-DecayRerank)

- [ModelRerank](./Function-ModelRerank)

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/types/Function.h>
using namespace milvus;

// Add a BM25 full-text-search function to the collection schema
Function bm25("text_bm25", FunctionType::BM25, "Full-text search over the title field");
bm25.AddInputFieldName("title");
bm25.AddOutputFieldName("title_bm25");

CollectionSchema schema("my_collection");
schema.AddFunction(std::make_shared<Function>(bm25));
```
