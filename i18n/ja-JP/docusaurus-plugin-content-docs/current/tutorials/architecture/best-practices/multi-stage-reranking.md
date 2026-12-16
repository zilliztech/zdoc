---
title: "マルチステージ再ランキング | Cloud"
slug: /multi-stage-reranking
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ベクトル検索では、ベクトルの類似度に基づいて候補をランク付けします。アプリケーションでは、人気度や鮮度など、他の要素も考慮する必要がある場合があります。マルチステージ再ランキングを使用すると、候補結果がマージされる前と後など、検索プロセスの異なる時点で異なるランキングロジックを適用できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-multi-stage-reranking
sidebar_label: "マルチステージ再ランキング"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/multi-stage-reranking/source.md"

---

import Admonition from '@theme/Admonition';

# マルチステージ再ランキング

ベクトル検索では、ベクトルの類似度に基づいて候補をランク付けします。アプリケーションでは、人気度や鮮度など、他の要素も考慮する必要がある場合があります。マルチステージ再ランキングを使用すると、候補結果がマージされる前と後など、検索プロセスの異なる時点で異なるランキングロジックを適用できます。

Zilliz Cloud では、Function Chains を使用してこのロジックを構成します。通常のベクトル検索では、1 つのリクエストで L0、L1、L2 の各ステージに最大 1 つのチェーンを使用できます。このガイドでは、各ステージについて説明し、3 つすべてを使用するニュース検索の例を順に解説します。

## マルチステージ再ランキングの仕組み\{#how-multi-stage-reranking-works}

Zilliz Cloud は、コレクションデータをセグメントに分割し、Query Node 上で検索します。各 Query Node は、自身のセグメントの結果をマージします。次に、Zilliz Cloud は、検索に参加する Query Node の結果をマージします。再ランキングステージは、このプロセス内の異なる時点で実行されます：

| ステージ | 実行されるタイミング | 処理する候補 |
| --- | --- | --- |
| `L0_RERANK` | 各 Query Node で、そのセグメントの結果がマージされる前に実行されます。 | 一度に 1 つのセグメントの結果を処理します。 |
| `L1_RERANK` | 各 Query Node で、そのセグメントの結果がマージされた後に実行されます。 | その Query Node のローカルマージで保持された候補を処理します。 |
| `L2_RERANK` | Proxy で、分散結果がマージされた後に実行されます。 | L2 に到達したグローバルマージ済み候補を処理します。 |

次の図は、検索中に Zilliz Cloud がセグメント、Query Node、グローバルの各レベルで再ランキングを適用する方法を示しています。

![CaOFwu1n5hPN3fbbC7zcDCJPnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/CaOFwu1n5hPN3fbbC7zcDCJPnDe.png)

たとえば、ニュース検索では、L0 で類似度と人気度を組み合わせ、L1 で鮮度を組み込み、L2 でグローバル結果を並べ替えることができます。各ステージには独自のチェーンがあります。以下の例では、このパイプラインに従います。

<Admonition type="info" title="Note">

後続のステージでは、以前の取得、マージ、または制限によって破棄された候補を復元できません。L2 モデルは、L2 に到達した候補のみを評価します。

</Admonition>

## Function Chain の操作\{#function-chain-operations}

マルチステージ再ランキングを実装するには、Function Chain を使用して、使用する各再ランキングステージの処理ロジックを定義します。各チェーンには、候補またはその値を処理する操作が順番に並んでいます。同じ検索リクエスト内の異なるステージで、異なる操作を構成できます。

<table>
   <tr>
     <th><p>操作</p></th>
     <th><p>説明</p></th>
     <th><p>例</p></th>
     <th><p>使用可能なステージとガイダンス</p></th>
   </tr>
   <tr>
     <td><p><code>map</code></p></td>
     <td><p>式を使用して各候補の値を計算し、結果を出力列に書き込みます。</p><p>式には次のものがあります：</p><ul><li><p><code>num_combine</code>：数値を結合します</p></li><li><p><code>decay</code>：減衰スコアを計算します</p></li><li><p><code>round_decimal</code>：値を丸めます</p></li><li><p><code>rerank_model</code>：モデルを使用してテキストをスコアリングします（L2 のみ）</p></li><li><p><code>xgboost</code>：XGBoost モデルを使用して特徴量をスコアリングします。</p></li></ul></td>
     <td><p><code>num_combine</code> を使用して現在のスコアと人気度を結合し、その結果を <code>&#36;score</code> に書き込みます。</p></td>
     <td><p>L0、L1、L2。式の可用性はステージによって異なります。たとえば、<code>rerank_model</code> は L2 でのみサポートされています。</p><p>L0 はシグナルを初期の候補選択に影響させるために、L1 は Query Node がセグメント結果をマージした後に、L2 は分散マージ後に使用します。</p></td>
   </tr>
   <tr>
     <td><p><code>sort</code></p></td>
     <td><p>指定した列で候補を並べ替えます。</p></td>
     <td><p>候補を <code>&#36;score</code> の降順で並べ替えます。</p></td>
     <td><p>L1 または L2。</p><p>L2 は、グローバルマージ済みの候補を並べ替えるために使用します。L1 では、<code>sort</code> の後に <code>limit</code> を続けて、候補をローカルで選択できます。L1 チェーンの後、マージのために結果は <code>&#36;score</code> の降順および <code>&#36;id</code> の昇順で並べられます。そのため、別の列での単独の並べ替えでは、最終的な結果の順序は決まりません。</p></td>
   </tr>
   <tr>
     <td><p><code>limit</code></p></td>
     <td><p>指定した数の候補を保持し、必要に応じてオフセットをスキップします。</p></td>
     <td><p>並べ替え後に上位 10 件の候補を保持します。</p></td>
     <td><p>L1 または L2。</p><p>L2 は、グローバルな結果セットを絞り込むために使用します。L1 では、各 Query Node で候補が個別に制限され、値を低く設定しすぎると再現率が低下する可能性があります。</p></td>
   </tr>
   <tr>
     <td><p><code>merge</code></p></td>
     <td><p>ハイブリッド検索で複数の検索リクエストの結果を結合します。</p></td>
     <td><p>RRF を使用して密ベクトル検索と疎ベクトル検索の結果を結合します。</p></td>
     <td><p>ハイブリッド検索のトップレベルの L2 チェーン。</p><p>このチェーンの最初の操作である必要があります。通常の単一ベクトル検索では使用されません。</p></td>
   </tr>
</table>

## 例：ニュース記事を再ランキングする\{#example-rerank-news-articles}

この例では、Function Chain を使用して、ニュース検索アプリケーションのマルチステージ再ランキングを実装します。各ステージに 1 つのチェーンを構成します：

- L0 は ANN スコアと人気度を結合します。

- L1 は鮮度を結果のスコアに組み込みます。

- L2 はグローバルマージ済みの候補を並べ替え、制限します。

### 事前準備\{#before-you-start}

この機能を使用する前に、Zilliz Cloud クラスターが Milvus 3.0.x（パブリックプレビュー）にアップグレードされていることを確認してください。

### コレクションを作成する\{#create-a-collection}

VARCHAR の主キー、タイトル、2 次元ベクトルフィールド、数値型の人気度フィールドと鮮度フィールドを持つ `articles` コレクションを作成します。ベクトルフィールドには、内積（IP）メトリクスを使用してインデックスを作成します。

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT")

schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field(field_name="id", datatype=DataType.VARCHAR, is_primary=True, max_length=10)
schema.add_field(field_name="title", datatype=DataType.VARCHAR, max_length=200)
schema.add_field(field_name="embedding", datatype=DataType.FLOAT_VECTOR, dim=2)
schema.add_field(field_name="popularity", datatype=DataType.FLOAT)
schema.add_field(field_name="freshness", datatype=DataType.FLOAT)

index_params = client.prepare_index_params()
index_params.add_index(field_name="embedding", index_type="FLAT", metric_type="IP")

client.create_collection(
    collection_name="articles", schema=schema, index_params=index_params,
)
```

### サンプルデータを挿入する\{#insert-sample-data}

15 件のニュース記事を挿入します。各レコードには、タイトル、2 次元の埋め込み、人気度スコア、鮮度スコアが含まれます。次の表は、この例全体で使用するデータを示しています。

| ID | タイトル | 埋め込み | 人気度 | 鮮度 |
| --- | --- | --- | --- | --- |
| A | 太陽光発電の蓄電 | [1.80, 3.60] | 0.20 | 0.20 |
| B | 再生可能エネルギーのブレークスルー | [1.60, 3.20] | 0.80 | 0.90 |
| C | 風力エネルギーへの投資 | [1.40, 2.80] | 0.90 | 0.30 |
| D | バッテリー技術の最新情報 | [1.70, 3.40] | 0.40 | 0.70 |
| E | クリーンエネルギー政策 | [1.30, 2.60] | 0.95 | 0.85 |
| F | 太陽光発電所の拡大 | [1.50, 3.00] | 0.30 | 0.60 |
| G | 系統用蓄電の研究 | [1.20, 2.40] | 0.70 | 0.95 |
| H | エネルギー市場の見通し | [1.90, 3.80] | 0.10 | 0.40 |
| I | 風力タービンのイノベーション | [1.10, 2.20] | 0.85 | 0.65 |
| J | 水素エネルギーの進展 | [1.44, 2.88] | 0.60 | 0.75 |
| K | 新型太陽電池 | [1.76, 3.52] | 0.90 | 0.90 |
| L | 洋上風力プロジェクト | [1.64, 3.28] | 0.50 | 0.40 |
| M | エネルギー貯蔵への資金提供 | [1.36, 2.72] | 0.65 | 0.55 |
| N | 石炭火力発電所の廃止 | [1.00, 2.00] | 0.20 | 0.10 |
| O | 地域の電力需要 | [1.56, 3.12] | 0.20 | 0.15 |

サンプルレコードを挿入し、コレクションをロードします：

```python
data = [
    {"id": "A", "title": "Solar power storage", "embedding": [1.80, 3.60], "popularity": 0.20, "freshness": 0.20},
    {"id": "B", "title": "Renewable energy breakthroughs", "embedding": [1.60, 3.20], "popularity": 0.80, "freshness": 0.90},
    {"id": "C", "title": "Wind energy investment", "embedding": [1.40, 2.80], "popularity": 0.90, "freshness": 0.30},
    {"id": "D", "title": "Battery technology update", "embedding": [1.70, 3.40], "popularity": 0.40, "freshness": 0.70},
    {"id": "E", "title": "Clean energy policy", "embedding": [1.30, 2.60], "popularity": 0.95, "freshness": 0.85},
    {"id": "F", "title": "Solar farms expand", "embedding": [1.50, 3.00], "popularity": 0.30, "freshness": 0.60},
    {"id": "G", "title": "Grid storage research", "embedding": [1.20, 2.40], "popularity": 0.70, "freshness": 0.95},
    {"id": "H", "title": "Energy market outlook", "embedding": [1.90, 3.80], "popularity": 0.10, "freshness": 0.40},
    {"id": "I", "title": "Wind turbine innovation", "embedding": [1.10, 2.20], "popularity": 0.85, "freshness": 0.65},
    {"id": "J", "title": "Hydrogen energy advances", "embedding": [1.44, 2.88], "popularity": 0.60, "freshness": 0.75},
    {"id": "K", "title": "New solar battery", "embedding": [1.76, 3.52], "popularity": 0.90, "freshness": 0.90},
    {"id": "L", "title": "Offshore wind project", "embedding": [1.64, 3.28], "popularity": 0.50, "freshness": 0.40},
    {"id": "M", "title": "Energy storage funding", "embedding": [1.36, 2.72], "popularity": 0.65, "freshness": 0.55},
    {"id": "N", "title": "Coal plant retirement", "embedding": [1.00, 2.00], "popularity": 0.20, "freshness": 0.10},
    {"id": "O", "title": "Regional power demand", "embedding": [1.56, 3.12], "popularity": 0.20, "freshness": 0.15},
]

client.insert(collection_name="articles", data=data)
client.flush(collection_name="articles")
client.load_collection(collection_name="articles")
```

### Function Chain を構成する\{#configure-function-chains}

L0 と L1 では、各チェーンが `num_combine` 式を指定した `map` を使用して重み付きスコアを計算し、`$score` に書き込みます。L0 は ANN スコアと人気度を結合し、L1 はその結果のスコアと鮮度を結合します。候補がマージされた後、L2 チェーンは現在のスコアで候補を並べ替え、最大 10 件の結果を保持します。

スコアを結合する前に、ベクトル類似度スコアを含む各入力の範囲と分布を検討してください。重みが意図した効果を発揮するように、必要に応じて入力を正規化します。この例では、人気度と鮮度の値は 0 から 1 の範囲ですが、IP スコアは必ずしもその範囲に制限されません。

```python
from pymilvus.function_chain import FunctionChain, FunctionChainStage, col, fn

l0 = (
    FunctionChain(FunctionChainStage.L0_RERANK, name="popularity")
    .map("$score", fn.num_combine(
        col("$score"), col("popularity"),
        mode="weighted", weights=[0.8, 0.2],
    ))
)

l1 = (
    FunctionChain(FunctionChainStage.L1_RERANK, name="freshness")
    .map("$score", fn.num_combine(
        col("$score"), col("freshness"),
        mode="weighted", weights=[0.8, 0.2],
    ))
)

l2 = (
    FunctionChain(FunctionChainStage.L2_RERANK, name="final_order")
    .sort("$score", desc=True, tie_break_col="$id")
    .limit(10)
)
```

### ベクトル検索を実行する\{#run-vector-search}

クエリベクトルを使用して `embedding` フィールドを検索し、3 つのチェーンを適用します：

```python
query_vector = [0.1, 0.2]
results = client.search(
    collection_name="articles",
    data=[query_vector],
    anns_field="embedding",
    search_params={"metric_type": "IP"},
    limit=100,
    output_fields=["title", "popularity", "freshness"],
    function_chains=[l0, l1, l2],
)
print(results)
```

Zilliz Cloud は、L0 → L1 → L2 のステージ順にチェーンを実行します。通常の検索リクエストでは、各ステージに最大 1 つのチェーンを設定できます。複数の操作が必要な場合は、そのチェーン内に配置します。この例では、L0 と L1 がスコアを書き換えます。L2 は候補を並べ替えて制限しますが、新しいスコアは計算しません。

### 結果を理解する\{#understand-the-results}

次の順を追った説明では、クエリベクトル `[0.1, 0.2]` を使用して、15 件の記事が再ランキングの各ステージを通過する過程を追跡します。

以下の表は、セグメントと Query Node にまたがる記事の 1 つの配置例を示しています。実際のセグメント配置と中間候補はデプロイと検索によって異なります。コードを実行しても、同じ配置や中間結果が保証されるわけではありません。

ベクトル値は IP 計算を例示しています。各レコードについて、`[0.1, 0.2]` とのドット積が以下に示す ANN スコアになります。Query Node 1 はセグメント 1 と 2 を検索し、Query Node 2 はセグメント 3 と 4 を検索します。

#### 1. 初期セグメント候補\{#1-initial-segment-candidates}

<table>
   <tr>
     <th><p><strong>Query Node / セグメント</strong></p></th>
     <th><p><strong>セグメント内の順位</strong></p></th>
     <th><p><strong>記事 ID</strong></p></th>
     <th><p><strong>ANN スコア（IP）</strong></p></th>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / セグメント 1</p></td>
     <td><p>1</p></td>
     <td><p>A</p></td>
     <td><p><strong>0.90</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>D</p></td>
     <td><p><strong>0.85</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>B</p></td>
     <td><p><strong>0.80</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>C</p></td>
     <td><p><strong>0.70</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / セグメント 2</p></td>
     <td><p>1</p></td>
     <td><p>H</p></td>
     <td><p><strong>0.95</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>F</p></td>
     <td><p><strong>0.75</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>E</p></td>
     <td><p><strong>0.65</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>G</p></td>
     <td><p><strong>0.60</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 2 / セグメント 3</p></td>
     <td><p>1</p></td>
     <td><p>K</p></td>
     <td><p><strong>0.88</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>L</p></td>
     <td><p><strong>0.82</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>J</p></td>
     <td><p><strong>0.72</strong></p></td>
   </tr>
   <tr>
     <td><p>4</p></td>
     <td><p>I</p></td>
     <td><p><strong>0.55</strong></p></td>
   </tr>
   <tr>
     <td rowspan="3"><p>Query Node 2 / セグメント 4</p></td>
     <td><p>1</p></td>
     <td><p>O</p></td>
     <td><p><strong>0.78</strong></p></td>
   </tr>
   <tr>
     <td><p>2</p></td>
     <td><p>M</p></td>
     <td><p><strong>0.68</strong></p></td>
   </tr>
   <tr>
     <td><p>3</p></td>
     <td><p>N</p></td>
     <td><p><strong>0.50</strong></p></td>
   </tr>
</table>

各 ANN スコアは、クエリベクトルと記事の埋め込みの内積です。たとえば、記事 A のスコアは `0.1 × 1.80 + 0.2 × 3.60 = 0.90` です。記事 H は初期 ANN スコアが最も高くなります。

#### 2. L0：類似度と人気度を結合する\{#2-l0-combine-similarity-and-popularity}

L0 は各セグメントで個別に実行されます。各候補について、`$score` を `0.8 × ANN score + 0.2 × popularity` で上書きします。次の表は、比較のために候補をセグメントごとにまとめ、L0 スコアの降順で表示しています。L0 チェーンは `map` を使用し、`sort` を明示的に呼び出しません。

<table>
   <tr>
     <th><p><strong>Query Node / セグメント</strong></p></th>
     <th><p><strong>記事 ID</strong></p></th>
     <th><p><strong>ANN スコア</strong></p></th>
     <th><p><strong>人気度</strong></p></th>
     <th><p><strong>L0 スコア</strong></p></th>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / セグメント 1</p></td>
     <td><p>B</p></td>
     <td><p>0.80</p></td>
     <td><p>0.80</p></td>
     <td><p><strong>0.800</strong></p></td>
   </tr>
   <tr>
     <td><p>A</p></td>
     <td><p>0.90</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.760</strong></p></td>
   </tr>
   <tr>
     <td><p>D</p></td>
     <td><p>0.85</p></td>
     <td><p>0.40</p></td>
     <td><p><strong>0.760</strong></p></td>
   </tr>
   <tr>
     <td><p>C</p></td>
     <td><p>0.70</p></td>
     <td><p>0.90</p></td>
     <td><p><strong>0.740</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 1 / セグメント 2</p></td>
     <td><p>H</p></td>
     <td><p>0.95</p></td>
     <td><p>0.10</p></td>
     <td><p><strong>0.780</strong></p></td>
   </tr>
   <tr>
     <td><p>E</p></td>
     <td><p>0.65</p></td>
     <td><p>0.95</p></td>
     <td><p><strong>0.710</strong></p></td>
   </tr>
   <tr>
     <td><p>F</p></td>
     <td><p>0.75</p></td>
     <td><p>0.30</p></td>
     <td><p><strong>0.660</strong></p></td>
   </tr>
   <tr>
     <td><p>G</p></td>
     <td><p>0.60</p></td>
     <td><p>0.70</p></td>
     <td><p><strong>0.620</strong></p></td>
   </tr>
   <tr>
     <td rowspan="4"><p>Query Node 2 / セグメント 3</p></td>
     <td><p>K</p></td>
     <td><p>0.88</p></td>
     <td><p>0.90</p></td>
     <td><p><strong>0.884</strong></p></td>
   </tr>
   <tr>
     <td><p>L</p></td>
     <td><p>0.82</p></td>
     <td><p>0.50</p></td>
     <td><p><strong>0.756</strong></p></td>
   </tr>
   <tr>
     <td><p>J</p></td>
     <td><p>0.72</p></td>
     <td><p>0.60</p></td>
     <td><p><strong>0.696</strong></p></td>
   </tr>
   <tr>
     <td><p>I</p></td>
     <td><p>0.55</p></td>
     <td><p>0.85</p></td>
     <td><p><strong>0.610</strong></p></td>
   </tr>
   <tr>
     <td rowspan="3"><p>Query Node 2 / セグメント 4</p></td>
     <td><p>M</p></td>
     <td><p>0.68</p></td>
     <td><p>0.65</p></td>
     <td><p><strong>0.674</strong></p></td>
   </tr>
   <tr>
     <td><p>O</p></td>
     <td><p>0.78</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.664</strong></p></td>
   </tr>
   <tr>
     <td><p>N</p></td>
     <td><p>0.50</p></td>
     <td><p>0.20</p></td>
     <td><p><strong>0.440</strong></p></td>
   </tr>
</table>

たとえば、セグメント 1 では、人気度が組み込まれた後、記事 B が A と D より上位に移動します。B の L0 スコアは 0.800 で、A と D の 0.760 と比較されます。

各 Query Node は、自身のセグメントの候補をマージします。この順を追った説明では、15 件の候補すべてが L1 に進みます。

#### 3. L1：鮮度を組み込む\{#3-l1-incorporate-freshness}

L1 は、各 Query Node で保持された候補に対して実行されます。現在の `$score` を読み取り、`0.8 × L0 score + 0.2 × freshness` で上書きします。表では比較のために候補を Query Node ごとにまとめ、各グループを L1 スコアの降順で表示しています。この L1 チェーンは `map` を使用し、`sort` を明示的に呼び出しません。

<table>
   <tr>
     <th><p>Query Node</p></th>
     <th><p>記事 ID</p></th>
     <th><p>L0 スコア</p></th>
     <th><p>鮮度</p></th>
     <th><p>L1 スコア</p></th>
   </tr>
   <tr>
     <td rowspan="8"><p>Query Node 1</p></td>
     <td><p>B</p></td>
     <td><p>0.800</p></td>
     <td><p>0.90</p></td>
     <td><p>0.820</p></td>
   </tr>
   <tr>
     <td><p>D</p></td>
     <td><p>0.760</p></td>
     <td><p>0.70</p></td>
     <td><p>0.748</p></td>
   </tr>
   <tr>
     <td><p>E</p></td>
     <td><p>0.710</p></td>
     <td><p>0.85</p></td>
     <td><p>0.738</p></td>
   </tr>
   <tr>
     <td><p>H</p></td>
     <td><p>0.780</p></td>
     <td><p>0.40</p></td>
     <td><p>0.704</p></td>
   </tr>
   <tr>
     <td><p>G</p></td>
     <td><p>0.620</p></td>
     <td><p>0.95</p></td>
     <td><p>0.686</p></td>
   </tr>
   <tr>
     <td><p>C</p></td>
     <td><p>0.740</p></td>
     <td><p>0.30</p></td>
     <td><p>0.652</p></td>
   </tr>
   <tr>
     <td><p>A</p></td>
     <td><p>0.760</p></td>
     <td><p>0.20</p></td>
     <td><p>0.648</p></td>
   </tr>
   <tr>
     <td><p>F</p></td>
     <td><p>0.660</p></td>
     <td><p>0.60</p></td>
     <td><p>0.648</p></td>
   </tr>
   <tr>
     <td rowspan="7"><p>Query Node 2</p></td>
     <td><p>K</p></td>
     <td><p>0.884</p></td>
     <td><p>0.90</p></td>
     <td><p>0.887</p></td>
   </tr>
   <tr>
     <td><p>J</p></td>
     <td><p>0.696</p></td>
     <td><p>0.75</p></td>
     <td><p>0.707</p></td>
   </tr>
   <tr>
     <td><p>L</p></td>
     <td><p>0.756</p></td>
     <td><p>0.40</p></td>
     <td><p>0.685</p></td>
   </tr>
   <tr>
     <td><p>M</p></td>
     <td><p>0.674</p></td>
     <td><p>0.55</p></td>
     <td><p>0.649</p></td>
   </tr>
   <tr>
     <td><p>I</p></td>
     <td><p>0.610</p></td>
     <td><p>0.65</p></td>
     <td><p>0.618</p></td>
   </tr>
   <tr>
     <td><p>O</p></td>
     <td><p>0.664</p></td>
     <td><p>0.15</p></td>
     <td><p>0.561</p></td>
   </tr>
   <tr>
     <td><p>N</p></td>
     <td><p>0.440</p></td>
     <td><p>0.10</p></td>
     <td><p>0.372</p></td>
   </tr>
</table>

たとえば、Query Node 1 では、鮮度が組み込まれた後、記事 E が H より上位に移動します。E のスコアは 0.710 から 0.738 に上昇し、H のスコアは 0.780 から 0.704 に変化します。

Zilliz Cloud は Query Node の結果をマージし、この順を追った説明では 15 件の候補すべてが L2 に到達します。

#### 4. L2：グローバル候補を並べ替えて制限する\{#4-l2-sort-and-limit-global-candidates}

L2 は、15 件の候補を現在のスコアの降順で並べ替え、同点の場合は主キーを使用して順位を決定し、上位 10 件を保持します。表は完全なランキングを示していますが、返されるのは 1～10 位のみです。

##### L2 制限前の候補ランキング\{#candidates-ranked-before-the-l2-limit}

次の計算済みランキングは、L2 制限が適用される前の候補を示しています。「返されない」とマークされた 5 件の候補は、検索レスポンスに含まれません。

| 制限前の順位 | 記事 ID | タイトル | スコア | 結果 |
| --- | --- | --- | --- | --- |
| 1 | K | 新型太陽電池 | 0.887 | 返される |
| 2 | B | 再生可能エネルギーのブレークスルー | 0.820 | 返される |
| 3 | D | バッテリー技術の最新情報 | 0.748 | 返される |
| 4 | E | クリーンエネルギー政策 | 0.738 | 返される |
| 5 | J | 水素エネルギーの進展 | 0.707 | 返される |
| 6 | H | エネルギー市場の見通し | 0.704 | 返される |
| 7 | G | 系統用蓄電の研究 | 0.686 | 返される |
| 8 | L | 洋上風力プロジェクト | 0.685 | 返される |
| 9 | C | 風力エネルギーへの投資 | 0.652 | 返される |
| 10 | M | エネルギー貯蔵への資金提供 | 0.649 | 返される |
| 11 | A | 太陽光発電の蓄電 | 0.648 | 返されない |
| 12 | F | 太陽光発電所の拡大 | 0.648 | 返されない |
| 13 | I | 風力タービンのイノベーション | 0.618 | 返されない |
| 14 | O | 地域の電力需要 | 0.561 | 返されない |
| 15 | N | 石炭火力発電所の廃止 | 0.372 | 返されない |

##### 返された検索結果\{#returned-search-results}

`limit(10)` の後、レスポンスには上位 10 件の候補が含まれます。次の値はサンプルデータから計算され、小数点以下 3 桁に丸められています。

| 順位 | 記事 ID | タイトル | スコア |
| --- | --- | --- | --- |
| 1 | K | 新型太陽電池 | 0.887 |
| 2 | B | 再生可能エネルギーのブレークスルー | 0.820 |
| 3 | D | バッテリー技術の最新情報 | 0.748 |
| 4 | E | クリーンエネルギー政策 | 0.738 |
| 5 | J | 水素エネルギーの進展 | 0.707 |
| 6 | H | エネルギー市場の見通し | 0.704 |
| 7 | G | 系統用蓄電の研究 | 0.686 |
| 8 | L | 洋上風力プロジェクト | 0.685 |
| 9 | C | 風力エネルギーへの投資 | 0.652 |
| 10 | M | エネルギー貯蔵への資金提供 | 0.649 |

人気度と鮮度が組み込まれた後、記事 K は 1 位になりますが、記事 H は初期 ANN スコアが最も高かった記事です。L2 の `limit(10)` は上位 10 件の候補を保持し、残りの 5 件は返されません。スコアは小数点以下 3 桁に丸められています。実際の並べ替えスコアが等しい場合、チェーンは主キーを使用して順位を決定します。

`$score` はチェーンが使用する現在のスコアであり、各 `map("$score", ...)` はその値を置き換えます。表に示す中間値は説明のために推測されたもので、`print(results)` はステージごとのこれらの表ではなく、最終的な検索レスポンスを出力します。

## 制限を使用して候補数を制御する\{#control-candidate-counts-with-limits}

L2 Function Chain を使用するベクトル検索では、チェーンの `limit` 操作を使用して、そのチェーンで保持する結果の最大数を設定します。操作に到達する候補が少ない場合は、返される結果も少なくなります。

検索リクエストの `limit` は検索結果のウィンドウを制御し、再ランキングに使用できる候補に影響します。L2 の制限では、取得されなかった候補や L2 より前に削除された候補を返すことはできません。

特定のスコアに基づいて上位の候補を保持する場合は、`limit` の前に `sort` を使用します。制限は候補を現在の順序のまま保持し、ランク付けは行いません。

L1 チェーンの `limit` は、グローバルマージ前に各 Query Node に個別に適用されます。値を低く設定しすぎると、最終結果では上位になるはずの候補が破棄される可能性があります。アプリケーションの再現率とレイテンシの要件に基づいて候補の制限を選択し、検索タイプに応じた動作を検証してください。

## 次のステップ\{#next-steps}

グローバルマージ済みの候補をモデルで改善するには、[Model Ranker Overview](https://milvus.io/docs/model-ranker-overview.md) を参照してください。`$score` に書き込まれたモデルスコアは現在のスコアを置き換えます。ランキングロジックで両方のスコアが必要な場合は、明示的に結合してください。

## 制限と考慮事項\{#limits-and-considerations}

- **候補の品質：** 以前のスコアリングと絞り込みは、後続のステージに到達できる候補に影響します。関連性とエンドツーエンドのレイテンシを併せてベンチマークしてください。

- **互換性：** 通常の Python 検索では、`function_chains` と従来の `ranker` パラメーターは相互に排他的です。ハイブリッド検索では、配置と融合のワークフローが異なります。使用しているバージョンのリファレンスを確認してください。

- **Search Iterator：** Function Chains は Search Iterator と併用できません。

- **並べ替え：** Function Chains は `order_by` と併用できません。

- <strong>検索集約：</strong>`L1_RERANK` は `search_aggregation` と併用できません。

- **システム列：**`$score` は唯一の書き込み可能なシステム列です。`$id` などの他のシステム列には書き込みできません。
