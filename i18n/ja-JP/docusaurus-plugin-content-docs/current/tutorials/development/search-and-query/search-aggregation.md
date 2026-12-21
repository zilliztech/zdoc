---
title: "検索アグリゲーション | Cloud"
slug: /search-aggregation
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ベクトル検索結果をバケットにグループ化し、バケットごとのメトリクスを計算し、バケットを並べ替えて、代表ヒットを返します。 | Cloud"
type: origin
displayed_sidebar: default
token: shared-search-aggregation
sidebar_label: "検索アグリゲーション"
sidebar_position: 7
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/search-aggregation.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 検索アグリゲーション

買い物客が「日常のトレーニング用の黒いランニングシューズ」を検索すると、近似最近傍（ANN）検索はベクトル類似度で商品をランク付けし、フラットな Top-K リストを返します。結果は関連性があるものの重複する可能性があります。以下の例では、最初の 6 件の結果のうち 4 件が Brand A の商品で、Brand B と Brand C はそれぞれ 1 回ずつ表示されます。

フラットリストでは、バケット指向の概要を直接提供できません。アプリケーションでは、保持された候補数や平均価格でブランドを比較する、各ブランドから少数の代表商品を確認する、結果を複数のバケットレベルに整理する、といったことが必要になる場合があります。

検索アグリゲーションは、保持された ANN 候補を、選択したスカラーフィールドに基づいてバケットに整理します。この例では、各ブランドが個別のバケットになります。Zilliz Cloud は各バケットの統計を計算し、バケットを並べ替え、代表的な商品を関連付けることができます。アプリケーションは、このバケット優先のレスポンスを `result.agg_buckets` を通じて利用します。

![フラットなランニングシューズの検索結果が、比較可能なブランドバケットのセットになります](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/e061c5e4ebfc4224710bb4ffc87b86e84e4c32c4723d53c1528e993fed3869aa.png)

検索アグリゲーションは、コレクション全体を対象とする正確なアグリゲーションを実行しません。バケットの存在、件数、メトリクス、並べ替え、代表ヒットは、ANN ステージとグループ化ステージで保持された候補に依存します。

## 仕組み\{#how-it-works}

![バケットキーでグループ化され、件数、メトリクス、代表ヒットとともに返される ANN 候補](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/ed25d82b1b44f836367b03076c70a59715e6c0f3b8920112802529698d25a235.png)

1. **候補を取得します。** Zilliz Cloud は ANN 検索を実行して、クエリベクトルに最も近いエンティティを検索します。次にグループ化ステージで、完全な複合キーごとに上限付きの候補数を保持します。このキーごとの候補数は、アグリゲーションツリー内のどこかで指定された最大の `TopHits.size`、またはどのレベルでも `top_hits` が設定されていない場合は `1` です。

2. **バケットを構築します。** `SearchAggregation.fields` はバケットキーを定義します。フィールド値の一意の組み合わせごとに、個別のキーが作成されます。図では、`fields=["brand"]` によって `(Brand A)`、`(Brand B)`、`(Brand C)` というバケットキーが作成されます。同じキーを持つ保持候補は同じバケットに属し、その `count` に寄与します。`SearchAggregation.size` は、Zilliz Cloud が返すバケット数を制限します。

3. **結果を計算して返します。** 返される各バケットには、そのキーと保持候補数が含まれます。Zilliz Cloud は、設定されたメトリクスの計算、バケットの並べ替え、代表エンティティの返却、子バケットの構築も実行できます。`result.agg_buckets` 内の各 `AggregationBucket` は、`key`、`count`、`metrics`、`hits`、`sub_groups` を公開します。検索アグリゲーションが有効な場合、通常の検索ヒットリストは空になります。

図では、`TopHits.size=4` によりキーごとの候補数が 4 に設定されるため、保持された 4 つの Brand A 候補から `count: 4` が生成されます。完了した Brand A カードには、図を簡潔に保つため、返された 4 つの代表ヒットのうち 2 つだけが表示されています。

`sub_aggregation` を使用すると、Zilliz Cloud は各親バケット内で手順 2 と 3 を繰り返します。ANN の再現率またはキーごとの候補数が変わると、バケットの件数、メトリクス、並べ替え、ヒット、ネストされた結果が変わる可能性があります。

## 制限事項\{#limits}

検索アグリゲーションを使用する前に、次の制限事項に注意してください。

- **ネストされたアグリゲーション:** 1 つのリクエストには、1 つのルート `SearchAggregation` と最大 3 つのネストされた `sub_aggregation` レベルを含めることができ、合計で最大 4 レベルになります。すべてのレベルを通じて、バケットキーの作成に使用できるフィールドは最大 10 個です。

- **バケットキーの作成に使用するフィールド:** `SearchAggregation.fields` は、Boolean、整数、`VARCHAR`、`TIMESTAMPTZ` の各フィールドをサポートします。`FLOAT`、`DOUBLE`、`ARRAY`、`JSON`、`GEOMETRY`、`TEXT`、ベクトル、動的フィールドはサポートしません。

- **メトリクスフィールド:** `count` は `"*"` または `JSON` 以外の非動的フィールドを受け入れ、フィールドを指定した場合は `NULL` 値をスキップします。`sum` と `avg` は整数および浮動小数点フィールドを受け入れます。`min` と `max` はさらに文字列フィールドと `TIMESTAMPTZ` フィールドを受け入れます。

- **Top Hits の並べ替えフィールド:** `TopHits.sort` は、比較可能な Boolean、整数、浮動小数点、文字列、`TIMESTAMPTZ` フィールドに加えて `_score` を受け入れます。`ARRAY`、`JSON`、`GEOMETRY`、ベクトル、動的フィールドはサポートしません。

- **候補数:** アグリゲーションツリー内の最大の `TopHits.size` は、完全な複合キーごとに保持される候補数でもあります。どのレベルでも `top_hits` が設定されていない場合、Zilliz Cloud はキーごとに 1 つの候補を保持します。バケットの `count` とメトリクスはこれらの保持候補から計算されるため、`TopHits.size` を変更すると値が変わる可能性があります。

- **NULL 許容のバケットフィールド:** `NULL` 値はそれ自体のバケットキーを形成します。null バケットを除外するには、検索リクエストに `brand is not null` などのフィルタを追加します。

- **繰り返しフィールド:** 同じフィールドを複数の `SearchAggregation.fields` リストに含めることはできません。たとえば、ルートアグリゲーションで `fields=["category"]` を使用する場合、ネストされた `sub_aggregation` でも `fields=["category"]` を使用することはできません。

- **サポートされない組み合わせ:** 検索アグリゲーションは、0 以外の `offset`、Search Iterators、Hybrid Search、Highlighter、Grouping Search と組み合わせることはできません。トップレベルの `offset` の値 `0` は、パラメーターを省略するのと同じです。REST v2 の検索リクエストでは、`searchAggregation` と `ids` を同時に指定できません。

- **返されるエントリ数:** デフォルトでは、リクエストで計算される結果エントリの最大数が 10,000 を超えると、Zilliz Cloud は検索アグリゲーションリクエストを拒否します。このしきい値は `proxy.maxSearchAggregationResultEntries` で制御されます。このチェックを無効にするには、設定値を `0` または負の数に設定します。

  Zilliz Cloud は、この最大値を次のように計算します：

  `number of query vectors × product of the effective search_size at every aggregation level × largest TopHits.size at any level`

  このサーバー側の計算では、各レベルの有効な `search_size` は、明示的に設定された `search_size`、または `search_size` が省略された場合はそのレベルの `size` です。このガイドで使用する PyMilvus API は現在 `search_size` を公開していないため、PyMilvus リクエストはこの計算に各レベルの `size` を使用します。どのレベルでも `TopHits` が設定されていない場合は、最後の係数に `1` を使用します。たとえば、クエリベクトル1つ、ルートバケット 10 個、ルートバケットごとに子バケット 5 個、子バケットごとにヒット 2 個の場合、計算される最大値は次のようになります：

  `1 × 10 × 5 × 2 = 100`

## 検索アグリゲーションの使用方法\{#use-search-aggregation}

目的に応じて例を選択してください：

| 参照先 | 説明 | 主な設定 |
|---|---|---|
| [バケットを比較して並べ替える](#compare-and-sort-buckets) | バケットごとの統計を計算してバケットを比較し、返されたバケットをメトリクス、件数、またはキーで並べ替えます。 | `fields`, `size`, `metrics`, `order` |
| [各バケットから代表的な結果を表示する](#show-representative-results-from-each-bucket) | 各バケットから限られた数のエンティティを返し、それらのエンティティをスカラーフィールドまたはベクトルスコアで個別に並べ替えます。 | `top_hits`, `TopHits.size`, `TopHits.sort` |
| [複数のレベルで結果をグループ化する](#group-results-at-multiple-levels) | 結果を親と子のバケットレベルに整理し、複数のディメンションを順番に分析します。 | `sub_aggregation` |

以下の例では、ブランド、カテゴリ、色、価格、評価のフィールドを持つ商品コレクションを使用します。すべてのブランド名、商品名、価格、評価、検索結果は合成のサンプルデータです。以下のセクションを展開して、コレクションを作成し、共有の検索変数を定義してください。

<details>

<summary>サンプルコレクションをセットアップする</summary>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import DataType, MilvusClient, SearchAggregation, TopHits

client = MilvusClient(
    uri="YOUR_CLUSTER_OR_PROJECT_ENDPOINT",
    token="YOUR_AUTHORIZED_TOKEN",
)

collection_name = "product_search_aggregation"

if client.has_collection(collection_name):
    client.drop_collection(collection_name)

schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field("id", DataType.INT64, is_primary=True)
schema.add_field("embedding", DataType.FLOAT_VECTOR, dim=5)
schema.add_field("name", DataType.VARCHAR, max_length=200)
schema.add_field("brand", DataType.VARCHAR, max_length=100)
schema.add_field("category", DataType.VARCHAR, max_length=100)
schema.add_field("color", DataType.VARCHAR, max_length=50)
schema.add_field("price", DataType.DOUBLE)
schema.add_field("rating", DataType.DOUBLE)
schema.add_field("in_stock", DataType.BOOL)

index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embedding",
    index_type="AUTOINDEX",
    metric_type="COSINE",
)

client.create_collection(
    collection_name=collection_name,
    schema=schema,
    index_params=index_params,
    # Make preceding writes visible to searches from this client.
    consistency_level="Session",
)

client.insert(
    collection_name=collection_name,
    data=[
        {
            "id": 1,
            "embedding": [0.12, 0.42, 0.18, 0.66, 0.31],
            "name": "Runner A1",
            "brand": "Brand A",
            "category": "running_shoes",
            "color": "black",
            "price": 129.99,
            "rating": 4.7,
            "in_stock": True,
        },
        {
            "id": 2,
            "embedding": [0.10, 0.39, 0.20, 0.61, 0.29],
            "name": "Trail A2",
            "brand": "Brand A",
            "category": "running_shoes",
            "color": "blue",
            "price": 139.99,
            "rating": 4.6,
            "in_stock": True,
        },
        {
            "id": 3,
            "embedding": [0.14, 0.44, 0.19, 0.68, 0.33],
            "name": "Runner B1",
            "brand": "Brand B",
            "category": "running_shoes",
            "color": "white",
            "price": 159.99,
            "rating": 4.8,
            "in_stock": True,
        },
        {
            "id": 4,
            "embedding": [0.16, 0.41, 0.22, 0.62, 0.30],
            "name": "Runner C1",
            "brand": "Brand C",
            "category": "running_shoes",
            "color": "red",
            "price": 119.99,
            "rating": 4.4,
            "in_stock": False,
        },
        {
            "id": 5,
            "embedding": [0.48, 0.20, 0.59, 0.15, 0.71],
            "name": "Jacket A1",
            "brand": "Brand A",
            "category": "jackets",
            "color": "black",
            "price": 99.99,
            "rating": 4.5,
            "in_stock": True,
        },
        {
            "id": 6,
            "embedding": [0.45, 0.18, 0.55, 0.17, 0.69],
            "name": "Jacket B1",
            "brand": "Brand B",
            "category": "jackets",
            "color": "blue",
            "price": 89.99,
            "rating": 4.3,
            "in_stock": True,
        },
        {
            "id": 7,
            "embedding": [0.09, 0.38, 0.17, 0.60, 0.27],
            "name": "Runner A3",
            "brand": "Brand A",
            "category": "running_shoes",
            "color": "black",
            "price": 159.99,
            "rating": 4.8,
            "in_stock": True,
        },
        {
            "id": 8,
            "embedding": [0.13, 0.43, 0.21, 0.65, 0.32],
            "name": "Runner A4",
            "brand": "Brand A",
            "category": "running_shoes",
            "color": "black",
            "price": 149.99,
            "rating": 4.9,
            "in_stock": True,
        },
    ],
)

client.load_collection(collection_name)

query_vector = [0.11, 0.40, 0.19, 0.64, 0.30]
search_params = {
    "metric_type": "COSINE",
    "params": {},
}
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.HasCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.aggregation.AggDirection;
import io.milvus.v2.service.vector.request.aggregation.MetricOps;
import io.milvus.v2.service.vector.request.aggregation.MetricSpec;
import io.milvus.v2.service.vector.request.aggregation.OrderSpec;
import io.milvus.v2.service.vector.request.aggregation.SearchAggregation;
import io.milvus.v2.service.vector.request.aggregation.SortSpec;
import io.milvus.v2.service.vector.request.aggregation.TopHitsSpec;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.service.vector.response.aggregation.AggregationBucket;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN").build());
String collectionName = "product_search_aggregation";

if (client.hasCollection(HasCollectionReq.builder().collectionName(collectionName).build())) {
    client.dropCollection(DropCollectionReq.builder().collectionName(collectionName).build());
}

CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder().build();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(true).autoID(false).build());
schema.addField(AddFieldReq.builder().fieldName("embedding").dataType(DataType.FloatVector).dimension(5).build());
schema.addField(AddFieldReq.builder().fieldName("name").dataType(DataType.VarChar).maxLength(200).build());
schema.addField(AddFieldReq.builder().fieldName("brand").dataType(DataType.VarChar).maxLength(100).build());
schema.addField(AddFieldReq.builder().fieldName("category").dataType(DataType.VarChar).maxLength(100).build());
schema.addField(AddFieldReq.builder().fieldName("color").dataType(DataType.VarChar).maxLength(50).build());
schema.addField(AddFieldReq.builder().fieldName("price").dataType(DataType.Double).build());
schema.addField(AddFieldReq.builder().fieldName("rating").dataType(DataType.Double).build());
schema.addField(AddFieldReq.builder().fieldName("in_stock").dataType(DataType.Bool).build());

client.createCollection(CreateCollectionReq.builder().collectionName(collectionName).collectionSchema(schema)
        .indexParams(Collections.singletonList(IndexParam.builder().fieldName("embedding")
                .indexType(IndexParam.IndexType.AUTOINDEX).metricType(IndexParam.MetricType.COSINE).build()))
        .build());

Gson gson = new Gson();
List<JsonObject> data = new ArrayList<>();

JsonObject row1 = new JsonObject();
row1.addProperty("id", 1L);
row1.add("embedding", gson.toJsonTree(new float[]{0.12f, 0.42f, 0.18f, 0.66f, 0.31f}));
row1.addProperty("name", "Runner A1");
row1.addProperty("brand", "Brand A");
row1.addProperty("category", "running_shoes");
row1.addProperty("color", "black");
row1.addProperty("price", 129.99);
row1.addProperty("rating", 4.7);
row1.addProperty("in_stock", true);
data.add(row1);

JsonObject row2 = new JsonObject();
row2.addProperty("id", 2L);
row2.add("embedding", gson.toJsonTree(new float[]{0.10f, 0.39f, 0.20f, 0.61f, 0.29f}));
row2.addProperty("name", "Trail A2");
row2.addProperty("brand", "Brand A");
row2.addProperty("category", "running_shoes");
row2.addProperty("color", "blue");
row2.addProperty("price", 139.99);
row2.addProperty("rating", 4.6);
row2.addProperty("in_stock", true);
data.add(row2);

JsonObject row3 = new JsonObject();
row3.addProperty("id", 3L);
row3.add("embedding", gson.toJsonTree(new float[]{0.14f, 0.44f, 0.19f, 0.68f, 0.33f}));
row3.addProperty("name", "Runner B1");
row3.addProperty("brand", "Brand B");
row3.addProperty("category", "running_shoes");
row3.addProperty("color", "white");
row3.addProperty("price", 159.99);
row3.addProperty("rating", 4.8);
row3.addProperty("in_stock", true);
data.add(row3);

JsonObject row4 = new JsonObject();
row4.addProperty("id", 4L);
row4.add("embedding", gson.toJsonTree(new float[]{0.16f, 0.41f, 0.22f, 0.62f, 0.30f}));
row4.addProperty("name", "Runner C1");
row4.addProperty("brand", "Brand C");
row4.addProperty("category", "running_shoes");
row4.addProperty("color", "red");
row4.addProperty("price", 119.99);
row4.addProperty("rating", 4.4);
row4.addProperty("in_stock", false);
data.add(row4);

JsonObject row5 = new JsonObject();
row5.addProperty("id", 5L);
row5.add("embedding", gson.toJsonTree(new float[]{0.48f, 0.20f, 0.59f, 0.15f, 0.71f}));
row5.addProperty("name", "Jacket A1");
row5.addProperty("brand", "Brand A");
row5.addProperty("category", "jackets");
row5.addProperty("color", "black");
row5.addProperty("price", 99.99);
row5.addProperty("rating", 4.5);
row5.addProperty("in_stock", true);
data.add(row5);

JsonObject row6 = new JsonObject();
row6.addProperty("id", 6L);
row6.add("embedding", gson.toJsonTree(new float[]{0.45f, 0.18f, 0.55f, 0.17f, 0.69f}));
row6.addProperty("name", "Jacket B1");
row6.addProperty("brand", "Brand B");
row6.addProperty("category", "jackets");
row6.addProperty("color", "blue");
row6.addProperty("price", 89.99);
row6.addProperty("rating", 4.3);
row6.addProperty("in_stock", true);
data.add(row6);

JsonObject row7 = new JsonObject();
row7.addProperty("id", 7L);
row7.add("embedding", gson.toJsonTree(new float[]{0.09f, 0.38f, 0.17f, 0.60f, 0.27f}));
row7.addProperty("name", "Runner A3");
row7.addProperty("brand", "Brand A");
row7.addProperty("category", "running_shoes");
row7.addProperty("color", "black");
row7.addProperty("price", 159.99);
row7.addProperty("rating", 4.8);
row7.addProperty("in_stock", true);
data.add(row7);

JsonObject row8 = new JsonObject();
row8.addProperty("id", 8L);
row8.add("embedding", gson.toJsonTree(new float[]{0.13f, 0.43f, 0.21f, 0.65f, 0.32f}));
row8.addProperty("name", "Runner A4");
row8.addProperty("brand", "Brand A");
row8.addProperty("category", "running_shoes");
row8.addProperty("color", "black");
row8.addProperty("price", 149.99);
row8.addProperty("rating", 4.9);
row8.addProperty("in_stock", true);
data.add(row8);
client.insert(InsertReq.builder().collectionName(collectionName).data(data).build());
client.loadCollection(LoadCollectionReq.builder().collectionName(collectionName).build());

List<Float> queryVector = Arrays.asList(0.11f, 0.40f, 0.19f, 0.64f, 0.30f);
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "fmt"
    "log"

    "github.com/milvus-io/milvus/client/v3/entity"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

client, err := milvusclient.New(context.Background(), &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    log.Fatal(err)
}
defer client.Close(context.Background())

collectionName := "product_search_aggregation"
client.DropCollection(context.Background(), milvusclient.NewDropCollectionOption(collectionName))

schema := entity.NewSchema()
schema.WithField(entity.NewField().WithName("id").WithDataType(entity.FieldTypeInt64).WithIsPrimaryKey(true).
    WithIsAutoID(false),
).WithField(entity.NewField().WithName("embedding").WithDataType(entity.FieldTypeFloatVector).WithDim(5),
).WithField(entity.NewField().WithName("name").WithDataType(entity.FieldTypeVarChar).WithMaxLength(200),
).WithField(entity.NewField().WithName("brand").WithDataType(entity.FieldTypeVarChar).WithMaxLength(100),
).WithField(entity.NewField().WithName("category").WithDataType(entity.FieldTypeVarChar).WithMaxLength(100),
).WithField(entity.NewField().WithName("color").WithDataType(entity.FieldTypeVarChar).WithMaxLength(50),
).WithField(entity.NewField().WithName("price").WithDataType(entity.FieldTypeDouble),
).WithField(entity.NewField().WithName("rating").WithDataType(entity.FieldTypeDouble),
).WithField(entity.NewField().WithName("in_stock").WithDataType(entity.FieldTypeBool),
)

indexOpt := milvusclient.NewCreateIndexOption(collectionName, "embedding", index.NewAutoIndex(entity.COSINE))

err = client.CreateCollection(context.Background(), milvusclient.NewCreateCollectionOption(collectionName, schema).
    WithIndexOptions(indexOpt))
if err != nil {
    log.Fatal(err)
}

rows := []any{
    map[string]any{"id": int64(1), "embedding": []float32{0.12, 0.42, 0.18, 0.66, 0.31}, "name": "Runner A1", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 129.99, "rating": 4.7, "in_stock": true},
    map[string]any{"id": int64(2), "embedding": []float32{0.10, 0.39, 0.20, 0.61, 0.29}, "name": "Trail A2", "brand": "Brand A", "category": "running_shoes", "color": "blue", "price": 139.99, "rating": 4.6, "in_stock": true},
    map[string]any{"id": int64(3), "embedding": []float32{0.14, 0.44, 0.19, 0.68, 0.33}, "name": "Runner B1", "brand": "Brand B", "category": "running_shoes", "color": "white", "price": 159.99, "rating": 4.8, "in_stock": true},
    map[string]any{"id": int64(4), "embedding": []float32{0.16, 0.41, 0.22, 0.62, 0.30}, "name": "Runner C1", "brand": "Brand C", "category": "running_shoes", "color": "red", "price": 119.99, "rating": 4.4, "in_stock": false},
    map[string]any{"id": int64(5), "embedding": []float32{0.48, 0.20, 0.59, 0.15, 0.71}, "name": "Jacket A1", "brand": "Brand A", "category": "jackets", "color": "black", "price": 99.99, "rating": 4.5, "in_stock": true},
    map[string]any{"id": int64(6), "embedding": []float32{0.45, 0.18, 0.55, 0.17, 0.69}, "name": "Jacket B1", "brand": "Brand B", "category": "jackets", "color": "blue", "price": 89.99, "rating": 4.3, "in_stock": true},
    map[string]any{"id": int64(7), "embedding": []float32{0.09, 0.38, 0.17, 0.60, 0.27}, "name": "Runner A3", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 159.99, "rating": 4.8, "in_stock": true},
    map[string]any{"id": int64(8), "embedding": []float32{0.13, 0.43, 0.21, 0.65, 0.32}, "name": "Runner A4", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 149.99, "rating": 4.9, "in_stock": true},
}
_, err = client.Insert(context.Background(), milvusclient.NewRowBasedInsertOption(collectionName, rows...))
if err != nil {
    log.Fatal(err)
}

_, err = client.LoadCollection(context.Background(), milvusclient.NewLoadCollectionOption(collectionName))
if err != nil {
    log.Fatal(err)
}

queryVector := []float32{0.11, 0.40, 0.19, 0.64, 0.30}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::error::Result;
use milvus::v2::prelude::*;
use serde_json::json;

let config = ConnectConfig::new().uri("YOUR_CLUSTER_ENDPOINT").token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let collection_name = "product_search_aggregation";
client.drop_collection(
    DropCollectionRequest::builder().collection_name(collection_name).build()?,
).await.ok();

let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(5))
    .add_field(FieldSchema::new().name("name").data_type(DataType::VarChar).max_length(200))
    .add_field(FieldSchema::new().name("brand").data_type(DataType::VarChar).max_length(100))
    .add_field(FieldSchema::new().name("category").data_type(DataType::VarChar).max_length(100))
    .add_field(FieldSchema::new().name("color").data_type(DataType::VarChar).max_length(50))
    .add_field(FieldSchema::new().name("price").data_type(DataType::Double))
    .add_field(FieldSchema::new().name("rating").data_type(DataType::Double))
    .add_field(FieldSchema::new().name("in_stock").data_type(DataType::Bool));

let index_param = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::AutoIndex)
    .metric_type(MetricType::Cosine);

client.create_collection(
    CreateCollectionRequest::builder()
        .collection_name(collection_name)
        .schema(schema)
        .index_param(index_param)
        .build()?,
).await?;

let rows = vec![
    json!({"id": 1, "embedding": [0.12, 0.42, 0.18, 0.66, 0.31], "name": "Runner A1", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 129.99, "rating": 4.7, "in_stock": true}),
    json!({"id": 2, "embedding": [0.10, 0.39, 0.20, 0.61, 0.29], "name": "Trail A2", "brand": "Brand A", "category": "running_shoes", "color": "blue", "price": 139.99, "rating": 4.6, "in_stock": true}),
    json!({"id": 3, "embedding": [0.14, 0.44, 0.19, 0.68, 0.33], "name": "Runner B1", "brand": "Brand B", "category": "running_shoes", "color": "white", "price": 159.99, "rating": 4.8, "in_stock": true}),
    json!({"id": 4, "embedding": [0.16, 0.41, 0.22, 0.62, 0.30], "name": "Runner C1", "brand": "Brand C", "category": "running_shoes", "color": "red", "price": 119.99, "rating": 4.4, "in_stock": false}),
    json!({"id": 5, "embedding": [0.48, 0.20, 0.59, 0.15, 0.71], "name": "Jacket A1", "brand": "Brand A", "category": "jackets", "color": "black", "price": 99.99, "rating": 4.5, "in_stock": true}),
    json!({"id": 6, "embedding": [0.45, 0.18, 0.55, 0.17, 0.69], "name": "Jacket B1", "brand": "Brand B", "category": "jackets", "color": "blue", "price": 89.99, "rating": 4.3, "in_stock": true}),
    json!({"id": 7, "embedding": [0.09, 0.38, 0.17, 0.60, 0.27], "name": "Runner A3", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 159.99, "rating": 4.8, "in_stock": true}),
    json!({"id": 8, "embedding": [0.13, 0.43, 0.21, 0.65, 0.32], "name": "Runner A4", "brand": "Brand A", "category": "running_shoes", "color": "black", "price": 149.99, "rating": 4.9, "in_stock": true}),
];
client.insert(
    InsertRequest::builder()
        .collection_name(collection_name)
        .rows(rows)
        .build()?,
).await?;

client.load_collection(
    LoadCollectionRequest::builder().collection_name(collection_name).build()?,
).await?;
```

</TabItem>

<TabItem value='c++'>

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
#include <memory>

auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField(milvus::FieldSchema("id", milvus::DataType::INT64).WithPrimaryKey(true));
schema->AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR).WithDimension(5));
schema->AddField(milvus::FieldSchema("name", milvus::DataType::VARCHAR).WithMaxLength(200));
schema->AddField(milvus::FieldSchema("brand", milvus::DataType::VARCHAR).WithMaxLength(100));
schema->AddField(milvus::FieldSchema("category", milvus::DataType::VARCHAR).WithMaxLength(100));
schema->AddField(milvus::FieldSchema("color", milvus::DataType::VARCHAR).WithMaxLength(50));
schema->AddField(milvus::FieldSchema("price", milvus::DataType::DOUBLE));
schema->AddField(milvus::FieldSchema("rating", milvus::DataType::DOUBLE));
schema->AddField(milvus::FieldSchema("in_stock", milvus::DataType::BOOL));
milvus::IndexDesc index("embedding", "", milvus::IndexType::AUTOINDEX, milvus::MetricType::COSINE);

status = client->CreateCollection(milvus::CreateCollectionRequest()
                                      .WithCollectionName("product_search_aggregation")
                                      .WithCollectionSchema(schema)
                                      .WithIndexes({std::move(index)}));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::EntityRows rows;
rows.emplace_back(milvus::EntityRow{{"id", 1}, {"embedding", std::vector<float>{0.12f, 0.42f, 0.18f, 0.66f, 0.31f}}, {"name", "Runner A1"}, {"brand", "Brand A"}, {"category", "running_shoes"}, {"color", "black"}, {"price", 129.99}, {"rating", 4.7}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 2}, {"embedding", std::vector<float>{0.10f, 0.39f, 0.20f, 0.61f, 0.29f}}, {"name", "Trail A2"}, {"brand", "Brand A"}, {"category", "running_shoes"}, {"color", "blue"}, {"price", 139.99}, {"rating", 4.6}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 3}, {"embedding", std::vector<float>{0.14f, 0.44f, 0.19f, 0.68f, 0.33f}}, {"name", "Runner B1"}, {"brand", "Brand B"}, {"category", "running_shoes"}, {"color", "white"}, {"price", 159.99}, {"rating", 4.8}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 4}, {"embedding", std::vector<float>{0.16f, 0.41f, 0.22f, 0.62f, 0.30f}}, {"name", "Runner C1"}, {"brand", "Brand C"}, {"category", "running_shoes"}, {"color", "red"}, {"price", 119.99}, {"rating", 4.4}, {"in_stock", false}});
rows.emplace_back(milvus::EntityRow{{"id", 5}, {"embedding", std::vector<float>{0.48f, 0.20f, 0.59f, 0.15f, 0.71f}}, {"name", "Jacket A1"}, {"brand", "Brand A"}, {"category", "jackets"}, {"color", "black"}, {"price", 99.99}, {"rating", 4.5}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 6}, {"embedding", std::vector<float>{0.45f, 0.18f, 0.55f, 0.17f, 0.69f}}, {"name", "Jacket B1"}, {"brand", "Brand B"}, {"category", "jackets"}, {"color", "blue"}, {"price", 89.99}, {"rating", 4.3}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 7}, {"embedding", std::vector<float>{0.09f, 0.38f, 0.17f, 0.60f, 0.27f}}, {"name", "Runner A3"}, {"brand", "Brand A"}, {"category", "running_shoes"}, {"color", "black"}, {"price", 159.99}, {"rating", 4.8}, {"in_stock", true}});
rows.emplace_back(milvus::EntityRow{{"id", 8}, {"embedding", std::vector<float>{0.13f, 0.43f, 0.21f, 0.65f, 0.32f}}, {"name", "Runner A4"}, {"brand", "Brand A"}, {"category", "running_shoes"}, {"color", "black"}, {"price", 149.99}, {"rating", 4.9}, {"in_stock", true}});
milvus::InsertResponse insert_resp;
status = client->Insert(milvus::InsertRequest().WithCollectionName("product_search_aggregation").WithRowsData(std::move(rows)), insert_resp);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadCollection(milvus::LoadCollectionRequest().WithCollectionName("product_search_aggregation"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { DataType, MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
  address: 'YOUR_CLUSTER_ENDPOINT', token: 'YOUR_CLUSTER_TOKEN',
});
const collectionName = 'product_search_aggregation';

if ((await client.hasCollection({ collection_name: collectionName })).value) {
  await client.dropCollection({ collection_name: collectionName });
}
await client.createCollection({
  collection_name: collectionName,
  consistency_level: 'Session',
  fields: [
    { name: 'id', data_type: DataType.Int64, is_primary_key: true, autoID: false },
    { name: 'embedding', data_type: DataType.FloatVector, dim: 5 },
    { name: 'name', data_type: DataType.VarChar, max_length: 200 },
    { name: 'brand', data_type: DataType.VarChar, max_length: 100 },
    { name: 'category', data_type: DataType.VarChar, max_length: 100 },
    { name: 'color', data_type: DataType.VarChar, max_length: 50 },
    { name: 'price', data_type: DataType.Double },
    { name: 'rating', data_type: DataType.Double },
    { name: 'in_stock', data_type: DataType.Bool },
  ],
});

const data = [
  { id: 1, embedding: [0.12, 0.42, 0.18, 0.66, 0.31], name: 'Runner A1', brand: 'Brand A', category: 'running_shoes', color: 'black', price: 129.99, rating: 4.7, in_stock: true },
  { id: 2, embedding: [0.10, 0.39, 0.20, 0.61, 0.29], name: 'Trail A2', brand: 'Brand A', category: 'running_shoes', color: 'blue', price: 139.99, rating: 4.6, in_stock: true },
  { id: 3, embedding: [0.14, 0.44, 0.19, 0.68, 0.33], name: 'Runner B1', brand: 'Brand B', category: 'running_shoes', color: 'white', price: 159.99, rating: 4.8, in_stock: true },
  { id: 4, embedding: [0.16, 0.41, 0.22, 0.62, 0.30], name: 'Runner C1', brand: 'Brand C', category: 'running_shoes', color: 'red', price: 119.99, rating: 4.4, in_stock: false },
  { id: 5, embedding: [0.48, 0.20, 0.59, 0.15, 0.71], name: 'Jacket A1', brand: 'Brand A', category: 'jackets', color: 'black', price: 99.99, rating: 4.5, in_stock: true },
  { id: 6, embedding: [0.45, 0.18, 0.55, 0.17, 0.69], name: 'Jacket B1', brand: 'Brand B', category: 'jackets', color: 'blue', price: 89.99, rating: 4.3, in_stock: true },
  { id: 7, embedding: [0.09, 0.38, 0.17, 0.60, 0.27], name: 'Runner A3', brand: 'Brand A', category: 'running_shoes', color: 'black', price: 159.99, rating: 4.8, in_stock: true },
  { id: 8, embedding: [0.13, 0.43, 0.21, 0.65, 0.32], name: 'Runner A4', brand: 'Brand A', category: 'running_shoes', color: 'black', price: 149.99, rating: 4.9, in_stock: true },
];
await client.insert({ collection_name: collectionName, data });
await client.createIndex({ collection_name: collectionName, field_name: 'embedding', index_type: 'AUTOINDEX', metric_type: 'COSINE' });
await client.loadCollectionSync({ collection_name: collectionName });

const queryVector = [0.11, 0.40, 0.19, 0.64, 0.30];
const searchParams = { metric_type: 'COSINE', params: {} };
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Collection;
using Milvus.Client.V2.Requests.Dml;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;
using System.Collections.Generic;
using System.Linq;

var client = new MilvusClientV2(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_OR_PROJECT_ENDPOINT",
    Username = "YOUR_AUTHORIZED_TOKEN"
});

string collectionName = "product_search_aggregation";

if ((await client.HasCollectionAsync(new HasCollectionReq { CollectionName = collectionName })).Has)
{
    await client.DropCollectionAsync(new DropCollectionReq { CollectionName = collectionName });
}

var schema = new CollectionSchema { Name = collectionName };
schema.Fields.Add(new FieldSchema("id", DataType.Int64, isPrimaryKey: true));
schema.Fields.Add(FieldSchema.CreateFloatVector("embedding", 5));
schema.Fields.Add(new FieldSchema("name", DataType.VarChar) { MaxLength = 200 });
schema.Fields.Add(new FieldSchema("brand", DataType.VarChar) { MaxLength = 100 });
schema.Fields.Add(new FieldSchema("category", DataType.VarChar) { MaxLength = 100 });
schema.Fields.Add(new FieldSchema("color", DataType.VarChar) { MaxLength = 50 });
schema.Fields.Add(new FieldSchema("price", DataType.Double));
schema.Fields.Add(new FieldSchema("rating", DataType.Double));
schema.Fields.Add(new FieldSchema("in_stock", DataType.Bool));

await client.CreateCollectionAsync(new CreateCollectionReq
{
    CollectionName = collectionName,
    Schema = schema,
    Indexes = [ new IndexParam("embedding", null, IndexType.AutoIndex, MetricType.Cosine) ],
    // Make preceding writes visible to searches from this client.
    ConsistencyLevel = ConsistencyLevel.Session
});

var rows = new List<IDictionary<string, object?>>
{
    new Dictionary<string, object?> { ["id"] = 1L, ["embedding"] = new[] { 0.12f, 0.42f, 0.18f, 0.66f, 0.31f }, ["name"] = "Runner A1", ["brand"] = "Brand A", ["category"] = "running_shoes", ["color"] = "black", ["price"] = 129.99, ["rating"] = 4.7, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 2L, ["embedding"] = new[] { 0.10f, 0.39f, 0.20f, 0.61f, 0.29f }, ["name"] = "Trail A2", ["brand"] = "Brand A", ["category"] = "running_shoes", ["color"] = "blue", ["price"] = 139.99, ["rating"] = 4.6, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 3L, ["embedding"] = new[] { 0.14f, 0.44f, 0.19f, 0.68f, 0.33f }, ["name"] = "Runner B1", ["brand"] = "Brand B", ["category"] = "running_shoes", ["color"] = "white", ["price"] = 159.99, ["rating"] = 4.8, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 4L, ["embedding"] = new[] { 0.16f, 0.41f, 0.22f, 0.62f, 0.30f }, ["name"] = "Runner C1", ["brand"] = "Brand C", ["category"] = "running_shoes", ["color"] = "red", ["price"] = 119.99, ["rating"] = 4.4, ["in_stock"] = false },
    new Dictionary<string, object?> { ["id"] = 5L, ["embedding"] = new[] { 0.48f, 0.20f, 0.59f, 0.15f, 0.71f }, ["name"] = "Jacket A1", ["brand"] = "Brand A", ["category"] = "jackets", ["color"] = "black", ["price"] = 99.99, ["rating"] = 4.5, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 6L, ["embedding"] = new[] { 0.45f, 0.18f, 0.55f, 0.17f, 0.69f }, ["name"] = "Jacket B1", ["brand"] = "Brand B", ["category"] = "jackets", ["color"] = "blue", ["price"] = 89.99, ["rating"] = 4.3, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 7L, ["embedding"] = new[] { 0.09f, 0.38f, 0.17f, 0.60f, 0.27f }, ["name"] = "Runner A3", ["brand"] = "Brand A", ["category"] = "running_shoes", ["color"] = "black", ["price"] = 159.99, ["rating"] = 4.8, ["in_stock"] = true },
    new Dictionary<string, object?> { ["id"] = 8L, ["embedding"] = new[] { 0.13f, 0.43f, 0.21f, 0.65f, 0.32f }, ["name"] = "Runner A4", ["brand"] = "Brand A", ["category"] = "running_shoes", ["color"] = "black", ["price"] = 149.99, ["rating"] = 4.9, ["in_stock"] = true },
};

await client.InsertAsync(new InsertReq { CollectionName = collectionName, RowsData = rows });
await client.LoadCollectionAsync(new LoadCollectionReq { CollectionName = collectionName });

float[] queryVector = new[] { 0.11f, 0.40f, 0.19f, 0.64f, 0.30f };
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"
export COLLECTION_NAME="product_search_aggregation"
search() {
  curl --request POST \
    --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    --data "$1"
}
schema='{"autoID":false,"enableDynamicField":false,"fields":[{"fieldName":"id","dataType":"Int64","isPrimary":true},{"fieldName":"embedding","dataType":"FloatVector","elementTypeParams":{"dim":5}},{"fieldName":"name","dataType":"VarChar","elementTypeParams":{"max_length":200}},{"fieldName":"brand","dataType":"VarChar","elementTypeParams":{"max_length":100}},{"fieldName":"category","dataType":"VarChar","elementTypeParams":{"max_length":100}},{"fieldName":"color","dataType":"VarChar","elementTypeParams":{"max_length":50}},{"fieldName":"price","dataType":"Double"},{"fieldName":"rating","dataType":"Double"},{"fieldName":"in_stock","dataType":"Bool"}]}'
indexParams='[{"fieldName":"embedding","indexType":"AUTOINDEX","metricType":"COSINE"}]'
data='[{"id":1,"embedding":[0.12,0.42,0.18,0.66,0.31],"name":"Runner A1","brand":"Brand A","category":"running_shoes","color":"black","price":129.99,"rating":4.7,"in_stock":true},{"id":2,"embedding":[0.10,0.39,0.20,0.61,0.29],"name":"Trail A2","brand":"Brand A","category":"running_shoes","color":"blue","price":139.99,"rating":4.6,"in_stock":true},{"id":3,"embedding":[0.14,0.44,0.19,0.68,0.33],"name":"Runner B1","brand":"Brand B","category":"running_shoes","color":"white","price":159.99,"rating":4.8,"in_stock":true},{"id":4,"embedding":[0.16,0.41,0.22,0.62,0.30],"name":"Runner C1","brand":"Brand C","category":"running_shoes","color":"red","price":119.99,"rating":4.4,"in_stock":false},{"id":5,"embedding":[0.48,0.20,0.59,0.15,0.71],"name":"Jacket A1","brand":"Brand A","category":"jackets","color":"black","price":99.99,"rating":4.5,"in_stock":true},{"id":6,"embedding":[0.45,0.18,0.55,0.17,0.69],"name":"Jacket B1","brand":"Brand B","category":"jackets","color":"blue","price":89.99,"rating":4.3,"in_stock":true},{"id":7,"embedding":[0.09,0.38,0.17,0.60,0.27],"name":"Runner A3","brand":"Brand A","category":"running_shoes","color":"black","price":159.99,"rating":4.8,"in_stock":true},{"id":8,"embedding":[0.13,0.43,0.21,0.65,0.32],"name":"Runner A4","brand":"Brand A","category":"running_shoes","color":"black","price":149.99,"rating":4.9,"in_stock":true}]'
curl --request POST --url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/create" --header "Authorization: Bearer ${TOKEN}" --header "Content-Type: application/json" --data "{\"collectionName\":\"${COLLECTION_NAME}\",\"schema\":${schema},\"indexParams\":${indexParams}}"
curl --request POST --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/insert" --header "Authorization: Bearer ${TOKEN}" --header "Content-Type: application/json" --data "{\"collectionName\":\"${COLLECTION_NAME}\",\"data\":${data}}"
curl --request POST --url "${CLUSTER_ENDPOINT}/v2/vectordb/collections/load" --header "Authorization: Bearer ${TOKEN}" --header "Content-Type: application/json" --data "{\"collectionName\":\"${COLLECTION_NAME}\"}"
```

</TabItem>

</Tabs>

</details>

上記のセットアップでは、ベクトルインデックスと検索パラメーターの両方に `COSINE` を設定しています。そのため、以降の例では `{"_score": "desc"}` を使用して、コサイン類似度が高い順に並べます。`L2` などの距離メトリクスでは、`{"_score": "asc"}` を使用します。

### バケットを比較して並べ替える\{#compare-and-sort-buckets}

このパターンは、計算された統計を使用して取得したエンティティのグループを比較し、返されるバケットの順序を制御する必要がある場合に使用します。この例では、Zilliz Cloud は取得した商品を `brand` でグループ化し、各ブランドバケットの価格メトリクスを計算して、平均価格でバケットを並べ替えます。

フィールド値ごとに 1 つ以上のエンティティを返して結果の多様性を高めることだけが目的の場合は、代わりに [Grouping Search](./grouping-search) を使用してください。

次の設定では、最大 3 つのブランドバケットを作成し、各バケットのメトリクスを計算して、平均価格でバケットを並べ替えます：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
aggregation = SearchAggregation(
    # highlight-start
    # Form one bucket for each distinct brand value.
    fields=["brand"],
    # Return up to three buckets at this aggregation level.
    size=3,
    # Calculate named metrics for every selected bucket.
    metrics={
        "product_count": {"count": "*"},
        "avg_price": {"avg": "price"},
        "min_price": {"min": "price"},
    },
    # Sort buckets by average price, highest first.
    order=[
        {"avg_price": "desc"},
        # If average prices are equal, sort by bucket key in ascending order.
        {"_key": "asc"},
    ],
    # highlight-end
)
```

</TabItem>

<TabItem value='java'>

```java
SearchAggregation aggregation = SearchAggregation.builder()
        .fields(Collections.singletonList("brand"))
        .size(3)
        .addMetric("product_count", MetricSpec.builder().op(MetricOps.COUNT).fieldName("*").build())
        .addMetric("avg_price", MetricSpec.builder().op(MetricOps.AVG).fieldName("price").build())
        .addMetric("min_price", MetricSpec.builder().op(MetricOps.MIN).fieldName("price").build())
        .addOrder(OrderSpec.builder().key("avg_price").direction(AggDirection.DESC).build())
        .addOrder(OrderSpec.builder().key("_key").direction(AggDirection.ASC).build())
        .build();
```

</TabItem>

<TabItem value='go'>

```go
aggregation := milvusclient.NewSearchAggregation([]string{"brand"}, 3).
    WithMetric("product_count", "count", "*").
    WithMetric("avg_price", "avg", "price").
    WithMetric("min_price", "min", "price").
    WithOrder("avg_price", "desc").
    WithOrder("_key", "asc")
```

</TabItem>

<TabItem value='rust'>

```rust
let aggregation = SearchAggregation::new()
    .fields(["brand"])
    .size(3)
    .add_metric("product_count", MetricSpec::new().op(MetricOp::Count).field_name("*"))
    .add_metric("avg_price", MetricSpec::new().op(MetricOp::Avg).field_name("price"))
    .add_metric("min_price", MetricSpec::new().op(MetricOp::Min).field_name("price"))
    .add_order(OrderSpec::new().key("avg_price").direction(AggDirection::Desc))
    .add_order(OrderSpec::new().key("_key").direction(AggDirection::Asc));
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::SearchAggregationPtr aggregation = std::make_shared<milvus::SearchAggregation>();
aggregation->WithFields({"brand"}).
    WithSize(3).
    WithMetrics({
        {"product_count", milvus::AggregationMetric(milvus::AggregationMetricOp::COUNT, "*")},
        {"avg_price", milvus::AggregationMetric(milvus::AggregationMetricOp::AVG, "price")},
        {"min_price", milvus::AggregationMetric(milvus::AggregationMetricOp::MIN, "price")},
    }).
    WithOrders({
        milvus::AggregationOrder("avg_price", milvus::AggregationDirection::DESC),
        milvus::AggregationOrder("_key", milvus::AggregationDirection::ASC),
    });
```

</TabItem>

<TabItem value='javascript'>

```javascript
const aggregation = {
  fields: ['brand'],
  size: 3,
  metrics: {
    product_count: { op: 'count', field_name: '*' },
    avg_price: { op: 'avg', field_name: 'price' },
    min_price: { op: 'min', field_name: 'price' },
  },
  order: [
    { key: 'avg_price', direction: 'desc' },
    { key: '_key', direction: 'asc' },
  ],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Form one bucket for each distinct brand value.
var aggregation = new SearchAggregation
{
    Fields = { "brand" },   // Group by brand
    Size = 3,               // Return up to three buckets at this aggregation level
    Metrics =
    {
        ["product_count"] = new AggregationMetricSpec { Op = AggregationMetricOp.Count, FieldName = "*" },
        ["avg_price"] = new AggregationMetricSpec { Op = AggregationMetricOp.Avg, FieldName = "price" },
        ["min_price"] = new AggregationMetricSpec { Op = AggregationMetricOp.Min, FieldName = "price" }
    },
    Order =
    {
        // Sort buckets by average price, highest first
        new AggregationOrder { Key = "avg_price", Direction = AggregationDirection.Desc },
        // If average prices are equal, sort by bucket key in ascending order
        new AggregationOrder { Key = "_key", Direction = AggregationDirection.Asc }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
payload='{
  "collectionName": "product_search_aggregation",
  "data": [[0.11, 0.40, 0.19, 0.64, 0.30]],
  "annsField": "embedding", "limit": 10,
  "searchParams": {"metric_type": "COSINE", "params": {}},
  "searchAggregation": {
    "fields": ["brand"], "size": 3,
    "metrics": {"product_count": {"op": "count", "fieldName": "*"}, "avg_price": {"op": "avg", "fieldName": "price"}, "min_price": {"op": "min", "fieldName": "price"}},
    "order": [{"key": "avg_price", "direction": "desc"}, {"key": "_key", "direction": "asc"}]
  }
}'
search "$payload"
```

</TabItem>

</Tabs>

オブジェクトを `MilvusClient.search()` の `search_aggregation` パラメーターに渡します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
result = client.search(
    collection_name=collection_name,
    data=[query_vector],
    anns_field="embedding",
    search_params=search_params,
    output_fields=[
        "name",
        "brand",
        "category",
        "color",
        "price",
        "rating",
        "in_stock",
    ],
    # highlight-next-line
    search_aggregation=aggregation,
)
for bucket in result.agg_buckets[0]:
    print(bucket)
# Output:
# AggregationBucket(key=[{'field_name': 'brand', 'field_id': 103, 'value': 'Brand B'}], count=1, metrics={'min_price': 159.99, 'product_count': 1, 'avg_price': 159.99}, hits=0, sub_groups=0)
# AggregationBucket(key=[{'field_name': 'brand', 'field_id': 103, 'value': 'Brand A'}], count=1, metrics={'min_price': 129.99, 'product_count': 1, 'avg_price': 129.99}, hits=0, sub_groups=0)
# AggregationBucket(key=[{'field_name': 'brand', 'field_id': 103, 'value': 'Brand C'}], count=1, metrics={'min_price': 119.99, 'product_count': 1, 'avg_price': 119.99}, hits=0, sub_groups=0)
```

</TabItem>

<TabItem value='java'>

```java
SearchResp result = client.search(SearchReq.builder()
        .collectionName(collectionName)
        .data(Collections.singletonList(new FloatVec(queryVector)))
        .annsField("embedding")
        .limit(10)
        .searchParams(Collections.singletonMap("metric_type", "COSINE"))
        .outputFields(Arrays.asList("name", "brand", "category", "color", "price", "rating", "in_stock"))
        .searchAggregation(aggregation)
        .build());

List<AggregationBucket> buckets = result.getAggregationBuckets().get(0);
for (AggregationBucket bucket : buckets) {
    System.out.println(bucket);
}
// Output:
// AggregationBucket{key=[KeyEntry{fieldId=103, fieldName='brand', value=Brand B}], count=1, metrics={min_price=159.99, product_count=1, avg_price=159.99}, hits=[], subGroups=[]}
// AggregationBucket{key=[KeyEntry{fieldId=103, fieldName='brand', value=Brand A}], count=1, metrics={min_price=129.99, product_count=1, avg_price=129.99}, hits=[], subGroups=[]}
// AggregationBucket{key=[KeyEntry{fieldId=103, fieldName='brand', value=Brand C}], count=1, metrics={min_price=119.99, product_count=1, avg_price=119.99}, hits=[], subGroups=[]}
```

</TabItem>

<TabItem value='go'>

```go
resultSets, err := client.Search(context.Background(), milvusclient.NewSearchOption(
    collectionName,
    10,
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("embedding").
    WithSearchParam("metric_type", "COSINE").
    WithOutputFields("name", "brand", "category", "color", "price", "rating", "in_stock").
    WithSearchAggregation(aggregation))
if err != nil {
    log.Fatal(err)
}

buckets := resultSets[0].AggregationBuckets
for _, bucket := range buckets {
    fmt.Println(bucket)
}
// Output:
// {[{brand 103 Brand B}] 1 map[avg_price:159.99 min_price:159.99 product_count:1] [] []}
// {[{brand 103 Brand A}] 1 map[avg_price:129.99 min_price:129.99 product_count:1] [] []}
// {[{brand 103 Brand C}] 1 map[avg_price:119.99 min_price:119.99 product_count:1] [] []}
```

</TabItem>

<TabItem value='rust'>

```rust
let result = client.search(
    SearchRequest::builder()
        .collection_name("product_search_aggregation")
        .vector_field("embedding")
        .vectors(SearchVectors::Float(vec![vec![0.11f32, 0.40, 0.19, 0.64, 0.30]]))
        .limit(10)
        .output_fields(["name", "brand", "category", "color", "price", "rating", "in_stock"])
        .search_aggregation(aggregation)
        .build()?,
).await?;
println!("{:?}", result.results().get_agg_buckets());
// Output:
// [[AggregationBucket { key: [BucketKeyEntry { field_id: 103, field_name: "brand", value: String("Brand B") }], count: 1, metrics: {"avg_price": Double(159.99), "product_count": Int(1), "min_price": Double(159.99)}, hits: [], sub_groups: [] }, AggregationBucket { key: [BucketKeyEntry { field_id: 103, field_name: "brand", value: String("Brand A") }], count: 1, metrics: {"product_count": Int(1), "min_price": Double(129.99), "avg_price": Double(129.99)}, hits: [], sub_groups: [] }, AggregationBucket { key: [BucketKeyEntry { field_id: 103, field_name: "brand", value: String("Brand C") }], count: 1, metrics: {"product_count": Int(1), "avg_price": Double(119.99), "min_price": Double(119.99)}, hits: [], sub_groups: [] }]]
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::SearchResponse search_resp;
status = client->Search(milvus::SearchRequest()
                            .WithCollectionName("product_search_aggregation")
                            .WithAnnsField("embedding")
                            .WithLimit(10)
                            .WithOutputFields({"name", "brand", "category", "color", "price", "rating", "in_stock"})
                            .AddFloatVector({0.11f, 0.40f, 0.19f, 0.64f, 0.30f})
                            .WithSearchAggregation(aggregation),
                        search_resp);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
const auto& buckets = search_resp.AggregationBuckets()[0];
for (const auto& bucket : buckets) {
    std::cout << bucket.key[0].value.dump() << ": count=" << bucket.count
              << ", avg_price=" << bucket.metrics.at("avg_price").dump()
              << ", min_price=" << bucket.metrics.at("min_price").dump() << std::endl;
}
// Output:
// "Brand B": count=1, avg_price=159.99, min_price=159.99
// "Brand A": count=1, avg_price=129.99, min_price=129.99
// "Brand C": count=1, avg_price=119.99, min_price=119.99
```

</TabItem>

<TabItem value='javascript'>

```javascript
const result = await client.search({
  collection_name: collectionName,
  data: queryVector,
  anns_field: 'embedding',
  limit: 10,
  ...searchParams,
  output_fields: ['name', 'brand', 'category', 'color', 'price', 'rating', 'in_stock'],
  search_aggregation: aggregation,
});

const buckets = result.agg_buckets;
for (const bucket of buckets) {
  console.log(bucket.key[0].value, bucket.count, bucket.metrics);
}
// Output:
// Brand B 1 { min_price: 159.99, product_count: '1', avg_price: 159.99 }
// Brand A 1 { avg_price: 129.99, min_price: 129.99, product_count: '1' }
// Brand C 1 { product_count: '1', avg_price: 119.99, min_price: 119.99 }
```

</TabItem>

<TabItem value='csharp'>

```csharp
var result = await client.SearchAsync(new SearchReq
{
    CollectionName = collectionName,
    VectorFieldName = "embedding",
    Vectors = new[] { new ReadOnlyMemory<float>(queryVector) },
    Limit = 10,
    MetricType = MetricType.Cosine,
    Parameters = new SearchParameters
    {
        OutputFields = { "name", "brand", "category", "color", "price", "rating", "in_stock" }
    },
    SearchAggregation = aggregation
});

var buckets = result.AggregationBuckets?.FirstOrDefault();
foreach (var bucket in buckets)
{
    Console.WriteLine($"{bucket.Key[0].Value}: count={bucket.Count}, avg_price={bucket.Metrics["avg_price"]}, min_price={bucket.Metrics["min_price"]}");
}
// Output:
// Brand B: count=1, avg_price=159.99, min_price=159.99
// Brand A: count=1, avg_price=129.99, min_price=129.99
// Brand C: count=1, avg_price=119.99, min_price=119.99
```

</TabItem>

<TabItem value='bash'>

```bash
curl --request POST \
  --url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Content-Type: application/json" \
  --data '{
    "collectionName": "product_search_aggregation",
    "data": [[0.11, 0.40, 0.19, 0.64, 0.30]],
    "annsField": "embedding",
    "limit": 10,
    "outputFields": ["name", "brand", "category", "color", "price", "rating", "in_stock"],
    "searchParams": {"metric_type": "COSINE", "params": {}},
    "searchAggregation": {
      "fields": ["brand"], "size": 3,
      "metrics": {"product_count": {"op": "count", "fieldName": "*"}, "avg_price": {"op": "avg", "fieldName": "price"}, "min_price": {"op": "min", "fieldName": "price"}},
      "order": [{"key": "avg_price", "direction": "desc"}, {"key": "_key", "direction": "asc"}]
    }
  }'
# Output:
# {"aggTopks":[3],"code":0,"cost":0,"data":[{"buckets":[{"count":1,"hits":[],"key":[{"fieldId":103,"fieldName":"brand","value":"Brand B"}],"metrics":{"avg_price":159.99,"min_price":159.99,"product_count":1},"subGroups":[]},{"count":1,"hits":[],"key":[{"fieldId":103,"fieldName":"brand","value":"Brand A"}],"metrics":{"avg_price":129.99,"min_price":129.99,"product_count":1},"subGroups":[]},{"count":1,"hits":[],"key":[{"fieldId":103,"fieldName":"brand","value":"Brand C"}],"metrics":{"avg_price":119.99,"min_price":119.99,"product_count":1},"subGroups":[]}]}]}
```

</TabItem>

</Tabs>

`search_aggregation` が設定されている場合、PyMilvus は `result[0]` に通常のエンティティヒットを返しません。代わりに、`result.agg_buckets[0]` からバケットレスポンスを読み取ってください。`output_fields` パラメーターは、返される各 `AggregationHit.fields` マッピングに表示されるスカラーフィールドを制御します。Zilliz Cloud は、`output_fields` にリストされていないメトリクスソースフィールドと並べ替えフィールドを引き続き使用できます。

<details>

<summary>サンプルのバケット出力を表示する</summary>

以下のレスポンスは、上記のリクエストから取得し、読みやすくするために JSON としてシリアル化したものです。PyMilvus は JSON ではなく `AggregationBucket` オブジェクトを返し、各キーコンポーネントを `field_name`/`field_id`/`value` の辞書として公開します。どちらの場合も、`fields` にフィールドが1つしか含まれていない場合でも、`key` の値は常にキーコンポーネントの順序付きリストです。これにより、複合キーのフィールド順が保持されます。

```json
{
  "aggTopks": [
    3
  ],
  "code": 0,
  "cost": 0,
  "data": [
    {
      "buckets": [
        {
          "count": 1,
          "hits": [],
          "key": [
            {
              "fieldId": 103,
              "fieldName": "brand",
              "value": "Brand B"
            }
          ],
          "metrics": {
            "avg_price": 159.99,
            "min_price": 159.99,
            "product_count": 1
          },
          "subGroups": []
        },
        {
          "count": 1,
          "hits": [],
          "key": [
            {
              "fieldId": 103,
              "fieldName": "brand",
              "value": "Brand A"
            }
          ],
          "metrics": {
            "avg_price": 129.99,
            "min_price": 129.99,
            "product_count": 1
          },
          "subGroups": []
        },
        {
          "count": 1,
          "hits": [],
          "key": [
            {
              "fieldId": 103,
              "fieldName": "brand",
              "value": "Brand C"
            }
          ],
          "metrics": {
            "avg_price": 119.99,
            "min_price": 119.99,
            "product_count": 1
          },
          "subGroups": []
        }
      ]
    }
  ]
}
```

</details>

このガイドで使用する 1 つのクエリベクトルでは、返されたトップレベルのバケットを `result.agg_buckets[0]` から読み取ります。各バケットは、順序付けられたキーコンポーネント、保持候補の `count`、計算された `metrics`、代表的な `hits`、および `sub_groups` 内のネストされたバケットを公開します。

設定は次のように読み取ります：

| 設定 | 制御する内容 | この例 |
|---|---|---|
| `fields` | Zilliz Cloud がバケットキーを作成する方法 | 個別の `brand` 値ごとに 1 つのバケットを作成します。 |
| `size` | 返されるバケットの最大数 | 最大 3 つのブランドバケットを返します。 |
| `metrics` | 各バケットに対して計算される統計 | 商品数、平均価格、最小価格を計算します。 |
| `order` | Zilliz Cloud が返されたバケットを並べ替える方法 | 平均価格で並べ替え、次にバケットキーを使用して同順位を解決します。 |

`search_aggregation` が設定されている場合、Zilliz Cloud は `limit` を無視します。トップレベルのバケット数を制御するには、ルートの `SearchAggregation.size` 値を使用します。

これらの設定では、Zilliz Cloud は Brand B、Brand A、Brand C のバケットを `avg_price` の降順で返します。`_key` 条件は、バケットの平均価格が同じ場合にのみ適用されます。この設定では `top_hits` を定義していないため、すべてのバケットの `hits` リストは空になり、キーごとの候補数は `1` になります。したがって、表示される件数とメトリクスは、ブランドごとに保持された 1 つの候補を表します。アグリゲーションでキーごとにより広いメトリクス範囲が必要な場合は、より大きい `TopHits.size` を指定して `top_hits` を設定してください。

<details>

<summary>メトリクスと並べ替えの規則</summary>

`SearchAggregation.metrics` の各エントリは、ユーザー定義のエイリアスを `{operation: source}` にマッピングします：

| ソース | サポートされる操作 | 動作 |
|---|---|---|
| `JSON` 以外の非動的フィールド | `count` | ソースフィールドが `NULL` でない保持候補をカウントします。 |
| 整数または浮動小数点フィールド | `sum`, `avg`, `min`, `max` | null でない保持値に対して計算します。 |
| 文字列または `TIMESTAMPTZ` フィールド | `min`, `max` | null でない保持値の最小値または最大値を選択します。 |
| `"*"` | `count` | バケット内のすべての保持候補をカウントします。結果は `bucket.count` と一致します。 |
| `_score` | `sum`, `avg`, `min`, `max` | 保持候補の ANN 類似度または距離値を集計します。 |

`SearchAggregation.order` は次のキーを受け入れます：

| 並べ替えキー | 意味 |
|---|---|
| メトリクスエイリアス | `avg_price` など、同じアグリゲーションレベルで `metrics` 内で計算された値で並べ替えます。 |
| `_count` | 各バケット内の保持候補数で並べ替えます。 |
| `_key` | `_key` という名前のコレクションフィールドではなく、バケットキーで並べ替えます。 |

各 `order` エントリは、キーを `"asc"` または `"desc"` にマッピングします。Zilliz Cloud は複数のエントリを最初から最後まで評価します。`order` を省略した場合、Zilliz Cloud は保持候補セットで検出されたバケットの順序を維持します。

ベクトルの一致品質でバケットを並べ替えるには、まず `_score` からバケットレベルのメトリクスを計算し、次にそのメトリクスエイリアスを `order` で使用します。各バケットには複数のエンティティスコアを含めることができるため、`_score` をバケットの並べ替えキーとして直接使用することはできません。たとえば、`COSINE` または `IP` の場合は次のようになります：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
aggregation = SearchAggregation(
    fields=["brand"],
    size=3,
    metrics={"max_score": {"max": "_score"}},
    order=[{"max_score": "desc"}],
)
```

</TabItem>

<TabItem value='java'>

```java
SearchAggregation aggregation = SearchAggregation.builder()
        .fields(Collections.singletonList("brand"))
        .size(3)
        .addMetric("max_score", MetricSpec.builder().op(MetricOps.MAX).fieldName("_score").build())
        .addOrder(OrderSpec.builder().key("max_score").direction(AggDirection.DESC).build())
        .build();
```

</TabItem>

<TabItem value='go'>

```go
aggregation := milvusclient.NewSearchAggregation([]string{"brand"}, 3).
    WithMetric("max_score", "max", "_score").
    WithOrder("max_score", "desc")
```

</TabItem>

<TabItem value='rust'>

```rust
let aggregation = SearchAggregation::new()
    .fields(["brand"])
    .size(3)
    .add_metric("max_score", MetricSpec::new().op(MetricOp::Max).field_name("_score"))
    .add_order(OrderSpec::new().key("max_score").direction(AggDirection::Desc));
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::SearchAggregationPtr aggregation = std::make_shared<milvus::SearchAggregation>();
aggregation->WithFields({"brand"}).
    WithSize(3).
    WithMetrics({{"max_score", milvus::AggregationMetric(milvus::AggregationMetricOp::MAX, "_score")}}).
    WithOrders({milvus::AggregationOrder("max_score", milvus::AggregationDirection::DESC)});
```

</TabItem>

<TabItem value='javascript'>

```javascript
const aggregation = {
  fields: ['brand'],
  size: 3,
  metrics: { max_score: { op: 'max', field_name: '_score' } },
  order: [{ key: 'max_score', direction: 'desc' }],
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
var aggregation = new SearchAggregation
{
    Fields = { "brand" },
    Size = 3,
    Metrics =
    {
        ["max_score"] = new AggregationMetricSpec { Op = AggregationMetricOp.Max, FieldName = "_score" }
    },
    Order = { new AggregationOrder { Key = "max_score", Direction = AggregationDirection.Desc } }
};
```

</TabItem>

<TabItem value='bash'>

```bash
payload='{
  "collectionName": "product_search_aggregation",
  "data": [[0.11, 0.40, 0.19, 0.64, 0.30]], "annsField": "embedding", "limit": 10,
  "searchParams": {"metric_type": "COSINE", "params": {}},
  "searchAggregation": {"fields": ["brand"], "size": 3, "metrics": {"max_score": {"op": "max", "fieldName": "_score"}}, "order": [{"key": "max_score", "direction": "desc"}]}
}'
search "$payload"
```

</TabItem>

</Tabs>

`L2` の場合は、最小の `_score` 値を計算し、メトリクスエイリアスを昇順で並べ替えて、距離が最も小さいバケットが最初に来るようにします。

</details>

<details>

<summary>複合バケットキーを作成する</summary>

複合バケットキーを作成するには、同じリストに複数のフィールド名を渡します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
aggregation = SearchAggregation(
    # highlight-start
    # Combine brand and color to form a composite bucket key.
    fields=["brand", "color"],
    # highlight-end
    size=6,
)
```

</TabItem>

<TabItem value='java'>

```java
SearchAggregation aggregation = SearchAggregation.builder()
        .fields(Arrays.asList("brand", "color"))
        .size(6)
        .build();
```

</TabItem>

<TabItem value='go'>

```go
aggregation := milvusclient.NewSearchAggregation([]string{"brand", "color"}, 6)
```

</TabItem>

<TabItem value='rust'>

```rust
let aggregation = SearchAggregation::new()
    .fields(["brand", "color"])
    .size(6);
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::SearchAggregationPtr aggregation = std::make_shared<milvus::SearchAggregation>();
aggregation->WithFields({"brand", "color"}).WithSize(6);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const aggregation = {
  fields: ['brand', 'color'],
  size: 6,
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Combine brand and color to form a composite bucket key
var aggregation = new SearchAggregation
{
    Fields = { "brand", "color" },
    Size = 6
};
```

</TabItem>

<TabItem value='bash'>

```bash
payload='{
  "collectionName": "product_search_aggregation",
  "data": [[0.11, 0.40, 0.19, 0.64, 0.30]], "annsField": "embedding", "limit": 10,
  "searchParams": {"metric_type": "COSINE", "params": {}},
  "searchAggregation": {"fields": ["brand", "color"], "size": 6}
}'
search "$payload"
```

</TabItem>

</Tabs>

この設定では、`(Brand A, black)`、`(Brand A, blue)`、`(Brand B, white)` などのキーを生成できます。2 つのエンティティは、両方の値が一致する場合にのみ同じバケットを共有します。Zilliz Cloud はリストの順序を保持するため、`brand` が最初のキーコンポーネントで、`color` が 2 番目になります。`order` で `_key` を使用すると、Zilliz Cloud は複合キーコンポーネントを同じ順序で比較します。複数の文字列を 1 つのフラットリストで渡してください。ネストされたリストはサポートされません。

`size=6` は、このアグリゲーションレベルで返される複合バケットの最大数です。サンプルデータには 5つの異なるブランドと色の組み合わせが含まれているため、5つすべてを返すことができます。[返されるエントリ数の上限](#limits)では、このリクエストは `1 query vector × 6 buckets × 1 = 6` の設定済み結果エントリを加算します。

1つの `SearchAggregation.fields` リストに複数のフィールドを指定すると、そのアグリゲーションレベルで複合バケットキーが作成されます。親子のバケット階層を作成するには、[ネストされたアグリゲーション](#group-results-at-multiple-levels) を使用します。

</details>

以降の例では `aggregation` を再定義します。更新されたオブジェクトを同じ `search_aggregation` パラメーターに渡し、検索呼び出しを再実行してください。

### 各バケットから代表的な結果を表示する\{#show-representative-results-from-each-bucket}

アプリケーションで各バケットの実際の商品を表示する必要がある場合は、代表的なエンティティを含めます。この例では、Zilliz Cloud は各ブランドバケットから最大 2 つの商品を、評価、次にベクトルスコアの順で返します。

`TopHits` を次のように設定します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
aggregation = SearchAggregation(
    fields=["brand"],
    size=3,
    # highlight-start
    # Return and sort representative entities for each selected bucket.
    top_hits=TopHits(
        # Return up to two entities per bucket.
        size=2,
        # Apply sort criteria in list order.
        sort=[
            {"rating": "desc"},
            {"_score": "desc"},
        ],
    ),
    # highlight-end
)
```

</TabItem>

<TabItem value='java'>

```java
SearchAggregation aggregation = SearchAggregation.builder().fields(Collections.singletonList("brand")).size(3)
        .topHits(TopHitsSpec.builder().size(2)
                .addSort(SortSpec.builder().fieldName("rating").direction(AggDirection.DESC).build())
                .addSort(SortSpec.builder().fieldName("_score").direction(AggDirection.DESC).build()).build())
        .build();
```

</TabItem>

<TabItem value='go'>

```go
aggregation := milvusclient.NewSearchAggregation([]string{"brand"}, 3).
    WithTopHits(milvusclient.NewTopHits(2).
        WithSort("rating", "desc").
        WithSort("_score", "desc"))
```

</TabItem>

<TabItem value='rust'>

```rust
let aggregation = SearchAggregation::new()
    .fields(["brand"])
    .size(3)
    .top_hits(TopHitsSpec::new()
        .size(2)
        .add_sort(SortSpec::new().field_name("rating").direction(AggDirection::Desc))
        .add_sort(SortSpec::new().field_name("_score").direction(AggDirection::Desc)));
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::AggregationTopHitsPtr top_hits = std::make_shared<milvus::AggregationTopHits>();
top_hits->WithSize(2).
    WithSorts({
        milvus::AggregationSort("rating", milvus::AggregationDirection::DESC),
        milvus::AggregationSort("_score", milvus::AggregationDirection::DESC),
    });

milvus::SearchAggregationPtr aggregation = std::make_shared<milvus::SearchAggregation>();
aggregation->WithFields({"brand"}).WithSize(3).WithTopHits(top_hits);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const aggregation = {
  fields: ['brand'],
  size: 3,
  top_hits: {
    size: 2,
    sort: [
      { field_name: 'rating', direction: 'desc' },
      { field_name: '_score', direction: 'desc' },
    ],
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// Return and sort representative entities for each selected bucket
var aggregation = new SearchAggregation
{
    Fields = { "brand" },
    Size = 3,
    TopHits = new AggregationTopHits
    {
        // Return up to two entities per bucket
        Size = 2,
        // Apply sort criteria in list order
        Sort =
        {
            new AggregationSort { FieldName = "rating", Direction = AggregationDirection.Desc },
            new AggregationSort { FieldName = "_score", Direction = AggregationDirection.Desc }
        }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
payload='{
  "collectionName": "product_search_aggregation",
  "data": [[0.11, 0.40, 0.19, 0.64, 0.30]], "annsField": "embedding", "limit": 10,
  "searchParams": {"metric_type": "COSINE", "params": {}},
  "searchAggregation": {"fields": ["brand"], "size": 3, "topHits": {"size": 2, "sort": [{"fieldName": "rating", "direction": "desc"}, {"fieldName": "_score", "direction": "desc"}]}}
}'
search "$payload"
```

</TabItem>

</Tabs>

<details>

<summary>代表的なヒットを含むバケットを表示する</summary>

以下の Brand A バケットは、上記のリクエストから取得し、読みやすくするために JSON としてシリアル化したものです。REST レスポンスでは、各ヒットには、プライマリキーフィールドの名前（ここでは `id`）に対応するプライマリキー、`distance` としての類似度スコア、およびヒットオブジェクトにフラット化された要求済みの出力フィールドが含まれます。

```json
{
  "count": 2,
  "hits": [
    {
      "brand": "Brand A",
      "category": "running_shoes",
      "color": "black",
      "distance": 0.99976647,
      "id": 1,
      "in_stock": true,
      "name": "Runner A1",
      "price": 129.99,
      "rating": 4.7
    },
    {
      "brand": "Brand A",
      "category": "running_shoes",
      "color": "blue",
      "distance": 0.99970484,
      "id": 2,
      "in_stock": true,
      "name": "Trail A2",
      "price": 139.99,
      "rating": 4.6
    }
  ],
  "key": [
    {
      "fieldId": 103,
      "fieldName": "brand",
      "value": "Brand A"
    }
  ],
  "metrics": {},
  "subGroups": []
}
```

</details>

| パラメーター | 目的 |
|---|---|
| `top_hits` | 省略可能です。このアグリゲーションレベルの代表エンティティを設定します。省略した場合、`bucket.hits` は空になり、キーごとの候補数はデフォルトで 1 になります。 |
| `TopHits.size` | 選択した各バケットから最大 2 つの代表エンティティを返し、アグリゲーションツリー全体のキーごとの候補数を 2 に設定します。 |
| `TopHits.sort` | リストされた条件を使用して、各バケット内のエンティティを並べ替えます。 |

アプリケーションで代表エンティティが必要な場合、または件数とメトリクスにキーごとにより広い候補の範囲が必要な場合は、`top_hits` を設定します。`TopHits.size` を大きくすると、候補数と、[制限事項](#limits)で計算される最大返却エントリ数の両方が増加します。

`SearchAggregation.order` はバケットを並べ替え、`TopHits.sort` は各バケット内の保持エンティティを並べ替えます。並べ替え順は、`count` とメトリクス用に保持された候補を変更しません。`TopHits.sort` は、サポートされている比較可能なスカラーフィールド名と、ANN の類似度または距離を表す組み込みの `_score` フィールドを受け入れます。Zilliz Cloud は `sort` エントリを最初から最後まで評価します。この例では、商品を `rating` の高い順に並べ、2 つの評価が等しい場合にのみ `_score` を使用します。セットアップでは `COSINE` を使用しているため、`_score` の降順では類似度の高い商品が最初に配置されます。

`metrics` または `TopHits.sort` で使用されるフィールドは、`output_fields` に含める必要はありません。Zilliz Cloud はこれらのフィールドを内部的に取得しますが、`output_fields` に明示的にリストされたフィールドだけが、返される各ヒットの `fields` マッピングに含まれます。プライマリキーとベクトルスコアは、`AggregationHit.pk` と `AggregationHit.score` を通じて引き続き利用できます。

返される各 `AggregationHit` は、プライマリキーを `pk`、ベクトルスコアを `score`、要求された出力フィールドを `fields` で公開します。

### 複数のレベルで結果をグループ化する\{#group-results-at-multiple-levels}

あるレベルのバケットを別のレベルの内側に配置する必要がある場合は、ネストされたアグリゲーションを使用します。この例では、Zilliz Cloud は最初にカテゴリバケットを作成し、次に各カテゴリ内にブランドバケットを作成します。

子アグリゲーションは、親バケットに割り当てられたエンティティのみを受け取ります。`fields` は各アグリゲーションレベルのバケットキーを制御し、`sub_aggregation` は親子階層を作成します。

次の設定では、キー `(running_shoes)` を持つカテゴリバケットを作成します。その親バケット内で、子アグリゲーションは `(Brand A)`、`(Brand B)`、`(Brand C)` などのキーを持つ個別のブランドバケットを作成します。

```text
Parent bucket key:
(running_shoes)

Child bucket keys:
├── (Brand A)
├── (Brand B)
└── (Brand C)
```

各レベルは独立して複数のフィールドを使用できます。たとえば、子アグリゲーションで `fields=["brand", "color"]` を使用すると、`(Brand A, black)` などの複合子キーが作成されます。

次の設定はこの階層を実装します：

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
aggregation = SearchAggregation(
    fields=["category"],
    size=2,
    metrics={
        "product_count": {"count": "*"},
        "avg_price": {"avg": "price"},
    },
    order=[{"product_count": "desc"}],
    # highlight-start
    # For each category bucket, group only its entities by brand.
    sub_aggregation=SearchAggregation(
        fields=["brand"],
        size=3,
        metrics={
            "brand_count": {"count": "*"},
            "avg_rating": {"avg": "rating"},
        },
        order=[{"avg_rating": "desc"}],
        top_hits=TopHits(
            size=2,
            sort=[{"rating": "desc"}],
        ),
    ),
    # highlight-end
)
```

</TabItem>

<TabItem value='java'>

```java
SearchAggregation aggregation = SearchAggregation.builder().fields(Collections.singletonList("category")).size(2)
        .addMetric("product_count", MetricSpec.builder().op(MetricOps.COUNT).fieldName("*").build())
        .addMetric("avg_price", MetricSpec.builder().op(MetricOps.AVG).fieldName("price").build())
        .addOrder(OrderSpec.builder().key("product_count").direction(AggDirection.DESC).build())
        .subAggregation(SearchAggregation.builder().fields(Collections.singletonList("brand")).size(3)
                .addMetric("brand_count", MetricSpec.builder().op(MetricOps.COUNT).fieldName("*").build())
                .addMetric("avg_rating", MetricSpec.builder().op(MetricOps.AVG).fieldName("rating").build())
                .addOrder(OrderSpec.builder().key("avg_rating").direction(AggDirection.DESC).build())
                .topHits(TopHitsSpec.builder().size(2).addSort(SortSpec.builder().fieldName("rating").direction(AggDirection.DESC).build()).build()).build())
        .build();
```

</TabItem>

<TabItem value='go'>

```go
aggregation := milvusclient.NewSearchAggregation([]string{"category"}, 2).
    WithMetric("product_count", "count", "*").
    WithMetric("avg_price", "avg", "price").
    WithOrder("product_count", "desc").
    WithSubAggregation(milvusclient.NewSearchAggregation([]string{"brand"}, 3).
        WithMetric("brand_count", "count", "*").
        WithMetric("avg_rating", "avg", "rating").
        WithOrder("avg_rating", "desc").
        WithTopHits(milvusclient.NewTopHits(2).WithSort("rating", "desc")))
```

</TabItem>

<TabItem value='rust'>

```rust
let aggregation = SearchAggregation::new()
    .fields(["category"])
    .size(2)
    .add_metric("product_count", MetricSpec::new().op(MetricOp::Count).field_name("*"))
    .add_metric("avg_price", MetricSpec::new().op(MetricOp::Avg).field_name("price"))
    .add_order(OrderSpec::new().key("product_count").direction(AggDirection::Desc))
    .sub_aggregation(
        SearchAggregation::new()
            .fields(["brand"])
            .size(3)
            .add_metric("brand_count", MetricSpec::new().op(MetricOp::Count).field_name("*"))
            .add_metric("avg_rating", MetricSpec::new().op(MetricOp::Avg).field_name("rating"))
            .add_order(OrderSpec::new().key("avg_rating").direction(AggDirection::Desc))
            .top_hits(TopHitsSpec::new()
                .size(2)
                .add_sort(SortSpec::new().field_name("rating").direction(AggDirection::Desc))),
    );
```

</TabItem>

<TabItem value='c++'>

```cpp
milvus::SearchAggregationPtr sub = std::make_shared<milvus::SearchAggregation>();
sub->WithFields({"brand"}).
    WithSize(3).
    WithMetrics({
        {"brand_count", milvus::AggregationMetric(milvus::AggregationMetricOp::COUNT, "*")},
        {"avg_rating", milvus::AggregationMetric(milvus::AggregationMetricOp::AVG, "rating")},
    }).
    WithOrders({milvus::AggregationOrder("avg_rating", milvus::AggregationDirection::DESC)});

milvus::AggregationTopHitsPtr top_hits = std::make_shared<milvus::AggregationTopHits>();
top_hits->WithSize(2).WithSorts({milvus::AggregationSort("rating", milvus::AggregationDirection::DESC)});
sub->WithTopHits(top_hits);

milvus::SearchAggregationPtr aggregation = std::make_shared<milvus::SearchAggregation>();
aggregation->WithFields({"category"}).
    WithSize(2).
    WithMetrics({
        {"product_count", milvus::AggregationMetric(milvus::AggregationMetricOp::COUNT, "*")},
        {"avg_price", milvus::AggregationMetric(milvus::AggregationMetricOp::AVG, "price")},
    }).
    WithOrders({milvus::AggregationOrder("product_count", milvus::AggregationDirection::DESC)}).
    WithSubAggregation(sub);
```

</TabItem>

<TabItem value='javascript'>

```javascript
const aggregation = {
  fields: ['category'],
  size: 2,
  metrics: {
    product_count: { op: 'count', field_name: '*' },
    avg_price: { op: 'avg', field_name: 'price' },
  },
  order: [{ key: 'product_count', direction: 'desc' }],
  sub_aggregation: {
    fields: ['brand'],
    size: 3,
    metrics: {
      brand_count: { op: 'count', field_name: '*' },
      avg_rating: { op: 'avg', field_name: 'rating' },
    },
    order: [{ key: 'avg_rating', direction: 'desc' }],
    top_hits: {
      size: 2,
      sort: [{ field_name: 'rating', direction: 'desc' }],
    },
  },
};
```

</TabItem>

<TabItem value='csharp'>

```csharp
// For each category bucket, group only its entities by brand
var aggregation = new SearchAggregation
{
    Fields = { "category" },
    Size = 2,
    Metrics =
    {
        ["product_count"] = new AggregationMetricSpec { Op = AggregationMetricOp.Count, FieldName = "*" },
        ["avg_price"] = new AggregationMetricSpec { Op = AggregationMetricOp.Avg, FieldName = "price" }
    },
    Order = { new AggregationOrder { Key = "product_count", Direction = AggregationDirection.Desc } },
    SubAggregation = new SearchAggregation
    {
        Fields = { "brand" },
        Size = 3,
        Metrics =
        {
            ["brand_count"] = new AggregationMetricSpec { Op = AggregationMetricOp.Count, FieldName = "*" },
            ["avg_rating"] = new AggregationMetricSpec { Op = AggregationMetricOp.Avg, FieldName = "rating" }
        },
        Order = { new AggregationOrder { Key = "avg_rating", Direction = AggregationDirection.Desc } },
        TopHits = new AggregationTopHits { Size = 2, Sort = { new AggregationSort { FieldName = "rating", Direction = AggregationDirection.Desc } } }
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
payload='{
  "collectionName": "product_search_aggregation",
  "data": [[0.11, 0.40, 0.19, 0.64, 0.30]], "annsField": "embedding", "limit": 10,
  "searchParams": {"metric_type": "COSINE", "params": {}},
  "searchAggregation": {
    "fields": ["category"], "size": 2,
    "metrics": {"product_count": {"op": "count", "fieldName": "*"}, "avg_price": {"op": "avg", "fieldName": "price"}},
    "order": [{"key": "product_count", "direction": "desc"}],
    "subAggregation": {"fields": ["brand"], "size": 3, "metrics": {"brand_count": {"op": "count", "fieldName": "*"}, "avg_rating": {"op": "avg", "fieldName": "rating"}}, "order": [{"key": "avg_rating", "direction": "desc"}], "topHits": {"size": 2, "sort": [{"fieldName": "rating", "direction": "desc"}]}}
  }
}'
search "$payload"
```

</TabItem>

</Tabs>

<details>

<summary>ネストされたバケットの結果を表示する</summary>

次のシリアル化された抜粋は、`running_shoes` 親バケットとその Brand B 子バケットを示しています。簡潔にするため、Brand A と Brand C の子バケットは省略されています。

```json
{
  "count": 4,
  "hits": [],
  "key": [
    {
      "fieldId": 104,
      "fieldName": "category",
      "value": "running_shoes"
    }
  ],
  "metrics": {
    "avg_price": 137.49,
    "product_count": 4
  },
  "subGroups": [
    {
      "count": 1,
      "hits": [
        {
          "brand": "Brand B",
          "category": "running_shoes",
          "color": "white",
          "distance": 0.99945426,
          "id": 3,
          "in_stock": true,
          "name": "Runner B1",
          "price": 159.99,
          "rating": 4.8
        }
      ],
      "key": [
        {
          "fieldId": 103,
          "fieldName": "brand",
          "value": "Brand B"
        }
      ],
      "metrics": {
        "avg_rating": 4.8,
        "brand_count": 1
      },
      "subGroups": []
    }
  ]
}
```

</details>

表示される結果は、単一の複合バケットキー `(running_shoes, Brand B)` ではなく、バケットパス `(running_shoes) → (Brand B)` を表しています。

Zilliz Cloud はまず、`product_count` で並べ替えられた最大 2 つのカテゴリバケットを選択します。次に、選択した各カテゴリ内で `sub_aggregation` を独立して実行し、`avg_rating` で並べ替えられた最大 3 つのブランドバケットを返します。

上記の出力では：

- ルートの `running_shoes` バケットには、子の複合キー全体で 4 つの保持候補が含まれています。その `metrics` には、ルートレベルの `avg_price` と `product_count` の値が含まれています。
- ルートバケットの `sub_groups` リストには、子のブランドバケットが含まれています。表示されている Brand B バケットには、1 つの保持候補と、それ自体の `avg_rating` および `brand_count` の値が含まれています。
- ルートアグリゲーションで `top_hits` を設定していないため、ルートバケットの `hits` リストは空です。`sub_aggregation` で `top_hits` が設定されているため、Brand B の子には代表ヒットが含まれています。

## FAQ\{#faq}

### バケットの件数とメトリクスはどの程度正確ですか？\{#how-accurate-are-bucket-counts-and-metrics}

検索アグリゲーションは、保持された ANN 候補を要約します。コレクション全体のアグリゲーションは実行しません。

候補の保持には 2 つの近似段階があります。ANN 検索は関連するコレクションエンティティを省略する可能性があり、グループ化ステージは完全な複合キーごとに、最大の `TopHits.size` 個を上限として候補を保持します。どのレベルでも `top_hits` が設定されていない場合、このキーごとの上限は 1 です。

たとえば、コレクションに 5,000 個の Brand A 商品が含まれ、その多くがベクトルクエリに関連しているとします。アグリゲーションで `TopHits(size=4)` を使用する場合、Brand A バケットは完全な複合キーごとに最大 4 つの候補を保持できます。その `count` とメトリクスは、関連するすべての Brand A 商品や 5,000 個のコレクションエンティティすべてではなく、これらの保持候補を表します。

近似は、`order` がメトリクスエイリアスを使用する場合に最も重要になります。検索の再現率が変わるとメトリクス値が変わり、その結果、どのバケットが `SearchAggregation.size` 内に収まるかが変わる可能性があります。各子レベルは親バケットで利用可能なエンティティを操作するため、ネストされたアグリゲーションはこの影響を増幅させる可能性があります。

一致するすべてのエンティティに対する正確な統計が必要な場合は、検索アグリゲーションの代わりに正確なクエリアグリゲーションのワークフローを使用してください。

### 検索アグリゲーションと Grouping Search の違いは何ですか？\{#how-does-search-aggregation-differ-from-grouping-search}

アプリケーションの主要な結果形式に基づいて選択してください：

| 主なニーズ | 推奨 | 使用するレスポンス |
|---|---|---|
| グループ化フィールド内の値の繰り返しが少ない標準的なランク付きエンティティリストを返す | [Grouping Search](./grouping-search) | 各クエリベクトルのフラットな検索ヒット |
| キー、件数、メトリクス、並べ替え、代表ヒット、または子バケットを使用して、グループをバケットとして検査または比較する | 検索アグリゲーション | `result.agg_buckets` 内の `AggregationBucket` オブジェクト |

検索アグリゲーションで `top_hits` を設定している場合でも、その主要なレスポンスはバケットツリーのままです。アプリケーションがすでに通常の検索ヒットを処理しており、主に結果の多様性を求めている場合は、Grouping Search が引き続き役立ちます。

これらの API は相互に排他的です。同じリクエストで `search_aggregation` を `group_by_field` または `group_by_fields` と組み合わせると、PyMilvus は `ParamError` を発生させます。
