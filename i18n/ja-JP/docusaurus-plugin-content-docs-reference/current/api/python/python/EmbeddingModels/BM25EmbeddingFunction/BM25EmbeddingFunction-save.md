---
title: "save() | Python"
slug: /python/python/BM25EmbeddingFunction-save
sidebar_label: "save()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、BM25 モデルのパラメーターを指定されたパスの JSON ファイルに保存します。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-save
displayed_sidebar: pythonSidebar

---

# save()

この操作は、BM25 モデルのパラメーターを指定されたパスの JSON ファイルに保存します。

## リクエスト構文\{#request-syntax}

```python
save(path: str)
```

**パラメーター：**

- path (*string*)

    BM25 モデルのパラメーターを格納する JSON ファイルのパスです。設定可能なパラメーターには、以下が含まれます。

    - **k1** (*float*)

        BM25 の k1 パラメーターです。浮動小数点値で、デフォルト値は **1.5** です。これはドキュメントの用語正規化を制御します。

    - **b** (*float*)

        BM25 の b パラメーターです。浮動小数点値で、デフォルト値は **0.75** です。これはフィールド長の正規化を制御します。

    - **epsilon** (*float*)

        デフォルト値が **0.25** の浮動小数点値です。idf 値を平滑化するために使用されます。

    これらのパラメーターは、BM25EmbeddingFunction クラスの初期化時に指定できます。詳細については、[BM25EmbeddingFunction](./BM25EmbeddingFunction-BM25EmbeddingFunction) を参照してください。

**戻り値の型：**

*NoneType*

**戻り値：**

None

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
```

