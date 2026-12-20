---
title: "load() | Python"
slug: /python/python/BM25EmbeddingFunction-load
sidebar_label: "load()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、JSON ファイルから BM25 モデルのパラメーターを読み込みます。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-load
displayed_sidebar: pythonSidebar

---

# load()

この操作は、JSON ファイルから BM25 モデルのパラメーターを読み込みます。

## リクエスト構文\{#request-syntax}

```python
load(
    path: Optional[str] = None
)
```

**パラメーター：**

- **path** (*string*)

    BM25 モデルのパラメーターを読み込むファイルのパスです。デフォルト値は **None** で、この場合、コードはデフォルトのメタデータファイル名と URL を使用してデフォルトのパラメーターを読み込みます。デフォルトのパラメーターは、[MS MARCO](https://microsoft.github.io/msmarco/) ランキングデータセットでフィッティングされています。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **OSError**

    この例外は、パスが無効な場合や、権限のためファイルを開けない場合など、ファイルを開けないときにスローされます。

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を実行しようとした場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

bm25_ef = BM25EmbeddingFunction(analyzer)

# Save BM25 parameters to a file
bm25_ef.save("example.json")

# Build a new BM25EmbeddingFunction
new_bm25_ef = BM25EmbeddingFunction(analyzer)

# Load the saved parameters from the file
new_bm25_ef.load("example.json")
```
