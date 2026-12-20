---
title: "GeminiEmbeddingFunction | Python"
slug: /python/python/GeminiEmbeddingFunction-GeminiEmbeddingFunction
sidebar_label: "GeminiEmbeddingFunction"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"Model2VecEmbeddingFunction は、GeminiEmbeddingFunction モジュールを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: DhZRdYbfMoYIBtxrudGcwWjrngd
sidebar_position: 3
keywords: 
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - zilliz
  - zilliz cloud
  - クラウド
  - GeminiEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# GeminiEmbeddingFunction

**GeminiEmbeddingFunction** は、GeminiEmbeddingFunction モジュールを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.GeminiEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに GeminiEmbeddingFunction を構築します。

```python
GeminiEmbeddingFunction(
    model_name: str = "gemini-embedding-exp-03-07",
    api_key: Optional[str] = None,
    config: Optional['types.EmbedContentConfig']=None,
    **kwargs,
)
```

**パラメーター：**

- **model_name (string) -**

    エンコードに使用する Gemini モデルの名前です。有効なオプションは次の通りです：**gemini-embedding-exp-03-07**（デフォルト）, **models/embedding-001**, **models/text-embedding-004**.

- **api_key (*string*)-**

Gemini API にアクセスするための API キーです。

- **config** **(*types.EmbedContentConfig*) -**

    埋め込みモデルの任意の設定です。

    - **output_dimensionality** には、生成される出力埋め込みの数を指定できます。

        <table>
           <tr>
             <th><p><strong>モデル名</strong></p></th>
             <th><p><strong>次元数</strong></p></th>
           </tr>
           <tr>
             <td><p>gemini-embedding-exp-03-07</p></td>
             <td><p>3072（<em>デフォルト</em>）、1536、768</p></td>
           </tr>
           <tr>
             <td><p>models/embedding-001</p></td>
             <td><p>768</p></td>
           </tr>
           <tr>
             <td><p>models/text-embedding-004</p></td>
             <td><p>768</p></td>
           </tr>
        </table>

    - **task_type** を指定すると、特定のタスク向けに最適化された埋め込みを生成でき、時間とコストを節約してパフォーマンスを向上できます。**task_type** は、**gemini-embedding-exp-03-07** モデルでのみサポートされています。

        <table>
           <tr>
             <th><p>タスクタイプ</p></th>
             <th><p>説明</p></th>
           </tr>
           <tr>
             <td><p>SEMANTIC_SIMILARITY</p></td>
             <td><p>テキストの類似性を評価するために最適化された埋め込みを生成する場合に使用します。</p></td>
           </tr>
           <tr>
             <td><p>CLASSIFICATION</p></td>
             <td><p>事前設定されたラベルに従ってテキストを分類するために最適化された埋め込みを生成する場合に使用します。</p></td>
           </tr>
           <tr>
             <td><p>CLUSTERING</p></td>
             <td><p>類似性に基づいてテキストをクラスター化するために最適化された埋め込みを生成する場合に使用します。</p></td>
           </tr>
           <tr>
             <td><p>RETRIEVAL_DOCUMENT, RETRIEVAL_QUERY, QUESTION_ANSWERING, and FACT_VERIFICATION</p></td>
             <td><p>ドキュメント検索または情報検索向けに最適化された埋め込みを生成する場合に使用します。</p></td>
           </tr>
           <tr>
             <td><p>CODE_RETRIEVAL_QUERY</p></td>
             <td><p>自然言語クエリに基づいてコードブロックを取得する場合に使用します。たとえば、配列をソートするクエリや、連結リストを逆順にするクエリです。コードブロックの埋め込みは、RETRIEVAL_DOCUMENT を使用して計算されます。</p></td>
           </tr>
        </table>

## 例\{#example}

```python
from pymilvus import model

gemini_ef = model.dense.GeminiEmbeddingFunction(
    model_name="gemini-embedding-exp-03-07",
    api_key="YOUR_API_KEY",
)
```

