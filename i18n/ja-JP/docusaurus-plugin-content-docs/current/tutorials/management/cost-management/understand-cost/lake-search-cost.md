---
title: "Lake-Search のコスト | Cloud"
slug: /lake-search-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Lake-Search は、使用量ベースの課金モデルに従います。ワークロードで消費されたクエリコンピュートとインデックス構築コンピュートに対して課金されます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-lake-search-cost
sidebar_label: "Lake-Search のコスト"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/lake-search-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Lake-Search のコスト

Zilliz Cloud の Lake-Search は、使用量ベースの課金モデルに従います。ワークロードで消費されたクエリコンピュートとインデックス構築コンピュートに対して課金されます。

Lake-Search の合計コストは、次のコンポーネントの合計です。

- Query CU のコスト

- インデックス作成 CU のコスト

## Query CU のコスト\{#query-cu-cost}

Query CU のコストは、Lake-Search クラスターが消費するコンピューティングリソースを測定します。

### コストの計算\{#cost-calculation}

```plaintext
Query CU Cost = Query CU Unit Price × Number of Query CU × Active Runtime
```

- **Query CU 単価**: クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **Query CU 数**: Lake-Search クラスターに構成されている Query CU の数です。

- **アクティブランタイム**: Lake-Search クラスターのコンピューティングリソースが使用されている間に課金対象となるランタイムです。

    - Lake-Search が **Running** ステータスになると課金が開始されます。

    - 非アクティブ状態が原因で Lake-Search が自動的にサスペンドされると（**Suspending** または **Suspended** ステータス）、課金が停止します。

    - 最小課金単位は **1 分**です。1 分未満の使用量は 1 分として課金されます。

## インデックス作成 CU のコスト\{#indexing-cu-cost}

インデックス作成 CU のコストは、Lake-Search で[マネージドコレクション](./manage-collections-sdks)と[外部コレクション](./create-external-collection)の両方のデータのインデックスを構築する際に消費されるコンピューティングリソースを測定します。

### インデックス作成 CU コストの発生源\{#sources-of-indexing-cu-cost}

次のシナリオでは、インデックス作成 CU のコストが発生します。

- マネージドコレクションと外部コレクションの両方のデータに対する初回の `CreateIndex` 構築

- `Refresh` によってトリガーされる増分インデックス構築

### コストの計算\{#cost-calculation-1}

```plaintext
Indexing CU Cost = Indexing CU Unit Price × Number of Indexing CU x Time
```

- **インデックス作成 CU 単価**: クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **インデックス作成 CU 数**: システムが最も適切な量のインデックス作成 CU を自動的に割り当てます。使用するインデックス作成 CU の数を指定することはできません。

- **時間**: インデックス構築ジョブの完了に要する時間です。ジョブの実行時間のみが計上されます。キュー待ち時間と失敗したジョブは課金されません。最小課金単位は 1 分です。1 分未満の使用量は 1 分として課金されます。

<Admonition type="info" title="Note">

[Usage](./analyze-cost) ページと [Invoice](./view-invoice) ページでは、インデックス作成 CU のコストは個々のジョブ別ではなく、データベース別の合計として表示されます。

</Admonition>

## 例\{#example}

Lake-Search の使用量が次のとおりであるとします。

- **リージョン**: AWS us-west-2

- **プロジェクトプラン**: Enterprise

- **Query CU 数量**: 8 CU

- **Lake-Search のランタイム**: 30 分

- **インデックス作成の使用量**: 120 CU-分

上記の情報に基づくと、[List Price](https://zilliz.com/pricing/pricing-guide?plan=Enterprise&provider=aws&region=aws-us-west-2) ページで次の単価を確認できます。

- **Query CU 単価** = &#36;0.41 / CU / hour

- **インデックス作成 CU 単価** = &#36;0.41 / CU / hour

すると、次のようになります。

`Query CU Cost = 8 x (30 ÷ 60) x $0.41 = $1.64`

`Indexing CU Cost = (120 ÷ 60) x $0.41 = $0.82`

`Total Lake-Search Cost = $1.64 + $0.82 = $2.46`
