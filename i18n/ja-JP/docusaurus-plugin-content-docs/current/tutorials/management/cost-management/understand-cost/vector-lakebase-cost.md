---
title: "ベクトル Lakebase のコスト | Cloud"
slug: /vector-lakebase-cost
sidebar_label: "ベクトル Lakebase のコスト"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud の ベクトル Lakebase は従量課金モデルを採用しています。ワークロードで消費されたクエリコンピュートとインデックス構築コンピュートに対して課金されます。 | Cloud"
type: origin
token: O1qjwpv0Ri9afmkSUwWcU2aTn5f
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# ベクトル Lakebase のコスト

Zilliz Cloud の ベクトル Lakebase は従量課金モデルを採用しています。ワークロードで消費されたクエリコンピュートとインデックス構築コンピュートに対して課金されます。

ベクトル Lakebase の総コストは、次のコンポーネントの合計です。

- クエリ CU コスト

- インデックス構築 CU コスト

## クエリ CU コスト\{#query-cu-cost}

クエリ CU コストは、コンピュートクラスターによって消費されるコンピュートリソースを測定します。

### コストの計算\{#cost-calculation}

```plaintext
Query CU Cost = Query CU Unit Price × Number of Query CU × Active Runtime
```

- **クエリ CU 単価**: クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud 料金ガイド](https://zilliz.com/pricing/pricing-guide)を参照してください。

- **クエリ CU 数**: コンピュートクラスター用に構成されているクエリ CU の数です。

- **アクティブ実行時間**: コンピュートクラスターのコンピュートリソースが使用されている場合の課金対象の実行時間です。

    - ベクトル Lakebase が **Running** ステータスになると、課金が開始されます。

    - ベクトル Lakebase が非アクティブ状態により自動的にサスペンドされると（**Suspending** または **Suspended** ステータス）、課金が停止します。

    - 最小課金単位は **1 分**です。1 分未満の使用量は 1 分として課金されます。

## インデックス構築 CU コスト\{#indexing-cu-cost}

インデックス構築 CU コストは、ベクトル Lakebase の[マネージドコレクション](./manage-collections-sdks)と[外部コレクション](./create-external-collection)の両方でデータのインデックスを構築するときに消費されるコンピュートリソースを測定します。

### インデックス構築 CU コストの発生源\{#sources-of-indexing-cu-cost}

次のシナリオでは、インデックス構築 CU コストが発生します。

- マネージドコレクションと外部コレクションの両方のデータに対する初回の `CreateIndex` ビルド

- `Refresh` によってトリガーされる増分インデックスビルド

### コストの計算\{#cost-calculation}

```plaintext
Indexing CU Cost = Indexing CU Unit Price × Number of Indexing CU x Time
```

- **インデックス構築 CU 単価**: クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud 料金ガイド](https://zilliz.com/pricing/pricing-guide)を参照してください。

- **インデックス構築 CU 数**: システムが最適な数のインデックス構築 CU を自動的に割り当てます。使用するインデックス構築 CU 数は指定できません。

- **時間**: インデックス構築ジョブの完了にかかる時間です。カウントされるのはジョブの実行時間のみです。キュー待ち時間と失敗したジョブは課金されません。最小課金単位は 1 分です。1 分未満の使用量は 1 分として課金されます。

<Admonition type="info" title="Note">

[Usage](./analyze-cost) ページと [Invoice](./view-invoice) ページでは、インデックス構築 CU コストは個々のジョブ別ではなく、データベース別の合計として表示されます。  

</Admonition>

## 例\{#example}

ベクトル Lakebase の使用量が次のとおりであるとします。

- **リージョン**: AWS us-west-2

- **プロジェクトプラン**: Enterprise

- **クエリ CU 数**: 8 CU

- **ベクトル Lakebase の実行時間**: 30 分

- **インデックス構築使用量**: 120 CU-分

上記の情報に基づき、[List Price](https://zilliz.com/pricing/pricing-guide?plan=Enterprise&provider=aws&region=aws-us-west-2) ページで次の単価を確認できます。

- **クエリ CU 単価** = &#36;0.41 / CU / hour

- **インデックス構築 CU 単価** = &#36;0.41 / CU / hour

すると、次のようになります。

`Query CU Cost = 8 x (30 ÷ 60) x $0.41 = $1.64`

`Indexing CU Cost = (120 ÷ 60) x $0.41 = $0.82`

`Total Vector Lakebase Cost = $1.64 + $0.82 = $2.46`
