---
title: "コスト最適化 | Cloud"
slug: /cost-optimization
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データの規模とクエリ量が増加するにつれて、コスト管理が重要になります。このガイドでは、デプロイ方法の選択、インデックスのチューニング、エラスティックスケーリング、割引、請求分析という 5 つの側面から、Zilliz Cloud のコスト最適化戦略を体系的に説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cost-optimization
sidebar_label: "コスト最適化"
sidebar_position: 86
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cost-optimization/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# コスト最適化

データの規模とクエリ量が増加するにつれて、コスト管理が重要になります。このガイドでは、デプロイ方法の選択、インデックスのチューニング、エラスティックスケーリング、割引、請求分析という 5 つの側面から、Zilliz Cloud におけるコスト最適化戦略を体系的に説明します。

## 請求内容を把握する\{#understand-your-bill}

最適化を行う前に、コストがどこで発生しているかを特定します。Zilliz Cloud の料金は、次の 5 つのコンポーネントで構成されます。

| 項目 | 説明 | 最適化可能か |
| --- | --- | --- |
| [コンピュート（CU）](./dedicated-cluster-cost) | コンピュートユニットに基づく Dedicated クラスターの時間単位の課金です。 | 選択 + スケーリング |
| [Read/Write 操作](./serverless-cluster-cost) | Serverless クラスターにおける従量課金です。 | クエリの最適化 |
| [ストレージ](./storage-cost) | クラスターの状態に関係なく、データとバックアップを保存するストレージです。 | Build Level + データクリーンアップ |
| [データ転送](./data-transfer-cost) | イングレス、エグレス、およびリージョン間転送です。 | アーキテクチャ設計 |
| [監査ログ](./audit-log-cost) | 監査ログのためのリソース消費です。 | 必要に応じて有効化 |

ほとんどのユーザーにとって、コストの 70% 以上は **コンピュート** に由来し、ここが最適化の余地も最も大きい領域です。

[料金計算ツール](https://zilliz.com/pricing#calculator) を使用すると、ベクトルの次元数、データ量、QPS 要件に基づいて月額の見積もりを取得できます。実際のビジネス負荷がピーク容量のまま継続することはほとんどないため、実際のコストは見積もりより低くなるのが一般的です。

## 適切なデプロイ方法を選択する\{#choose-the-right-deployment-method}

適切なデプロイ方法の選択は、最も大きな影響を与える判断です。誤った方法を選ぶと、軽微な最適化では埋められないコストが発生する可能性があります。

### デプロイ方法の概要\{#deployment-methods-at-a-glance}

| 種類 | 料金の目安（768 次元） | 容量/CU | 検索 QPS | レイテンシ | ユースケース |
| --- | --- | --- | --- | --- | --- |
| Free | 0 | 5 GB、コレクション 5 件以下 | — | — | 学習、プロトタイピング |
| Serverless | RU 従量制 | 自動スケーリング | 自動 | 中 | 不安定なトラフィック、Dev/Test |
| Dedicated (Performance-optimized) | &#126;&#36;65/M ベクトル/mo | 2M/CU | 500–1,500 | 低（&lt;10ms p99） | レイテンシ重視の本番環境 |
| Dedicated (Capacity-optimized) | &#126;&#36;20/M ベクトル/mo | 8M/CU | 100–300 | 中 | 大規模、コスト重視 |
| Dedicated (Tiered-storage) | &#126;&#36;7/M ベクトル/mo | 40M/CU | 100–150（ホット） | 高め | 大規模データ、cold/hot 分割 |
| BYOC | カスタム | カスタム | カスタム | カスタム | コンプライアンス、クラウド割引 |

### 選択のデシジョンツリー\{#selection-decision-tree}

- **データが 100 万ベクトル未満、QPS が 50 未満ですか？**<br/>
  → **Serverless** を使用します。アイドル時のコストがゼロで、操作に対してのみ支払います。「将来」のトラフィックを見込んで Dedicated リソースをプロビジョニングしないでください。

- **データが 100 万～5,000 万ベクトルで、安定した低レイテンシが必要ですか？**<br/>
  → **Capacity-optimized** クラスターが最もコスト効率の高いソリューションです。performance-optimized オプションより 3 倍安価で、100 ミリ秒未満のレイテンシを提供するため、ほとんどの RAG およびレコメンデーションシナリオに十分です。**performance-optimized** クラスターは、極端な要件（例：&lt;10 ms p99 のリアルタイム検索）にのみ使用してください。

- **データが 5,000 万ベクトル超で、アクセス頻度が低いですか？**<br/>
  → **Tiered-storage** クラスターを使用します。capacity-optimized オプションより 3 倍安価で、きわめて大量のデータがあり、その一部だけが頻繁にクエリされるシナリオ（例：履歴ログ分析）に最適です。

- **コンプライアンス要件または既存のクラウド割引 (RI/SP) がありますか？**<br/>
  → **BYOC（Bring Your Own Cloud）** を使用します。クラスターは VPC 内で実行されるため、エンタープライズレベルのクラウド割引を活用でき、データ主権要件を満たせます。

### 推奨: capacity-optimized — ほとんどのシナリオに最適\{#recommendation-capacity-optimizedthe-best-fit-for-most-scenarios}

capacity-optimized クラスターは、単に「低速な」バージョンと誤解されることがよくあります。実際には、Zilliz Cloud で最もアーキテクチャ的に洗練された製品です。

従来のベクトルデータベースは、速度と引き換えにすべてのインデックスと生データをメモリに保持しますが、capacity-optimized クラスターは **階層型ストレージアーキテクチャ** を採用しています。

- **階層型ストレージ:** ベクトルインデックスは速度のためにメモリに保持し、スカラーデータと生ベクトルはインテリジェントキャッシュを備えた mmap を介してディスクにマッピングします。これにより、performance-optimized クラスターと比較して CU あたり 3 倍のデータ密度を実現できます。

- **DiskANN レベルの最適化:** IVF インデックスはディスクに優しいアクセス向けに調整され、NVMe SSD を使用してスループットを最大化し、10～50 ms のレイテンシを維持します。これはほとんどの AI アプリケーションにとって無視できる差です。

- **高いリソース利用率:** performance-optimized クラスターは 30% のヘッドルームを維持することがよくありますが、capacity-optimized クラスターは 90% 以上のデータ密度に達することができます。

**まとめ:** performance-optimized オプションはハードウェアで速度を買い、capacity-optimized オプションはテクノロジーで効率を買います。

### プロジェクトプラン: Standard、Enterprise、Business Critical の比較\{#project-plans-standard-vs-enterprise-vs-business-critical}

Zilliz Cloud では、機能とスケーリングの上限に影響するいくつかのプランを提供しています。

| 機能 | Standard | Enterprise | Business Critical |
| --- | --- | --- | --- |
| 最大 CU | 32 CU | 256 CU | 512 CU |
| レプリカ上限 | クエリ CU × レプリカ ≤ 32 | クエリ CU × レプリカ ≤ 256 | クエリ CU × レプリカ ≤ 512 |
| SLA | 0.999 | 0.9995 | 0.9999 |
| マルチ AZ | シングル AZ | オプション | デフォルトで有効 |
| RBAC | 基本 | カスタムロール + 監査 | フル + SOC2/HIPAA |
| BYOC | 非対応 | 対応 | 対応 |
| サポート | チケット | SA + Slack | 24/7 + 15 分応答 |

詳細は、[プランの詳細比較](./select-zilliz-cloud-service-plans) を参照してください。

**推奨:** まず **Standard** から始めます。より高い SLA、マルチ AZ、または大規模なスケールが必要になった場合にのみ **Enterprise** にアップグレードしてください。アップグレードはシームレスで、データ移行は不要です。

### よくある落とし穴\{#common-pitfalls}

1. **performance-optimized クラスターを既定として選ぶ:** 多くのユーザーは、PoC で使用した performance-optimized クラスターに基づいて予算を立てます。しかし、capacity-optimized は「ダウングレード」版ではなく、コスト効率のために専用に設計されたアーキテクチャです。performance-optimized クラスターのわずか 1/3 のコストで、ほとんどのシナリオに十分な QPS を提供します。

1. **Tiered-storage オプションの見落とし:** performance-optimized クラスターの 1/9 のコストで、tiered-storage クラスターは hot/cold アクセスパターンが明確なデータに最適です。データのごく一部だけが低レイテンシを必要とする場合、tiered-storage オプションはコストを 1 桁削減できます。

1. **小規模に Dedicated を使用する:** 小規模なデータセットや不安定なトラフィックには、Serverless（従量課金）の方が Dedicated よりはるかにコスト効率が高くなります。「エンタープライズ」らしさだけでリソースを過剰にプロビジョニングしないでください。

## インデックスとストレージの最適化\{#index-and-storage-optimization}

モードを選択したら、各 CU を最大限に活用できるようにパラメーターをチューニングします。

### インデックスのビルドレベル: 容量と再現率のバランス\{#index-build-level-capacity-vs-recall}

[`build_level`](./tune-index-build-level)[ パラメーター ](./tune-index-build-level)は、インデックスの精度とストレージ密度を制御します。極端な再現率を必要としないシナリオでは、この値を下げることで各 CU のストレージ容量を大幅に増やせます。

- **performance-optimized クラスター（768 次元、CU あたり）:**

    | ビルドレベル | 容量 | 増加率 | 再現率 | QPS |
    | --- | --- | --- | --- | --- |
    | Capacity-first (0) | 2.8M | 0.4 | 90–95% | &#126;2,850 |
    | Balanced (1) デフォルト | 2M | ベースライン | 91–97% | &#126;3,500 |
    | Precision-first (2) | &#126;1.33M | -0.33 | 92–98% | &#126;3,000 |

- **capacity-optimized クラスター（768 次元、CU あたり）:**

    | ビルドレベル | 容量 | 増加率 | 再現率 | QPS |
    | --- | --- | --- | --- | --- |
    | Capacity-first (0) | 11.2M | 0.4 | 89–97% | &#126;300 |
    | Balanced (1) デフォルト | 8M | ベースライン | 93–98% | &#126;350 |
    | Precision-first (2) | 4.8M | -0.4 | 94–98% | &#126;345 |

**ケーススタディ:** 16 CU の capacity-optimized クラスターは、Balanced ビルドレベルで約 1 億 2,800 万ベクトルを保持できます。Capacity-first ビルドレベルでは、約 1 億 7,920 万ベクトルを保持できます。あるいは、同じ 1 億 2,800 万ベクトルを 12 CU に収めることができ、CU コストを 25% 削減できます。

<Admonition type="info" title="Note">

`build_level` パラメーターは、一度設定すると変更できません。変更するには、インデックスを削除して再作成する必要があります。コレクションを作成する前に要件を評価することを推奨します。このパラメーターは、浮動小数点ベクトルタイプ（FLOAT_VECTOR、FLOAT16_VECTOR、BFLOAT16_VECTOR）のみをサポートします。

</Admonition>

### 検索レベル: パフォーマンスとコストのバランス\{#search-level-performance-vs-cost}

[`level`](./tune-recall-rate)[ パラメーター ](./tune-recall-rate)（1～10）は、検索精度を制御します。

- **レベル 1～3:** ほとんどのシナリオに最適です（再現率 90～95%）。

- <strong>レベル 4～7:</strong> 高精度シナリオ向けです。約 2～3 倍のレイテンシと引き換えに、95～98% の再現率を得られます。

- **レベル 8～10:** 医療や不正検出などリスクの高いシナリオ向けの極めて高い精度を実現しますが、レイテンシとコンピュートコストが大幅に増加します。

**推奨:** `enable_recall_calculation=true` を使用して再現率を測定し、ビジネス要件を満たす最も低いレベルを見つけてください。レベルを上げるたびに検索で消費されるコンピュートリソースが増加します。Serverless クラスターでは、これが読み取り vCU コストの増加に直接つながり、Dedicated クラスターでは、同じ CU 割り当てでサポートできる QPS が低下します。

### Mmap 構成: メモリとディスクのバランス\{#mmap-configuration-balancing-memory-and-disk}

[メモリマッピング（mmap）](./use-mmap) は、データをメモリからディスクにオフロードします。

| クラスタータイプ | デフォルトの MMAP ポリシー | 効果 |
| --- | --- | --- |
| Dedicated (Performance-optimized) | 生ベクトルデータのみが mmap を使用し、スカラーデータとすべてのインデックスはメモリに残ります。 | 低レイテンシを保証します。 |
| Dedicated (Capacity-optimized) | スカラーインデックスとすべての生データが mmap を使用し、ベクトルインデックスのみがメモリに残ります。 | 容量を最大化します。 |
| Free / Serverless | すべてのフィールドとインデックスが mmap を使用します。 | システムキャッシュに依存します。 |

**最適化の推奨事項:**

- performance-optimized クラスターでは、スカラーフィルタリングがボトルネックでない場合、スカラーフィールドで mmap を有効にして、ベクトルインデックス用のメモリを解放することを検討してください。

- capacity-optimized クラスターでは、デフォルトポリシーがすでにストレージ優先であるため、通常、追加のチューニングは不要です。

<Admonition type="info" title="Note">

mmap 設定を変更する前にコレクションをリリースし、変更後に再度ロードする必要があります。設定を誤ると、パフォーマンスの低下や OOM エラーが発生する可能性があります。まずテスト環境で検証してください。

</Admonition>

## クエリの最適化\{#query-optimization}

効率的なクエリは、Serverless ユーザーの読み取りユニット（RU）コストを削減し、Dedicated CU の QPS を向上させます。

### スカラーフィールドにインデックスを作成する\{#index-scalar-fields}

多くのユーザーは、[BITMAP](./bitmap-index-type) などのインデックスタイプを使用したスカラーインデックス作成を怠っています。スカラーインデックスがない場合、フィルタ（例：`category == "electronics"` や `timestamp > 1700000000`）は **コレクション全体のスキャン** を引き起こし、非常に高いコストがかかります。頻繁にフィルタリングされるスカラーフィールドにはインデックスを作成できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

index_params = client.prepare_index_params()

index_params.add_index(
    field_name="category",
    index_type="BITMAP",
    index_name="idx_category"
)

index_params.add_index(
    field_name="timestamp",
    index_type="BITMAP",
    index_name="idx_timestamp"
)

client.create_index(
    collection_name="my_collection",
    index_params=index_params
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Arrays;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import java.util.Collections;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

client.createIndex(CreateIndexReq.builder()
        .collectionName("my_collection")
        .indexParams(Arrays.asList(
                IndexParam.builder()
                        .fieldName("category")
                        .indexType(IndexParam.IndexType.BITMAP)
                        .indexName("idx_category")
                        .build(),
                IndexParam.builder()
                        .fieldName("timestamp")
                        .indexType(IndexParam.IndexType.BITMAP)
                        .indexName("idx_timestamp")
                        .build()))
        .build());
```

</TabItem>

<TabItem value='go'>

```go
import (
    "context"
    "log"
    "github.com/milvus-io/milvus/client/v3/index"
    "github.com/milvus-io/milvus/client/v3/milvusclient"
    "fmt"
    "github.com/milvus-io/milvus/client/v3/entity"
)

ctx := context.Background()

client, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
    Address: "YOUR_CLUSTER_ENDPOINT",
    APIKey:  "YOUR_CLUSTER_TOKEN",
})
if err != nil {
    log.Fatal("failed to connect to milvus server: ", err.Error())
}

_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "category", index.NewBitmapIndex()).WithIndexName("idx_category"))
if err != nil {
    log.Fatal("failed to create index: ", err.Error())
}

_, err = client.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "timestamp", index.NewBitmapIndex()).WithIndexName("idx_timestamp"))
if err != nil {
    log.Fatal("failed to create index: ", err.Error())
}
```

</TabItem>

<TabItem value='rust'>

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("my_collection")
            .index_param(
                IndexParam::new()
                    .field_name("category")
                    .index_type(IndexType::Bitmap)
                    .index_name("idx_category"),
            )
            .build()?,
    )
    .await?;

client
    .create_index(
        CreateIndexRequest::builder()
            .collection_name("my_collection")
            .index_param(
                IndexParam::new()
                    .field_name("timestamp")
                    .index_type(IndexType::Bitmap)
                    .index_name("idx_timestamp"),
            )
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
#include <iostream>
#include "milvus/MilvusClientV2.h"
#include <vector>

auto client = milvus::MilvusClientV2::Create();
auto status = client->Connect(milvus::ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreateIndex(milvus::CreateIndexRequest().WithCollectionName("my_collection")
        .AddIndex(milvus::IndexDesc("category", "idx_category", milvus::IndexType::BITMAP, milvus::MetricType::L2))
        .AddIndex(milvus::IndexDesc("timestamp", "idx_timestamp", milvus::IndexType::BITMAP, milvus::MetricType::L2)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";

const client = new MilvusClient({ address: "YOUR_CLUSTER_ENDPOINT", token: "YOUR_CLUSTER_TOKEN" });

await client.createIndex({
    collection_name: "my_collection",
    field_name: "category",
    index_type: "BITMAP",
    index_name: "idx_category",
});

await client.createIndex({
    collection_name: "my_collection",
    field_name: "timestamp",
    index_type: "BITMAP",
    index_name: "idx_timestamp",
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
using Milvus.Client.V2;
using Milvus.Client.V2.Requests.Index;
using Milvus.Client.V2.Types;
using Milvus.Client.V2.Requests.Dql;
using Milvus.Client.V2.Responses.Dql;

MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

await client.CreateIndexAsync(new CreateIndexReq
{
    CollectionName = "my_collection",
    Indexes =
    [
        new IndexParam("category", "idx_category", IndexType.Bitmap),
        new IndexParam("timestamp", "idx_timestamp", IndexType.Bitmap)
    ]
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/indexes/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "indexParams": [
        {
            "fieldName": "category",
            "indexName": "idx_category",
            "indexType": "BITMAP"
        },
        {
            "fieldName": "timestamp",
            "indexName": "idx_timestamp",
            "indexType": "BITMAP"
        }
    ]
}'
```

</TabItem>
</Tabs>

**最適化の推奨事項:**

- `filter` 式に含まれるすべてのスカラーフィールドにインデックスを作成します。Zilliz Cloud は適切なインデックスタイプ（文字列には転置インデックス、数値にはソート済みインデックスなど）を自動的に選択します。

- スカラーインデックスのメモリオーバーヘッドは最小限ですが、フィルタリング性能を桁違いに向上させ、テーブル全体のスキャンをインデックス検索に変えます。

- **重要:** 特に capacity-optimized クラスターでのフィルタ付きベクトル検索では、スカラーインデックスの有無が、クエリレイテンシがミリ秒単位か秒単位かを直接左右します。

### 適切な TopK を選択する\{#select-appropriate-topk}

[TopK](./single-vector-search) は、コンピュートとネットワークのオーバーヘッドに直接影響します。

| TopK | 相対レイテンシ | 相対 RU コスト（Serverless） | 一般的なユースケース |
| --- | --- | --- | --- |
| 1–10 | ベースライン | 1x | RAG（通常 3～5 個のコンテキストチャンク） |
| 10–50 | 1.2～1.5x | 1.5～2x | レコメンデーションシステム、検索結果ページ |
| 50–200 | 1.5～3x | 2～4x | 候補セットの生成、リランキングの入力 |
| 200–1000 | 3～10x | 4～10x | バッチ分析、クラスタリング |

- **RAG:** TopK 3～10 を使用します。コンテキストを増やしても LLM の品質が向上することはほとんどなく、トークンと RU を浪費します。

- **レコメンデーション:** リランキングモデルの上限（通常 20～50）を使用します。

- **大きな TopK:** 1 回のリクエストで大量の結果セットを返す代わりに、[ページネーション](./single-vector-search#use-limit-and-offset)（`offset` + `limit`）または[イテレーター](./with-iterators)を使用します。

### 出力フィールドを絞り込む\{#refine-output-fields}

デフォルトでは、以下に示すように、検索はすべてのスカラーフィールドを返します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
query_vector = [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]

results = client.search(
    collection_name="my_collection",
    data=[query_vector],
    anns_field="embedding",
    search_params={"metric_type": "COSINE"},
    limit=10
)
```

</TabItem>

<TabItem value='java'>

```java
FloatVec queryVector = new FloatVec(new float[]{0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f});

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(queryVector))
        .annsField("embedding")
        .metricType(IndexParam.MetricType.COSINE)
        .topK(10)
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
queryVector := []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592}

resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", // collectionName
    10,              // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("embedding").WithSearchParam("metric_type", "COSINE"))
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println(resultSets)
```

</TabItem>

<TabItem value='rust'>

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let results = client
    .search(
        SearchRequest::builder()
            .collection_name("my_collection")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]]))
            .metric_type(MetricType::Cosine)
            .limit(10)
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<float> queryVector = {0.35803764F, -0.60234958F, 0.18414013F, -0.26286206F, 0.90294385F};

auto searchRequest = milvus::SearchRequest()
                         .WithCollectionName("my_collection")
                         .WithAnnsField("embedding")
                         .WithLimit(10)
                         .WithMetricType(milvus::MetricType::COSINE)
                         .AddFloatVector(queryVector);

milvus::SearchResponse searchResponse;
status = client->Search(searchRequest, searchResponse);
if (!status.IsOk()) {
    std::cerr << "Failed to search: " << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const query_vector = [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592];

const results = await client.search({
    collection_name: "my_collection",
    data: query_vector,
    anns_field: "embedding",
    params: { metric_type: "COSINE" },
    limit: 10,
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

float[] queryVector = [0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f];

SearchResp results = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "embedding",
    Vectors = [queryVector],
    MetricType = MetricType.Cosine,
    Limit = 10
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]
    ],
    "annsField": "embedding",
    "searchParams": {"metricType": "COSINE"},
    "limit": 10
}'
```

</TabItem>
</Tabs>

ただし、すべてのクエリで大きなテキストフィールド（例：ドキュメント全体の内容）を返すと、レイテンシと RU コストが増加します。そのため、必要な出力フィールドのみを指定できます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
query_vector = [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]

results = client.search(
    collection_name="my_collection",
    data=[query_vector],
    anns_field="embedding",
    search_params={"metric_type": "COSINE"},
    limit=10,
    # Do not return large fields such as "content"
    output_fields=["id", "title", "category"]
)
```

</TabItem>

<TabItem value='java'>

```java
FloatVec queryVector = new FloatVec(new float[]{0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f});

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(queryVector))
        .annsField("embedding")
        .metricType(IndexParam.MetricType.COSINE)
        .topK(10)
        // Do not return "content" and other large fields
        .outputFields(Arrays.asList("id", "title", "category"))
        .build();

SearchResp searchResp = client.search(searchReq);
```

</TabItem>

<TabItem value='go'>

```go
queryVector := []float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592}

resultSets, err := client.Search(ctx, milvusclient.NewSearchOption(
    "my_collection", // collectionName
    10,              // limit
    []entity.Vector{entity.FloatVector(queryVector)},
).WithANNSField("embedding").WithSearchParam("metric_type", "COSINE").WithOutputFields("id", "title", "category")) // Do not return "content" and other large fields
if err != nil {
    fmt.Println(err.Error())
    // handle error
}

fmt.Println(resultSets)
```

</TabItem>

<TabItem value='rust'>

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let results = client
    .search(
        SearchRequest::builder()
            .collection_name("my_collection")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]]))
            .metric_type(MetricType::Cosine)
            .limit(10)
            .output_fields(["id", "title", "category"]) // Do not return "content" and other large fields
            .build()?,
    )
    .await?;
```

</TabItem>

<TabItem value='c++'>

```c++
std::vector<float> queryVector = {0.35803764F, -0.60234958F, 0.18414013F, -0.26286206F, 0.90294385F};

auto searchRequest = milvus::SearchRequest()
                         .WithCollectionName("my_collection")
                         .WithAnnsField("embedding")
                         .WithLimit(10)
                         .WithMetricType(milvus::MetricType::COSINE)
                         .WithOutputFields({"id", "title", "category"}) // Do not return "content" and other large fields
                         .AddFloatVector(queryVector);

milvus::SearchResponse searchResponse;
status = client->Search(searchRequest, searchResponse);
if (!status.IsOk()) {
    std::cerr << "Failed to search: " << status.Message() << std::endl;
}
```

</TabItem>

<TabItem value='javascript'>

```javascript
const query_vector = [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592];

const results = await client.search({
    collection_name: "my_collection",
    data: query_vector,
    anns_field: "embedding",
    params: { metric_type: "COSINE" },
    limit: 10,
    // Do not return "content" and other large fields
    output_fields: ["id", "title", "category"],
});
```

</TabItem>

<TabItem value='csharp'>

```csharp
MilvusClientV2 client = new(new ConnectConfig
{
    Uri = "YOUR_CLUSTER_ENDPOINT",
    Username = "root",
    Password = "Milvus"
});

float[] queryVector = [0.3580376395471989f, -0.6023495712049978f, 0.18414012509913835f, -0.26286205330961354f, 0.9029438446296592f];

SearchResp results = await client.SearchAsync(new SearchReq
{
    CollectionName = "my_collection",
    VectorFieldName = "embedding",
    Vectors = [queryVector],
    MetricType = MetricType.Cosine,
    Limit = 10,
    Parameters = new SearchParameters
    {
        // Do not return large fields such as "content"
        OutputFields = { "id", "title", "category" }
    }
});
```

</TabItem>

<TabItem value='bash'>

```bash
export CLUSTER_ENDPOINT="YOUR_CLUSTER_ENDPOINT"
export TOKEN="YOUR_CLUSTER_TOKEN"

curl --request POST \
--url "${CLUSTER_ENDPOINT}/v2/vectordb/entities/search" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
--header "Request-Timeout: 10" \
-d '{
    "collectionName": "my_collection",
    "data": [
        [0.3580376395471989, -0.6023495712049978, 0.18414012509913835, -0.26286205330961354, 0.9029438446296592]
    ],
    "annsField": "embedding",
    "searchParams": {"metricType": "COSINE"},
    "limit": 10,
    "outputFields": ["id", "title", "category"]
}'
```

</TabItem>
</Tabs>

詳細は、[出力フィールドの使用](./single-vector-search#use-output-fields) を参照してください。

**最適化の推奨事項:**

- `output_fields` を常に明示的に指定し、ビジネスロジックで必要なフィールドのみを返します。

- RAG シナリオでは、原文が必要な場合、まずベクトル検索で ID を取得し、次に ID を使って外部ストレージ（例：Redis、データベース）から元のコンテンツを取得することを検討してください。これによりベクトル検索を高速に保ちながら、外部ストレージではキャッシュの利点を活用できます。

- Serverless モードでは、返されるデータ量が読み取り vCU の課金に直接影響します。不要なフィールドを減らすことが、コストを削減する最も簡単な方法です。

### パーティションキーを活用する\{#utilize-partition-keys}

[パーティションキー](./use-partition-key) は、スカラー値に基づいてデータを自動的にパーティションに分散し、検索が無関係なデータをスキップできるようにします。

次の例は、コレクションの作成時にパーティションキーを指定する方法を示しています。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Go","value":"go"},{"label":"Rust","value":"rust"},{"label":"C++","value":"c++"},{"label":"NodeJS","value":"javascript"},{"label":"CSharp","value":"csharp"},{"label":"cURL","value":"bash"}]}>
<TabItem value='python'>

```python
schema = client.create_schema()

schema.add_field(field_name="id",
    datatype=DataType.INT64,
    is_primary=True)

schema.add_field(field_name="embedding",
    datatype=DataType.FLOAT_VECTOR,
    dim=5)

# Add the partition key
schema.add_field(
    field_name="tenant_id",
    datatype=DataType.VARCHAR,
    max_length=128,
    is_partition_key=True,
)
```

</TabItem>

<TabItem value='java'>

```java
// Create schema
CreateCollectionReq.CollectionSchema schema = client.createSchema();

schema.addField(AddFieldReq.builder()
        .fieldName("id")
        .dataType(DataType.Int64)
        .isPrimaryKey(true)
        .build());

schema.addField(AddFieldReq.builder()
        .fieldName("embedding")
        .dataType(DataType.FloatVector)
        .dimension(5)
        .build());

// Add the partition key
schema.addField(AddFieldReq.builder()
        .fieldName("tenant_id")
        .dataType(DataType.VarChar)
        .maxLength(128)
        .isPartitionKey(true)
        .build());
```

</TabItem>

<TabItem value='go'>

```go
schema := entity.NewSchema().WithDynamicFieldEnabled(false)
schema.WithField(entity.NewField().
    WithName("id").
    WithDataType(entity.FieldTypeInt64).
    WithIsPrimaryKey(true),
).WithField(entity.NewField().
    WithName("embedding").
    WithDataType(entity.FieldTypeFloatVector).
    WithDim(5),
).WithField(entity.NewField().
    WithName("tenant_id").
    WithDataType(entity.FieldTypeVarChar).
    WithIsPartitionKey(true).
    WithMaxLength(128),
)
```

</TabItem>

<TabItem value='rust'>

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(5),
    )
    .add_field(
        FieldSchema::new()
            .name("tenant_id")
            .data_type(DataType::VarChar)
            .max_length(128)
            .partition_key(true), // Add the partition key
    );
```

</TabItem>

<TabItem value='c++'>

```c++
milvus::CollectionSchemaPtr schema = std::make_shared<milvus::CollectionSchema>();
schema->AddField({"id", milvus::DataType::INT64, "", true, false});
schema->AddField(milvus::FieldSchema("embedding", milvus::DataType::FLOAT_VECTOR).WithDimension(5));
schema->AddField(milvus::FieldSchema("tenant_id", milvus::DataType::VARCHAR).WithPartitionKey(true).WithMaxLength(128));
```

</TabItem>

<TabItem value='javascript'>

```javascript
// Define fields
const fields = [
    {
        name: "id",
        data_type: DataType.Int64,
        is_primary_key: true,
    },
    {
        name: "embedding",
        data_type: DataType.FloatVector,
        dim: 5,
    },
    {
        name: "tenant_id",
        data_type: DataType.VarChar,
        max_length: 128,
        // Add the partition key
        is_partition_key: true,
    },
];
```

</TabItem>

<TabItem value='csharp'>

```csharp
CollectionSchema schema = new()
{
    Fields =
    {
        new FieldSchema("id", DataType.Int64, isPrimaryKey: true),
        new FieldSchema("embedding", DataType.FloatVector) { Dimension = 5 },
        // Add the partition key
        FieldSchema.CreateVarchar("tenant_id", 128, isPartitionKey: true)
    }
};
```

</TabItem>

<TabItem value='bash'>

```bash
export schema='{
    "autoId": false,
    "enabledDynamicField": false,
    "fields": [
        {
            "fieldName": "id",
            "dataType": "Int64",
            "isPrimary": true
        },
        {
            "fieldName": "embedding",
            "dataType": "FloatVector",
            "elementTypeParams": {
                "dim": "5"
            }
        },
        {
            "fieldName": "tenant_id",
            "dataType": "VarChar",
            "isPartitionKey": true,
            "elementTypeParams": {
                "max_length": 128
            }
        }
    ]
}'
```

</TabItem>
</Tabs>

**ユースケース:**

- **マルチテナント SaaS:** `tenant_id` をパーティションキーとして使用すると、各テナントのクエリが自分のデータパーティションのみをスキャンするようになり、QPS とレイテンシの両方が大幅に改善されます。

- **カテゴリフィルタリング:** `category` をパーティションキーとして使用すると、特定のカテゴリ内を検索するときにデータセット全体をスキャンする必要がなくなります。

**パフォーマンス向上:** データが均等に分散された 100 テナントを想定した場合、パーティションキーを使用すると、クエリごとのスキャン量が約 99% 削減されます。分散が不均等な場合でも、スキャン量は通常 50～90% 削減されます。

## エラスティックスケーリング\{#elastic-scaling}

Dedicated クラスターの最大のコストの落とし穴は、「ピーク負荷に合わせてプロビジョニングし、24 時間稼働させること」です。Zilliz Cloud は、このパターンを打破する 3 つのスケーリング戦略を提供しています。

### 自動スケーリング\{#auto-scaling}

CU の最小値と最大値を設定すると、システムはリアルタイムの負荷に基づいて自動的にスケーリングします。

- クエリ CU は、CU Capacity メトリクス（データ量に基づく）に基づいて自動的にスケーリングします。

- レプリカは、CU Computation メトリクス（QPS に基づく）に基づいて自動的にスケーリングします。

**一般的なシナリオ:** 日中のピーク時に 32 CU が必要だが、夜間は 8 CU しか必要としない E コマース検索サービスがあります。自動スケーリング構成で min=8、max=32 を設定すると、システムはオフピーク時間帯に自動的に 8 CU までスケールダウンします。1 日 10 時間のオフピーク時間があると仮定すると、月間のコンピュートコストを約 30～40% 削減できます。

詳細は、[自動スケーリング](./auto-scaling) を参照してください。

### スケジュールスケーリング\{#scheduled-scaling}

トラフィックパターンが予測可能なワークロードに適しています。Basic モード（シンプルなセレクター）と Advanced モード（Unix cron 式）をサポートします。

**一般的な構成:**

- 平日 9:00 に 32 CU までスケールアップし、22:00 に 8 CU までスケールダウンします。

- 週末は終日 8 CU を維持します。

- 月末のプロモーション期間に向けて事前にスケールします。

詳細は、[スケジュールスケーリング](./scheduled-scaling) を参照してください。

### 手動スケーリング\{#manual-scaling}

最も単純なオプションを見落とさないでください。ワークロードが静かな期間（例：プロジェクト間やオフシーズン）に入ったら、CU 構成を積極的に減らします。多くのユーザーは PoC 後にスケールダウンするのを忘れ、数週間から数か月にわたって不要な容量に支払い続けてしまいます。

詳細は、[手動スケーリング](./manual-scaling) を参照してください。

### スケーリングの制約\{#scaling-constraints}

- クエリ CU × レプリカ ≤ 10,240

- レプリカが 1 より大きい場合、クラスターを 12 CU 未満にスケールダウンできません。

- スケールダウンする場合、データ量は新しい CU 容量の 80% 未満である必要があります。

- 8 CU 未満ではクエリ CU のみを調整できます。8 CU 以上では、クエリ CU とレプリカを個別に調整できます。

**推奨:** 予測できないトラフィックには動的スケーリングを使用し、規則的なトラフィックパターンにはスケジュールスケーリングを使用します。2 つは組み合わせることができます。

## 追加のクレジットと割引を取得する\{#get-more-credits-and-discounts}

技術的な最適化に加えて、Zilliz のプロモーションプログラムを最大限に活用することも同じくらい重要です。

### クレジット\{#credits}

| チャネル | クレジット | 有効期間 | 注記 |
| --- | --- | --- | --- |
| 仕事用のメールアドレスでサインアップ | &#36;100 の無料トライアルクレジット | 30 日 | サインアップ時に支払い方法は不要です。 |
| 仕事用のメールアドレスでサインアップした後に支払い方法を追加 | 追加の &#36;100 クレジット | 1 年 | クレジットカードまたはマーケットプレースのサブスクリプションを追加します。支払い方法を追加すると、残りのサインアップクレジットの有効期間も 1 年に延長されます。 |
| Recycle Bin | 無料 | — | 削除されたデータは、Recycle Bin にある間は課金されません |

クレジットの獲得と有効期間の延長について詳しくは、[無料リソースで開始する](https://docs.zilliz.com/docs/register-with-zilliz-cloud#start-with-free-resources) を参照してください。

### Dedicated プログラム\{#dedicated-programs}

| プログラム | 対象者 | 申請方法 |
| --- | --- | --- |
| Zilliz AI Startup Program | 初期段階のスタートアップ | [公式ウェブサイト](https://zilliz.com/zilliz-for-startups) から申請すると、追加のクレジットと技術サポートを受けられます |
| AI Agent Program | AI Agent 開発者 | AI Agent アプリケーションを構築する開発者向けの専用クレジットです。近日提供予定です。 |

### エンタープライズ顧客\{#enterprise-customers}

- <strong>カスタム見積もりについては営業担当者に問い合わせる:</strong> エンタープライズ顧客は年間サブスクリプションを通じて割引を受けられます。具体的な料金については、[営業担当者に問い合わせる](https://zilliz.com/contact-sales) ことで確認できます。

- **Cloud Marketplace サブスクリプション:** [AWS](./subscribe-on-aws-marketplace)、[Google Cloud](./subscribe-on-gcp-marketplace)、[Azure](./subscribe-on-azure-marketplace) Marketplace を通じてサブスクリプションを契約すると、Zilliz Cloud の料金をクラウドの請求書にまとめ、既存のエンタープライズ割引を適用できます。

- **前払い:** [前払い](./advance-pay) でアカウントに入金します。差し引きの優先順位は、クレジット > 前払い > クラウドマーケットプレースのサブスクリプション/credit cards です。予算管理の要件がある組織に適しています。

## 使用状況ページを監視する\{#monitor-usage-page}

最適化は一度きりの取り組みではありません。Zilliz Cloud は多次元のコスト分析ツールを提供し、支出を継続的に追跡・最適化できるようにします。

### 可視化されたコスト分析\{#visualized-cost-analysis}

**Billing > Usage** ページでは、次の 5 つの側面から請求内容を分類できます：

| **ディメンション** | **目的** |
| --- | --- |
| プロジェクト | 異なるビジネスラインまたは部門間の使用状況を比較します。 |
| クラスター | どのクラスターが主要なコスト要因かを特定します。 |
| 期間 | 日単位の傾向を表示し、異常な変動を検出します。 |
| コストタイプ | 請求カテゴリ別に料金を分類します。 |
| クラウドリージョン | マルチリージョンデプロイにおけるリージョン間のコストを比較します。 |

複数のディメンションをフィルターとして組み合わせることができます。たとえば、過去 7 日間の特定プロジェクトの CU コストを選択すると、そのビジネスラインのコンピュートコストの傾向を正確に把握できます。

詳細は、[コストの分析](./analyze-cost) を参照してください。

### RESTful API\{#restful-api}

[Query Daily Usage](/reference/restful/query-daily-usage-v2) API は、最大 8 桁の小数精度で使用状況データを提供し、内部の FinOps ワークフローにプログラムから統合して、次のことを行えます：

- コストレポートを自動生成します。

- 内部の予算管理システムと統合します。

- カスタムのアラートルールを設定します。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "${BASE_URL}/v2/usage/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json" \
-d '{
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-02-01T00:00:00Z"
}'
```

### 使用状況アラート\{#usage-alerts}

[コストメトリクス](/docs/metrics-alerts-reference) を監視し、アラートしきい値を設定して異常な支出を早期に検出することを推奨します。特に次のシナリオでは重要です：

- 新しく起動したクラスターで、実際のコストが想定と一致していることを確認する場合

- 動的スケーリングを構成した後、スケーリングが正しく機能していることを確認する場合

- 新しいチームメンバーが不要なリソースを作成した可能性がある場合

## コスト最適化チェックリスト\{#cost-optimization-checklist}

直接実行できるチェックリストです：

**選択フェーズ**

**インデックス構成**

**クエリの最適化**

**運用フェーズ**

**請求の最適化**

## まとめ\{#summary}

Zilliz Cloud のコスト最適化は、単一のパラメーターをチューニングすることではなく、選択、構成、クエリ、運用、請求にまたがるシステム的な取り組みです。最も効果の高い最適化は次のとおりです：

1. **まず capacity-optimized クラスターを選択する** — これは「ダウングレード」ではありません。コスト効率のために特別に設計された階層型ストレージアーキテクチャであり、ユニットコストは performance-optimized クラスターの 1/3 で、本番ユースケースの 90% 以上をカバーします。

1. **クエリパターンを最適化する** — スカラーフィールドにインデックスを作成し、TopK を制御し、返されるフィールドを削減し、パーティションキーを使用します。これらのそれぞれがクエリあたりのコストを大幅に削減します。

1. **エラスティックスケーリングを使用する** — アイドルリソースへの支払いを停止し、30～40% を節約します。

1. **ビルドレベルをチューニングする** — 同じ CU で 40% 多くのデータを保存します。

適切に実施すれば、ほとんどのユーザーはビジネス要件を満たしながら、コストを妥当な範囲に十分収めることができ、Zilliz Cloud が提供するストレージ階層化、インデックス最適化、エラスティックスケジューリングの技術的利点を享受できます。
