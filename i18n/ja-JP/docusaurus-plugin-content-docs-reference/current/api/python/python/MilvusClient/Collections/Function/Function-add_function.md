---
title: "add_function() | Python"
slug: /python/python/Function-add_function
sidebar_label: "add_function()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、生データをベクトル表現に変換する関数を追加します。 | Python"
type: docx
token: Mzq0dJGdSo4PBBxO3QLcjtjPnxf
sidebar_position: 1
keywords: 
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - add_function()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_function()

この操作は、生データをベクトル表現に変換する関数を追加します。

## リクエスト構文\{#request-syntax}

```python
add_function(
   function: Function
)
```

**パラメーター：**

- `function` (*[Function](./Function-Function)*)

    **[必須]**

    データをベクトル埋め込みに変換する `Function` クラスのインスタンスです。この関数は、コレクションのスキーマに追加されます。

**戻り値の型：**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**戻り値：**

`CollectionSchema` オブジェクトです。

**例外：**

- `FunctionIncorrectType`

    この例外は、`function` パラメーターの型が正しくない場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

schema = MilvusClient.create_schema()

bm25_function = Function(
    name="bm25_fn",
    input_field_names=["document_content"],
    output_field_names="sparse_vector",
    function_type=FunctionType.BM25,
)

schema.add_function(bm25_function)
```

