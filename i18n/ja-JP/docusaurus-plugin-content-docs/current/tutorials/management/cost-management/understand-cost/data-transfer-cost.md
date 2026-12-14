---
title: "データ転送コスト | Cloud"
slug: /data-transfer-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "データ転送には、Zilliz Cloud への受信トラフィック、Zilliz Cloud からインターネットへの送信トラフィック、または Zilliz Cloud 内の 2 つのリソース間のトラフィックがあります。Zilliz Cloud のデータ転送コストは、転送されたデータ量に基づいて請求されます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-transfer-cost
sidebar_label: "データ転送"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-transfer-cost/source.md"

---

import Admonition from '@theme/Admonition';

# データ転送コスト

データ転送には、Zilliz Cloud への受信トラフィック、Zilliz Cloud からインターネットへの送信トラフィック、または Zilliz Cloud 内の 2 つのリソース間のトラフィックがあります。Zilliz Cloud のデータ転送コストは、転送されたデータ量に基づいて請求されます。

<Admonition type="info" title="Notes">

各組織には、最初の 100 GB を対象とする月額 &#36;10 のデータ転送割引が適用されます。

</Admonition>

次の表では、さまざまなデータ転送の種類を比較します。

<table>
   <tr>
     <th><p><strong>データ転送の種類</strong></p></th>
     <th><p><strong>説明</strong></p></th>
     <th><p><strong>料金</strong></p></th>
   </tr>
   <tr>
     <td><p><strong>インターネットの外向きトラフィック</strong></p></td>
     <td><p>パブリックインターネットの外向きトラフィックとは、パブリックエンドポイントを介してアクセスする際に、Zilliz Cloud クラスターからパブリックインターネットまたは別のクラウドプロバイダーへ送信されるトラフィックです。</p><p>これは、パブリックエンドポイントを介した読み取り、書き込み、クエリ、または移行のトラフィックが、現在のクラウドプロバイダーのネットワーク外に送信される場合に発生します。</p><p>同じクラウドプロバイダーのバックボーン内に留まるトラフィック（例：クロスリージョン）は、インターネットの外向きトラフィックではなく、クロスリージョンデータ転送として別途請求されます。</p></td>
     <td><p>最も高コストであり、料金は送信元と宛先によって決まります。</p><p>詳細な料金については、<a href="https://zilliz.com/pricing/pricing-guide">Zilliz Cloud Pricing Guide</a> を参照してください。</p></td>
   </tr>
   <tr>
     <td><p><strong>クロスリージョン</strong></p></td>
     <td><p>クロスリージョンデータ転送とは、同じクラウドプロバイダーの異なるリージョン間で移動するデータを指します。これには以下が含まれます。</p><ul><li><p>クロスリージョンのクラスター移行</p></li><li><p>クロスリージョンバックアップ</p></li></ul><p>同じクラウドプロバイダーの他のリージョンにあるクラスターにパブリックエンドポイント経由でアクセスする際のトラフィックです。</p></td>
     <td><ul><li><p>AWS の場合、料金は送信元の大陸によって決まります。</p></li><li><p>Azure および Google Cloud の場合、料金は送信元と宛先の両方の大陸によって決まります。</p></li></ul><p>詳細な料金については、<a href="https://zilliz.com/pricing/pricing-guide">Zilliz Cloud Pricing Guide</a> を参照してください。</p></td>
   </tr>
   <tr>
     <td><p><strong>リージョン内</strong></p></td>
     <td><p>リージョン内データ転送とは、クラウドプロバイダーの同じリージョン内でデータを転送することを指します。これには以下が含まれます。</p><ul><li><p>監査ログをリージョン内のクラウドオブジェクトストレージに転送する</p></li><li><p>同じリージョンにデプロイされた Zilliz Cloud クラスター間でデータを移行する。</p></li></ul></td>
     <td><p>無料</p></td>
   </tr>
</table>

## データ転送コストの発生源\{#sources-of-data-transfer-cost}

次のシナリオでは、データ転送に対して課金されます。

- [検索](./single-vector-search)/[クエリ](./get-and-scalar-query) などの操作

- [監査ログ](./audit-logs) をクラウドオブジェクトストレージに転送する

- [オフライン移行](./offline-migration)

- [クロスリージョンバックアップ](/docs/backup-to-other-regions)

- データの取り込み、検索、クエリ、リランキングに、[OpenAI](./openai)、[Voyage AI](./voyage-ai)、[Cohere](./cohere) などのサードパーティのモデルプロバイダーを使用する。

<Admonition type="info" title="Note">

データ転送が同じクラウドリージョン内で発生する場合、コストは &#36;0 になることがあります。

プライベートエンドポイントを使用して検索やクエリなどの操作を実行する場合、データ転送コストは発生しません。

</Admonition>

## コストの計算\{#cost-calculation}

```plaintext
Data Transfer Cost = Data Transfer Unit Price × Transferred Data Size
```

- **データ転送単価**：クラスターのクラウドプロバイダーとリージョン、データ転送の種類（パブリックインターネット、クロスリージョン、またはリージョン内）によって決まります。詳細な料金については、[Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **転送データサイズ**：GB 単位で測定され、ネットワーク上で送信されたデータのサイズに基づいて計算されます。

## 例\{#examples}

以下は、ストレージコストがどのように計算されるかを理解するための例です。

### 例 1: パブリックインターネットの外向きトラフィック\{#example-1-public-internet-egress}

クラスターが AWS us-east-1（バージニア）にデプロイされており、パブリックインターネット経由で検索結果をクライアントに返すとします。

- **転送データサイズ**：1 か月で 500 GB

- **転送の種類**：パブリックインターネットの外向きトラフィック

- **送信元の大陸**：北米

- **単価**：&#36;0.09/GB（北米からのパブリックインターネット外向き転送料金に基づく）

データ転送コストは `$0.09 × 500 = $45.00` です。

### 例 2: クロスリージョン転送\{#example-2-cross-region-transfer}

クラスターが GCP us-west1（オレゴン）にデプロイされており、このクラスターを 2 つの異なるリージョン、GCP us-central1（アイオワ）と GCP europe-west3（フランクフルト）にバックアップする必要があるとします。

- **バックアップファイルサイズ**：20 GB

- **転送の種類**：クロスリージョン転送

- **送信元の大陸**：北米

- **宛先の大陸**：北米およびヨーロッパ

- **単価**：

    - 北米（GCP us-west1）から北米（GCP us-central1）へのデータ転送は、**&#36;0.02/GB**. の料金で請求されます。

    - 北米（GCP us-west1）からヨーロッパ（GCP europe-west3）へのデータ転送は、**&#36;0.05/GB**. の料金で請求されます。

データ転送コストは `$0.02 × 20 + $0.05 x 20 = $1.40` です。

### 例 3: リージョン内転送\{#example-3-intra-region-transfer}

AWS us-east-1（バージニア）にデプロイされたクラスターで監査ログを有効にしており、このクラスターの監査ログを同じクラウドリージョンに作成した AWS S3 バケットに転送する必要があるとします。リージョン内データ転送は無料であるため、この場合のデータ転送コストは **&#36;0** になります。
