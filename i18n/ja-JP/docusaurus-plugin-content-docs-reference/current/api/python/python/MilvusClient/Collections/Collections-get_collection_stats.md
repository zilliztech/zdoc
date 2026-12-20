---
title: "get_collection_stats() | Python"
slug: /python/python/Collections-get_collection_stats
sidebar_label: "get_collection_stats()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションで収集された統計情報を一覧表示します。 | Python"
type: docx
token: VfaldXzLUocBrJxffw6cJHPinlh
sidebar_position: 13
keywords: 
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - get_collection_stats()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# get_collection_stats()

この操作は、特定のコレクションで収集された統計情報を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
get_collection_stats(
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。これを **None** に設定すると、応答が返るかエラーが発生したときに、この操作がタイムアウトすることを示します。

- **\&ast;\&ast;kwargs**

    将来の拡張性のための追加のキーワード引数です。

**戻り値の型：**

*dict*

**戻り値：**

指定されたコレクションで収集された統計情報を含む辞書です。

```python
{
    'row_count': 0
}
```

<Admonition type="info" icon="📘" title="Notes">

挿入したデータは、最終的に保存される前に処理が行われます。最初はデータストリームとして到着します。その後、エンティティとしてセグメントに保存されます。Milvus は、データをストリームとして保存するための適切な成長中のセグメントを選択し、そのセグメントが上限に達してシールされるまでデータを保存します。

ただし、ストリームデータが含まれないため、表示される行数が挿入されたレコード数と一致しない場合があることに注意してください。

</Admonition>

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5,
)

stats = client.get_collection_stats(
    collection_name="my_collection"
)

print(stats)
# Output: {'row_count': 0}
```
