---
title: "CohereEmbeddingFunction | Python"
slug: /python/python/CohereEmbeddingFunction-CohereEmbeddingFunction
sidebar_label: "CohereEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"CohereEmbeddingFunction は、Cohere 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: JzDLdkv3QoCY8OxKpBjc5zsmnId
sidebar_position: 1
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - CohereEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CohereEmbeddingFunction

CohereEmbeddingFunction は、Cohere 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.CohereEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに CohereEmbeddingFunction を構築します。

```python
CohereEmbeddingFunction(
    model_name: str = "embed-english-light-v3.0",
    api_key: Optional[str] = None,
    input_type: str = "search_document",
    embedding_types: Optional[List[str]] = None,
    truncate: Optional[str] = None,
    **kwargs
)
```

**パラメーター：**

- **model_name** （*string*）

    エンコードに使用する Cohere 埋め込みモデルの名前です。利用可能な Cohere 埋め込みモデル名（例：`embed-english-v3.0`、`embed-multilingual-v3.0` など）を指定できます。このパラメーターを指定しない場合は、`embed-english-light-v3.0` が使用されます。利用可能なモデルの一覧については、[Embed](https://docs.cohere.com/docs/models#embed) を参照してください。

- **api_key** （*string*）

    Cohere API にアクセスするための API キーです。

- **input_type** （*string*）

    モデルに渡される入力のタイプです。埋め込みモデル v3 以降では必須です。

    - `"search_document"`: 検索ユースケース向けにベクトルデータベースに保存される埋め込みに使用します。

    - `"search_query"`: 関連するドキュメントを見つけるためにベクトル DB に対して実行する検索クエリを埋め込む場合に使用します。

    - `"classification"`: テキスト分類器に渡す埋め込みに使用します。

    - `"clustering"`: クラスタリングアルゴリズムで処理する埋め込みに使用します。

- **embedding_types** （*List[str]*）

    取得する埋め込みのタイプです。必須ではなく、デフォルトは None です。この場合、Embed Floats レスポンスタイプが返されます。現在、このパラメーターには 1 つの値のみ指定できます。指定可能な値は次の通りです。

    - `"float"`: デフォルトの float 埋め込みを取得する場合に使用します。すべてのモデルで有効です。

    - `"binary"`: 符号付きバイナリ埋め込みを取得する場合に使用します。v3 モデルでのみ有効です。

    - `"ubinary"`: 符号なしバイナリ埋め込みを取得する場合に使用します。v3 モデルでのみ有効です。

- **truncate** （*string*）

    API が最大トークン長を超える入力を処理する方法を指定するため、`NONE`|`START`|`END` のいずれかを指定します。

    `START` を渡すと、入力の先頭が破棄されます。`END` を渡すと、入力の末尾が破棄されます。どちらの場合も、残りの入力がモデルの最大入力トークン長と完全に一致するまで、入力が破棄されます。

    `NONE` を選択した場合、入力が最大入力トークン長を超えるとエラーが返されます。

    デフォルト：`None`。この場合、API は独自のデフォルト動作を適用します。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[Embed](https://docs.cohere.com/reference/embed) を参照してください。

## 例\{#example}

```python
from pymilvus.model.dense import CohereEmbeddingFunction

cohere_ef = CohereEmbeddingFunction(
    model_name="embed-english-light-v3.0",
    api_key="YOUR_COHERE_API_KEY",
    input_type="search_document",
    embedding_types=["float"]
)
```
