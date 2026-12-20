---
title: "encode_queries() | Python"
slug: /python/python/MGTEEmbeddingFunction-encode_queries
sidebar_label: "encode_queries()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、クエリ文字列のリストを受け取り、各クエリをベクトル埋め込みにエンコードします。 | Python\" | Python"
type: docx
token: HEWIdid9BoFMyNxN8Bbc0P3nn6g
sidebar_position: 2
keywords: 
  - ANNS
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - encode_queries()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# encode_queries()

この操作は、クエリ文字列のリストを受け取り、各クエリをベクトル埋め込みにエンコードします。

## リクエスト構文\{#request-syntax}

```python
encode_queries(
    queries: List[str], 
) -> Dict
```

**パラメーター：**

- **queries** (*List[str]*)

    文字列値のリストです。各文字列は、エンコード用に埋め込みモデルへ渡されるクエリを表します。モデルは、リスト内の各文字列の埋め込みベクトルを生成します。

**戻り値の型：**

*Dict*

**戻り値：**

エンコードされた埋め込み（dense と sparse の両方）を含む辞書です。

**例外：**

*なし*

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を実行しようとすると、この例外が発生します。

## 例\{#example}

```python
from pymilvus.model.hybrid import MGTEEmbeddingFunction

ef = MGTEEmbeddingFunction()

queries = ["When was artificial intelligence founded", 
           "Where was Alan Turing born?"]

query_embeddings = ef.encode_queries(queries)

print("Embeddings:", query_embeddings)
print(ef.dim)

# Embeddings: {'dense': [tensor([ 6.5883e-03, -7.9415e-03, -3.3669e-02, -2.6450e-02,  1.4345e-02,
#          1.9612e-02, -8.1679e-02,  5.6361e-02,  6.9020e-02,  1.9827e-02,
#         -9.2933e-03, -1.9995e-02, -1.0055e-01, -5.4053e-02, -8.5991e-02,
#          8.3004e-02,  1.0870e-01,  1.1565e-01,  2.1268e-02, -1.3782e-02,
#         ...
#          3.2847e-02, -2.3751e-02,  3.4475e-02,  5.3623e-02, -3.3894e-02,
#          7.9408e-02,  8.2720e-03, -2.3459e-02], device='mps:0')], 'sparse': <Compressed Sparse Row sparse array of dtype 'float64'
#         with 13 stored elements and shape (2, 250002)>}

# {'dense': 768, 'sparse': 250002}
```
