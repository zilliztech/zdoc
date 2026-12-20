---
title: "construct_from_dict() | Python"
slug: /python/python/Function-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、辞書表現から `Function` オブジェクトを構築します。 | Python"
type: docx
token: I0EbdzommoeSo7xQSeXcRXeanfg
sidebar_position: 2
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# construct_from_dict()

この操作では、辞書表現から `Function` オブジェクトを構築します。

## リクエスト構文\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

**パラメーター：**

- `raw` (*dict*)

    コレクションスキーマを構築するための生データを含む辞書です。

**戻り値の型：**

*[Function](./Function-Function)*

**戻り値：**

`Function` オブジェクトです。

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import Function, FunctionType

function_dict = {  
    "name": "bm25",  
    "type": FunctionType.BM25,  
    "input_field_names": ["text"],  
    "output_field_names": ["score"],  
    "description": "BM25 text search function",  
    "params": {},  
}  

function = Function.construct_from_dict(function_dict)  

print(function)
```

