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
sidebar_position: 15
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/lake-search-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Lake-Search のコスト

Zilliz Cloud の Lake-Search は、使用量ベースの課金モデルに従います。ワークロードで消費されたクエリコンピュートとインデックス構築コンピュートに対して課金されます。

Lake-Search の総コストは、次のコンポーネントの合計です。

- Query CU コスト

- Indexing CU コスト

## Query CU コスト\{#query-cu-cost}

Query CU コストは、Lake-Search クラスターで消費されるコンピュートリソースを測定します。

### コストの計算\{#cost-calculation}

```plaintext
Query CU Cost = Query CU Unit Price × Number of Query CU × Active Runtime
```

- **Query CU 単価**：クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud 料金ガイド](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **Query CU 数**：Lake-Search クラスター用に構成された Query CU の数です。

- **アクティブ実行時間**：Lake-Search クラスターのコンピュートリソースが使用されている間の課金対象時間です。

    - 課金は、Lake-Search が **Running** 状態になったときに開始されます。

    - 課金は、非アクティブ状態により Lake-Search が自動的に一時停止されたとき（**Suspending** または **Suspended** 状態）に停止されます。

    - 最小課金単位は **1 分** です。1 分未満の使用量は 1 分として課金されます。

## Indexing CU コスト\{#indexing-cu-cost}

Indexing CU コストは、Lake-Search の[マネージドコレクション](./manage-collections-sdks)と[外部コレクション](./create-external-collection)の両方でデータのインデックスを構築する際に消費されるコンピュートリソースを測定します。

### Indexing CU コストの発生要因\{#sources-of-indexing-cu-cost}

Indexing CU コストは、次のシナリオで発生します。

- マネージドコレクションと外部コレクションの両方のデータに対する初回の `CreateIndex` ビルド

- `Refresh` によってトリガーされる増分インデックスビルド

### コストの計算\{#cost-calculation-1}

```plaintext
Indexing CU Cost = Indexing CU Unit Price × Number of Indexing CU x Time
```

- **Indexing CU 単価**：クラウドリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud 料金ガイド](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **Indexing CU 数**：システムは、最適な量の Indexing CU を自動的に割り当てます。使用する Indexing CU の数は指定できません。

- **時間**：インデックス構築ジョブの完了にかかる時間です。ジョブの実行時間のみがカウントされる点に注意してください。キューでの待機時間と失敗したジョブは課金されません。最小課金単位は 1 分です。1 分未満の使用量は 1 分として課金されます。

<Admonition type="info" title="Note">

[Usage](./analyze-cost) ページと [Invoice](./view-invoice) ページでは、Indexing CU コストは個々のジョブ別ではなく、データベース別の合計として表示されます。

</Admonition>

## 例\{#example}

Lake-Search の使用状況が次のとおりであるとします。

- **リージョン**：AWS us-west-2

- **プロジェクトプラン**：Enterprise

- **Query CU 数**：8 CU

- **Lake-Search 実行時間**：30 分

- **Indexing 使用量**：120 CU-分

上記の情報に基づき、[List Price](https://zilliz.com/pricing/pricing-guide?plan=Enterprise&provider=aws&region=aws-us-west-2) ページで次の単価を確認できます。

- **Query CU 単価** = &#36;0.41 / CU / 時間

- **Indexing CU 単価** = &#36;0.41 / CU / 時間

すると、次のようになります。

`Query CU Cost = 8 x (30 ÷ 60) x $0.41 = $1.64`

`Indexing CU Cost = (120 ÷ 60) x $0.41 = $0.82`

`Total Lake-Search Cost = $1.64 + $0.82 = $2.46`
