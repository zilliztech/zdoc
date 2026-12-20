---
title: "to_dict() | Python"
slug: /python/python/Function-to_dict
sidebar_label: "to_dict()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、`Function` オブジェクトの辞書表現を返します。 | Python"
type: docx
token: HacudytI2olONTxEtofcuXLin1f
sidebar_position: 4
keywords: 
  - 字句検索
  - 最近傍探索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - to_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# to_dict()

この操作は、`Function` オブジェクトの辞書表現を返します。

## リクエスト構文\{#request-syntax}

```python
to_dict()
```

**パラメーター：**

なし

**戻り値の型：**

*dict*

**戻り値：**

`Function` オブジェクトの辞書表現です。

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import Function, FunctionType

bm25_function = Function(
    name="bm25_fn",
    input_field_names=["document_content"],
    output_field_names="sparse_vector",
    function_type=FunctionType.BM25,
)

bm25_func_dict = bm25_function.to_dict()

print(bm25_func_dict)
```
