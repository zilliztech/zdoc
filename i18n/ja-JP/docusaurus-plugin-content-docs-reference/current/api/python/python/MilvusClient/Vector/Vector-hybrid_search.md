---
title: "hybrid_search() | Python"
slug: /python/python/Vector-hybrid_search
sidebar_label: "hybrid_search()"
beta: false
added_since: v2.5.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、複数のベクトルフィールドに対してハイブリッドベクトル検索を実行し、複数の ANN 検索の結果を組み合わせて再ランク付けします。 | Python"
type: docx
token: Iv1PdIVxYoDOMax47xDcLnbEnXb
sidebar_position: 9
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - hybrid_search()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# hybrid_search()

この操作は、複数のベクトルフィールドに対してハイブリッドベクトル検索を実行し、複数の ANN 検索の結果を組み合わせて再ランク付けします。

## リクエスト構文\{#request-syntax}

```python
hybrid_search(
    collection_name: str,
    reqs: List[AnnSearchRequest],
    ranker: Optional[Union[BaseRanker, Function]] = None,
    limit: int = 10,
    output_fields: Optional[List[str]] = None,
    timeout: Optional[float] = None,
    partition_names: Optional[List[str]] = None,
    function_chains: Optional[Union[FunctionChain, List[FunctionChain]]] = None,
    **kwargs,
) -> List[List[dict]]
```

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
検索するコレクションの名前です。

- **reqs** (*List[AnnSearchRequest]*)
**[必須]**
ハイブリッド検索によって組み合わされる ANN 検索リクエストです。各リクエストは、`AnnSearchRequest(data, anns_field, param, limit, expr=None, expr_params=None, filter=None)` を使用して構築します。

    - **data** (*Union[List, SparseMatrixInputType]*)
**[必須]**
この ANN 検索リクエストで使用するクエリベクトルまたはスパース行列です。

    - **anns_field** (*str*)
**[必須]**
検索対象のベクトルフィールドの名前です。

    - **param** (*Dict*)
**[必須]**
メトリックタイプや検索固有の設定など、ANN 検索のパラメーターです。

    - **limit** (*int*)
**[必須]**
この ANN 検索リクエストで返される一致結果の最大数です。

    - **expr** (*Optional[str]*)
デフォルト：`None`
ANN 検索の前に適用されるブール型のフィルタリング式です。`expr` と `filter` の両方は指定しないでください。

    - **expr_params** (*Optional[dict]*)
デフォルト：`None`
式テンプレートのプレースホルダーに代入される値です。

    - **filter** (*Optional[str]*)
デフォルト：`None`
`expr` のエイリアスです。両方の値は指定しないでください。解決された式は、読み取り専用の `filter` プロパティで `request.filter` として利用できます。

- **ranker** (*Union[BaseRanker, Function]* | *None*)
デフォルト：`None`
検索リクエストの結果を組み合わせて並べ替えるために使用するランカーです。`RRFRanker` または `WeightedRanker`、あるいは `Function` ベースのランカーを使用します。`Function` ランカーは、リクエストごとの関数チェーンと組み合わせることはできません。詳細については、[BaseRanker](./Vector-BaseRanker) と [Function](./Function-Function) を参照してください。

- **limit** (*int*)
デフォルト：`10`
返すレコードの最大数です。`topk` とも呼ばれます。

- **output_fields** (*Optional[List[str]]*)
デフォルト：`None`
各検索結果に含めるスカラーフィールドです。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC の完了を待機する最大時間（秒）です。省略すると、クライアントはサーバーが応答するか、エラーが発生するまで待機します。

- **partition_names** (*Optional[List[str]]*)
デフォルト：`None`
検索するパーティションの名前です。

- **function_chains** (*Optional[Union[[FunctionChain](./Vector-FunctionChain), List[[FunctionChain](./Vector-FunctionChain)]]]*)
デフォルト：`None`
リクエストごとのチェーンとは別の、トップレベルの融合または再ランク付けチェーンです。**ranker** とは相互に排他的です。マージ操作で始まる L2 チェーンを使用します。各 **reqs** リクエストにも独自の `function_chains` を指定できます。

- **kwargs** (*Any*)
ページネーション用のトップレベル `offset` や検索用の `consistency_level` など、追加の検索オプションです。

    トップレベルの `offset` は、候補の融合と再ランク付け後に最終結果へ適用されます。ハイブリッド検索では、**AnnSearchRequest** の `param` 内の `offset` はサポートされておらず、Milvus によって無視されます。

    ページネーションを期待どおりに機能させるには、**reqs** 内の各 **AnnSearchRequest** の `limit` がページネーションウィンドウ、つまりトップレベルの `offset` と `limit` の合計をカバーする必要があります。これら2つの値の合計は 16,384 以下である必要があります。

**戻り値の型：**

*List[List[dict]]*

**戻り値：**

各リクエストの式またはフィルターを適用した後、組み合わされた ANN リクエストの結果辞書を含むネストされたリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

この例では、ページネーション付きのハイブリッド検索を実行します。トップレベルの `offset` は、候補の融合と再ランク付け後に最終結果へ適用されるため、各 `AnnSearchRequest.limit` はページネーションウィンドウ（`offset + limit`）をカバーします。

```python
from pymilvus import AnnSearchRequest, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection, insert data, and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="text_vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="image_vector", datatype=DataType.FLOAT_VECTOR, dim=3)
client.create_collection(collection_name="book_chunks", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="text_vector", index_type="AUTOINDEX", metric_type="IP")
index_params.add_index(field_name="image_vector", index_type="AUTOINDEX", metric_type="IP")
client.create_index(collection_name="book_chunks", index_params=index_params)
client.insert(collection_name="book_chunks", data=[
    {"id": i, "text_vector": [0.1, 0.2, 0.3], "image_vector": [0.3, 0.2, 0.1]}
    for i in range(30)
])
client.load_collection(collection_name="book_chunks")

requests = [
    AnnSearchRequest(
        data=[[0.1, 0.2, 0.3]],
        anns_field="text_vector",
        param={"metric_type": "IP"},
        limit=30,  # cover the pagination window (offset 20 + limit 10)
    ),
    AnnSearchRequest(
        data=[[0.3, 0.2, 0.1]],
        anns_field="image_vector",
        param={"metric_type": "IP"},
        limit=30,
    ),
]

# NOTE: Set the consistency level to Strong so that the entities inserted above
# are immediately visible and the example returns results. In production,
# choose a consistency level (for example, Bounded) that fits your scenario.
results = client.hybrid_search(
    collection_name="book_chunks",
    reqs=requests,
    ranker=None,
    limit=10,
    offset=20,  # return the third page of the fused and reranked results
    consistency_level="Strong",
)
print(results)
```
