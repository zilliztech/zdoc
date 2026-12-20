---
title: "search() | Python"
slug: /python/python/Vector-search
sidebar_label: "search()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、オプションのスカラーフィルタリング式を使用してベクトル類似性検索を実行します。 | Python"
type: docx
token: DvaZdhYnyoo7lOxNIBwc5eKEn7d
sidebar_position: 6
keywords: 
  - マルチモーダル RAG
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - search()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# search()

この操作は、オプションのスカラーフィルタリング式を使用してベクトル類似性検索を実行します。

## リクエスト構文\{#request-syntax}

```python
search(
    self,
    collection_name: str,
    data: Optional[Union[List[list], list]] = None,
    filter: str = "",
    limit: int = 10,
    output_fields: Optional[List[str]] = None,
    search_params: Optional[dict] = None,
    timeout: Optional[float] = None,
    partition_names: Optional[List[str]] = None,
    anns_field: Optional[str] = None,
    ranker: Optional[Union[Function, FunctionScore]] = None,
    function_chains: Optional[Union[FunctionChain, List[FunctionChain]]] = None,
    highlighter: Optional[Highlighter] = None,
    ids: Optional[Union[List[int], List[str], str, int]] = None,
    search_aggregation: Optional[SearchAggregation] = None,
    **kwargs,
) -> List[List[dict]]
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

- **data** (*List[list], list]*)

    **[必須]**

    ベクトル埋め込みのリストです。

    Milvus は、指定されたベクトル埋め込みに最も類似するベクトル埋め込みを検索します。

    このパラメーターは **ids** と相互に排他的です。

- **ids** (*Union[List[str], List[int]]*)

    主キーのリストです。

    Milvus は、指定されたエンティティ内のベクトル埋め込みに最も類似するベクトル埋め込みを検索します。

    このパラメーターは **data** と相互に排他的です。

- **anns_field** (*str*)

    現在の検索の対象となるベクトルフィールドの名前です。

- **filter** (*str*)

    一致するエンティティを絞り込むスカラーフィルタリング条件です。

    値のデフォルトは空の文字列で、条件が適用されないことを示します。

    このパラメーターを空の文字列に設定すると、スカラーフィルタリングをスキップできます。スカラーフィルタリング条件を構築する場合は、[Boolean Expression Rules](https://milvus.io/docs/boolean.md) を参照してください。

- **filter_params** (*dict*)

    `filter` で [Filtering Templating](https://milvus.io/docs/filtering-templating.md) に示すようにプレースホルダーを使用する場合は、このパラメーターの値として、これらのプレースホルダーの実際の値をキーと値のペアで指定できます。

- **limit** (*int*)

    返すエンティティの総数です。

    このパラメーターは、**param** 内の **offset** と組み合わせて、ページネーションを有効にできます。

    この値と **param** 内の **offset** の合計は、16,384 以下である必要があります。

    ただし、グループ検索では、`limit` は個々のエンティティではなく、返すグループの最大数を指定します。各グループは、指定された `group_by_field` に基づいて形成されます。

    <Admonition type="info" icon="📘" title="Notes">
    
    `search_aggregation` が指定されている場合は、`limit` を明示的に設定しないでください。トップレベルバケットの数を制御するには、ルートの `SearchAggregation.size` 値を使用します。

    </Admonition>

- **output_fields** (*list[str]*)

    返される各エンティティに含めるフィールド名のリストです。

    値のデフォルトは **None** です。指定しない場合は、プライマリフィールドのみが含まれます。

- **search_params** (*dict*)

    この操作に固有のパラメーター設定です。

    - **radius** (float)

        最小類似度のしきい値を決定します。コレクションのメトリックタイプが L2 に設定されている場合は、この値が **range_filter** より大きくなるようにしてください。それ以外の場合は、この値が **range_filter** の値より小さくなるようにしてください。

    - **range_filter**  (float)

        検索を、特定の類似度範囲内のベクトルに絞り込みます。コレクションのメトリックタイプを `IP` または `COSINE` に設定する場合は、この値が **radius** の値より大きくなるようにしてください。それ以外の場合は、この値が **radius** の値より小さくなるようにしてください。

    - **max_empty_result_buckets** (*int*)

        このパラメーターは、**BIN_IVF_FLAT**、**IVF_FLAT**、**IVF_SQ8**、**IVF_PQ**、**SCANN** などの IVF シリーズのインデックスに対する範囲検索でのみ使用されます。値のデフォルトは 1 で、範囲は 1〜65536 です。

        範囲検索中、有効な範囲検索結果がないバケットの数が指定値に達すると、検索プロセスは早期に終了します。このパラメーターを大きくすると、範囲検索の再現率が向上します。

    - **params** (dict)

        追加のパラメーターです。

        <Admonition type="info" icon="📘" title="Notes">
        
        すべての追加パラメーターは上位の `search_params` に移動され、`params` 引数はまもなく非推奨になります。

        </Admonition>

        - **radius** (float)

            最小類似度のしきい値を決定します。コレクションのメトリックタイプが `L2` に設定されている場合は、この値が **range_filter** より大きくなるようにしてください。それ以外の場合は、この値が **range_filter** の値より小さくなるようにしてください。

        - **range_filter**  (float)

            検索を、特定の類似度範囲内のベクトルに絞り込みます。コレクションのメトリックタイプを `IP` または `COSINE` に設定する場合は、この値が **radius** の値より大きくなるようにしてください。それ以外の場合は、この値が **radius** の値より小さくなるようにしてください。

        - **max_empty_result_buckets** (*int*)

            このパラメーターは、**BIN_IVF_FLAT**、**IVF_FLAT**、**IVF_SQ8**、**IVF_PQ**、**SCANN** などの IVF シリーズのインデックスに対する範囲検索でのみ使用されます。値のデフォルトは 1 で、範囲は 1〜65536 です。

            範囲検索中、有効な範囲検索結果がないバケットの数が指定値に達すると、検索プロセスは早期に終了します。このパラメーターを大きくすると、範囲検索の再現率が向上します。

    - **ignore_growing** (*str*)

        このオプションを設定すると、検索で成長中のセグメントのデータを除外するように指示します。この設定を使用すると、インデックス済みで完全に処理されたデータのみに焦点を当てることで、検索パフォーマンスを向上できる可能性があります。

    その他の適用可能な検索パラメーターの詳細は、[In-memory インデックス](https://milvus.io/docs/index.md) および [On-disk Index](https://milvus.io/docs/disk_index.md) を参照してください。

- **group_by_field** (*str*)

    検索結果を指定したフィールドでグループ化し、多様性を確保して、同じグループから複数の結果が返されるのを防ぎます。

    このパラメーターはグループ検索で使用されます。PyMilvus 3.0.1 以降では、このパラメーターを `search_aggregation` と併用しないでください。

- **group_size** (*int*)

    グループ検索で各グループ内から返すエンティティの目標数です。たとえば、`group_size=2` を設定すると、各グループ内で最も類似するエンティティ（ドキュメントのパッセージやベクトル表現など）を最大 2 個返すようにシステムに指示します。`group_size` を設定しない場合、システムはデフォルトでグループごとに 1 個のエンティティのみを返します。

- **strict_group_size** (*bool*)

    この Boolean パラメーターは、`group_size` を厳密に適用するかどうかを指定します。`strict_group_size=True` の場合、各グループ内に十分なデータがある限り、システムは各グループを正確に `group_size` 個の結果で埋めようとします。グループ内のエンティティ数が不足している場合は、利用可能なエンティティのみを返し、十分なデータがあるグループが指定された `group_size` を満たすようにします。

- **order_by_fields** (*list[dict] | None*)

    検索結果をサポートされているスカラーフィールドで並べ替えるための order-by 仕様のリストです。

    リスト内の各ディクショナリには、次のキーがあります。

    - **field** (*str*)

        並べ替えに使用するスカラーフィールドの名前です。

    - **order** (*str*)

        並べ替えの方向です。指定できる値は `"asc"` と `"desc"` です。このキーを省略すると、Milvus はフィールドを昇順で並べ替えます。

    Milvus は、指定した順序で複数の order-by フィールドを適用します。指定されたすべての order-by フィールドで同じ値を持つエンティティについては、Milvus は元の類似度スコア順を維持します。

    グループ検索では、Milvus は各グループのトップエンティティの指定されたスカラーフィールド値に基づいてグループを並べ替えます。`limit` パラメーターは引き続きグループ数を制御し、`group_size` はグループごとのエンティティ数を制御します。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、応答が到着するかエラーが発生すると、この操作がタイムアウトすることを示します。

- **partition_names** (*list*)

    パーティション名のリストです。

    値のデフォルトは **None** です。指定した場合、指定したパーティションのみがクエリの対象になります。

    このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細は、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

- **ranker** (*[Function](./Function-Function)* | *[FunctionScore](./Vector-FunctionScore)*)

    検索に使用するランカーです。

    詳細は、[Decay Ranker Overview](https://milvus.io/docs/decay-ranker-overview.md) および [Model Ranker Overview](https://milvus.io/docs/model-ranker-overview.md) を参照してください。

- **function_chains** (*[FunctionChain](./Vector-FunctionChain)* | *list[[FunctionChain](./Vector-FunctionChain)]*)

    検索に適用する関数チェーンです。このパラメーターは **ranker** と相互に排他的です。

- **highlighter** (*Highlighter*)

    検索操作で一致した用語をハイライトするハイライターです。詳細は、[Lexical Highlighter](https://milvus.io/docs/text-highlighter.md) を参照してください。

- **search_aggregation** (*Optional[[SearchAggregation](./Vector-SearchAggregation)]*)

    PyMilvus 3.0.1 以降で利用できます。階層バケット集計を定義します。このパラメーターは `group_by_field` と併用しないでください。設定すると、`limit` は無視され、ルートの `SearchAggregation.size` がトップレベルバケットの数を制御します。

- **kwargs**

    - **offset** (int)

        検索結果でスキップするレコード数です。

        このパラメーターは `limit` と組み合わせて、ページネーションを有効にできます。

        この値と `limit` の合計は、16,384 以下である必要があります。

    - **round_decimal** (int)

        Milvus が計算した距離の丸め先の小数点以下の桁数です。

        値のデフォルトは **-1** で、Milvus が計算した距離の丸めをスキップし、元の値を返すことを示します。

    - **timezone** (*str*)

        単一のクエリで [IANA 識別子](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（たとえば、**Asia/Shanghai**, **America/Chicago**, または **UTC**）を設定することにより、コレクションまたはデータベースのデフォルトタイムゾーンを一時的に上書きします。これは、その操作中にのみ `TIMESTAMPTZ` 値の解釈、表示、比較方法を制御します。保存されたデータやコレクション設定は変更しません。

        詳細は、[TIMESTAMPZ フィールド](https://milvus.io/docs/timestamptz-field.md) を参照してください。

    - **time_fields** (*str*)

        クエリ操作または検索操作中に、`TIMESTAMPTZ` フィールドから特定の時刻コンポーネントを抽出します。抽出する要素は、カンマ区切りのリストで指定します。サポートされる要素には、`year`、`month`、`day`、`hour`、`minute`、`second`、`microsecond` があります。

        詳細は、TIMESTAMPZ フィールドを参照してください。

**戻り値の型：**

*list[dict]*

**戻り値：**
指定された出力フィールドを含む、検索されたエンティティを格納したディクショナリのリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#examples}

**グループ検索**

焦点を絞った次の例では、クライアントのセットアップ、コレクションの作成、データの挿入を省略しています。`product_catalog` に 5 次元のベクトルフィールドと `brand` という名前のスカラーフィールドがあることを前提としています。

```python
res = client.search(
    collection_name="product_catalog",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=10,
    group_by_field="brand",
    group_size=2,
    strict_group_size=True,
    output_fields=["brand"],
)
```

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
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

# 4. Conduct a search
#
# NOTE: Set the consistency level to Strong in the searches below so that the
# entities inserted above are immediately visible and the example returns
# results. In production, choose a consistency level (for example, Bounded)
# that fits your scenario.

search_params = {
    "params": {}
}

# Search with limit
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7, 'distance': 0.6179510354995728, 'entity': {}},
#   {'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 2, 'distance': 0.4810235798358917, 'entity': {}}]]

# Search with filter
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    filter='color like "red%"',
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 4, 'distance': 0.17158332467079163, 'entity': {}},
#   {'id': 6, 'distance': -0.4822116494178772, 'entity': {}}]]

# Search with an offset
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    offset=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 4, 'distance': 0.17158332467079163, 'entity': {}},
#   {'id': 3, 'distance': 0.14759507775306702, 'entity': {}},
#   {'id': 5, 'distance': -0.0768386647105217, 'entity': {}}]]

# Search with output fields
res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    output_fields=["vector", "color"],
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7,
#    'distance': 0.6179510354995728,
#    'entity': {'color': 'grey_8510',
#     'vector': [-0.33445146679878235,
#      -0.25671350955963135,
#      0.8987540006637573,
#      0.9402995705604553,
#      0.537806510925293]}},
#   {'id': 1,
#    'distance': 0.4960489273071289,
#    'entity': {'color': 'red_7025',
#     'vector': [0.19886812567710876,
#      0.060235604643821716,
#      0.697696328163147,
#      0.2614474594593048,
#      0.8387295007705688]}},
#   {'id': 2,
#    'distance': 0.4810235798358917,
#    'entity': {'color': 'orange_6781',
#     'vector': [0.4374213218688965,
#      -0.5597502589225769,
#      0.6457887887954712,
#      0.789405882358551,
#      0.20785793662071228]}}]]

# Conduct a range search
search_params = {
    "metric_type": "COSINE",
    "params": {
        "radius": 0.1,
        "range_filter": 0.8
    }
}

res = client.search(
    collection_name="test_collection",
    data=[[0.05, 0.23, 0.07, 0.45, 0.13]],
    limit=3,
    search_params=search_params,
    consistency_level="Strong",
)

# [[{'id': 7, 'distance': 0.6179510354995728, 'entity': {}},
#   {'id': 1, 'distance': 0.4960489273071289, 'entity': {}},
#   {'id': 2, 'distance': 0.4810235798358917, 'entity': {}}]]
```
