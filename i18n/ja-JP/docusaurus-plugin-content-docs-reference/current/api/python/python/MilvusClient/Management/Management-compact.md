---
title: "compact() | Python"
slug: /python/python/Management-compact
sidebar_label: "compact()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、コレクション内の小さなセグメントをマージしてストレージレイアウトとクエリ効率を改善する Compaction ジョブを開始します。 | Python"
type: docx
token: CQawdFCJcodv5lx91kBck7rLnwh
sidebar_position: 2
keywords: 
  - ハイブリッド検索
  - レキシカル検索
  - 最近傍探索
  - エージェント型 RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - compact()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# compact()

この操作は、コレクション内の小さなセグメントをマージしてストレージレイアウトとクエリ効率を改善する Compaction ジョブを開始します。

## リクエスト構文\{#request-syntax}

```python
compact(
    collection_name: str,
    is_clustering: Optional[bool] = False,
    is_l0: Optional[bool] = False,
    target_size: Optional[int] = None,
    target_size_unit: str = "mb",
    timeout: Optional[float] = None,
    **kwargs,
) -> int
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    対象コレクションの名前です。

- **is_clustering** (*bool*)

    クラスタリング Compaction を実行するかどうかです。デフォルトは **False** です。

- **is_l0** (*bool*)

    L0 Compaction を実行するかどうかです。L0 Compaction は、具体的には、削除操作を既存のデータセグメントにマージして L0 セグメントを処理します。デフォルトは **False** です。

- **target_size** (*int*)

    Compaction 後のターゲットセグメントサイズです。正の整数である必要があります。単位は **target_size_unit** で指定します（デフォルトは MB）。指定しない場合、サーバーはデフォルトのターゲットサイズを使用します。

- **target_size_unit** (*str*)

target_size の単位です。サポートされる値は "b"、"kb"、"mb"（デフォルト）、"gb"、"tb"、"pb" です。この値は、サーバーに送信される前に MB に変換されます。

- **timeout** (*float*)

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

- **kwargs** (*dict*)

    リクエストコンテキストの省略可能なパラメーターです。

**戻り値の型：**

*int*

**戻り値：**

後続のステータスクエリに使用する Compaction ジョブ ID です。

Compaction の状態を取得するために使用できる Compaction ジョブ ID です。

**例外：**

- **ParamError**

    `target_size` が整数でない場合、または `target_size_unit` が無効な場合にスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection and insert some data
client.create_collection(collection_name="book_catalog", dimension=4)
client.insert(collection_name="book_catalog", data=[{"id": i, "vector": [0.1] * 4} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="book_catalog")

job_id = client.compact(
    collection_name="book_catalog",
    target_size=1024,
    target_size_unit="mb",
)

print(job_id)
```
