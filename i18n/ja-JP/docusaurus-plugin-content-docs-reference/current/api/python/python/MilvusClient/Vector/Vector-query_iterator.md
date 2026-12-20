---
title: "query_iterator() | Python"
slug: /python/python/Vector-query_iterator
sidebar_label: "query_iterator()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、指定したブール式を使用してスカラーフィルタリングを反復的に実行します。 | Python"
type: docx
token: L6i8dmvsBogcmIxtORsc1Mu0nhg
sidebar_position: 5
keywords: 
  - RAG
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - zilliz
  - zilliz cloud
  - クラウド
  - query_iterator()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# query_iterator()

この操作は、指定したブール式を使用してスカラーフィルタリングを反復的に実行します。

## リクエスト構文\{#request-syntax}

```python
query_iterator(
    collection_name: str,
    batch_size: Optional[int] = 1000,
    limit: Optional[int] = UNLIMITED,
    filter: str,
    output_fields: Optional[List[str]] = None,
    timeout: Optional[float] = None,
    partition_names: Optional[List[str]] = None,
    **kwargs,
) -> List[dict]
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    既存のコレクションの名前です。

- **batch_size**（*int*）

    各反復で返されるエンティティの数です。デフォルト値は 1000 です。

- **limit**（*int*）

    返されるエンティティの合計数です。パラメーター値は 16,384 以下である必要があります。

- **filter**（*str*）

    **[必須]**

    一致するエンティティをフィルタリングするためのスカラーフィルタリング条件です。

    このパラメーターを空の文字列に設定すると、スカラーフィルタリングをスキップできます。スカラーフィルタリング条件を作成するには、[Boolean Expression Rules](https://milvus.io/docs/boolean.md) を参照してください。

- **output_fields**（*list[str]* | *None*）

    返される各エンティティに含めるフィールド名のリストです。

    値のデフォルトは **None** です。

    <Admonition type="info" icon="📘" title="Notes">
    
    - これを `output_fields=["\*"]` に設定すると、すべてのフィールドが出力されます。
    
    - これを `output_fields=["count(\*)"]` に設定すると、**filter** 引数で指定した条件に一致するロード済みエンティティが出力されます。
    
    </Admonition>

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかの応答が返るか、何らかのエラーが発生した時点でこの操作がタイムアウトすることを示します。

- **partition_names**（*list[str]* | *None*）

    パーティション名のリストです。

    値のデフォルトは **None** です。指定した場合、指定されたパーティションのみがクエリの対象になります。

    このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

- **kwargs**

    - **consistency_level**（*str* | *int*）

        対象コレクションの整合性レベルです。

        値のデフォルトは、現在のコレクションの作成時に指定した整合性レベルです。指定可能な値は **Strong**（**0**）、**Session**（**1**）、**Bounded**（**2**）、**Eventually**（**3**）です。

        <Admonition type="info" icon="📘" title="Notes">
        
        分散データベースにおける整合性とは、特定の時点でデータの書き込みまたは読み取りを行う際に、すべてのノードまたはレプリカが同じデータビューを持つことを保証する特性を指します。
        
        Milvus は、**Strong**、**Bounded Staleness**、**Session**、**Eventually** の 4つの整合性レベルをサポートしています。Milvus のデフォルトの整合性レベルは **Bounded Staleness** です。
        
        ベクトル類似性検索またはクエリを実行する際に整合性レベルを簡単に調整し、アプリケーションに最適な設定にできます。

        </Admonition>

    - **guarantee_timestamp**（*int*）

        有効なタイムスタンプです。

        このパラメーターを設定すると、MilvusZilliz Cloud は、このタイムスタンプより前に挿入されたすべてのエンティティがクエリノードから参照可能である場合に限り、クエリを実行します。

        <Admonition type="info" icon="📘" title="Notes">
        
        このパラメーターは、デフォルトの整合性レベルが適用される場合に有効です。

        </Admonition>

    - **graceful_time**（*int*）

        秒単位の期間です。

        値のデフォルトは **5** です。このパラメーターを設定すると、MilvusZilliz Cloud は、現在のタイムスタンプからこの値を減算して保証タイムスタンプを計算します。

        <Admonition type="info" icon="📘" title="Notes">
        
        このパラメーターは、デフォルト以外の整合性レベルが適用される場合に有効です。

        </Admonition>

    - **offset**（*int*）

        クエリ結果でスキップするレコード数です。

        このパラメーターを `limit` と組み合わせて使用すると、ページネーションを有効にできます。

        この値と `limit` の合計は 16,384 以下である必要があります。

    - **limit**（*int*）

        クエリ結果で返すレコード数です。

        このパラメーターを `offset` と組み合わせて使用すると、ページネーションを有効にできます。

        この値と `offset` の合計は 16,384 以下である必要があります。

**戻り値の型：**

*QueryIterator*

**戻り値：**

次のメソッドを提供する **QueryIterator** インスタンスです。

- `next()`

    このメソッドは、エンティティのバッチを反復的に返します。呼び出すたびに、最後のエンティティが取得されるまで新しいエンティティのセットが返されます。

- `close()`

    このメソッドは、現在の **QueryIterator** インスタンスを閉じます。

<Admonition type="info" icon="📘" title="Notes">

返されるエンティティの数が予想より少ない場合、コレクションに重複したエンティティが存在する可能性があります。

</Admonition>

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

- **DataTypeNotMatchException**

    パラメーター値が必要なデータ型と一致しない場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection and a partition
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

client.create_partition(
    collection_name="test_collection",
    partition_name="partitionA"
)

# 3. Insert data
client.insert(
    collection_name="test_collection",
    data=[
         {"id": 0, "vector": [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592], "color": "pink_8682"},
         {"id": 1, "vector": [0.19886812562848388, 0.06023560599112088, 0.6976963061752597, 0.2614474506242501, 0.838729485096104], "color": "red_7025"},
         {"id": 2, "vector": [0.43742130801983836, -0.5597502546264526, 0.6457887650909682, 0.7894058910881185, 0.20785793220625592], "color": "orange_6781"},
         {"id": 3, "vector": [0.3172005263489739, 0.9719044792798428, -0.36981146090600725, -0.4860894583077995, 0.95791889146345], "color": "pink_9298"},
         {"id": 4, "vector": [0.4452349528804562, -0.8757026943054742, 0.8220779437047674, 0.46406290649483184, 0.30337481143159106], "color": "red_4794"},
         {"id": 5, "vector": [0.985825131989184, -0.8144651566660419, 0.6299267002202009, 0.1206906911183383, -0.1446277761879955], "color": "yellow_4222"},
         {"id": 6, "vector": [0.8371977790571115, -0.015764369584852833, -0.31062937026679327, -0.562666951622192, -0.8984947637863987], "color": "red_9392"},
         {"id": 7, "vector": [-0.33445148015177995, -0.2567135004164067, 0.8987539745369246, 0.9402995886420709, 0.5378064918413052], "color": "grey_8510"},
         {"id": 8, "vector": [0.39524717779832685, 0.4000257286739164, -0.5890507376891594, -0.8650502298996872, -0.6140360785406336], "color": "white_9381"},
         {"id": 9, "vector": [0.5718280481994695, 0.24070317428066512, -0.3737913482606834, -0.06726932177492717, -0.6980531615588608], "color": "purple_4976"}
     ],
)

# {'insert_count': 10}

# 4. Conduct queries
#
# NOTE: Set the consistency level to Strong in the query below so that the
# entities inserted above are immediately visible and the example returns
# results. In production, choose a consistency level (for example, Bounded)
# that fits your scenario.

# Query with query iterator
iterator = client.query_iterator(
    collection_name="test_collection",
    batch_size=1000,
    filter="id in [6,7,8]",
    consistency_level="Strong",
)

results = []

while True:
    result = iterator.next()
    if not result:
        iterator.close()
        break
        
    for hit in result:
        results.append(hit)
    
```
 
