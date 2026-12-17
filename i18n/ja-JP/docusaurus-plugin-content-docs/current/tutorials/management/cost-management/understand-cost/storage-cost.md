---
title: "ストレージコスト | Cloud"
slug: /storage-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、クラスターの稼働状況にかかわらず、データまたはバックアップファイルを保存するとストレージコストが発生します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-storage-cost
sidebar_label: "ストレージ"
sidebar_position: 94
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/storage-cost/source.md"

---

# ストレージコスト

Zilliz Cloud では、クラスターが稼働しているかどうかにかかわらず、データまたはバックアップファイルを保存するとストレージコストが発生します。

## ストレージコストの発生源\{#sources-of-storage-costs}

次のシナリオでは、ストレージの料金が請求されます。

<NextChannel action="exclude">

- Dedicated クラスター: Dedicated クラスターに保存されたデータ。

- Serverless クラスター: Serverless クラスターに保存されたデータ。

- [データベース](./database): Lake-Search の Search に使用されるデータベースに保存されたデータ。

    - 管理対象コレクション内のデータとインデックス。

    - 外部コレクション内のインデックス。

- [バックアップ](./create-backup) ストレージ: 災害復旧用に作成するバックアップファイル。

- [マネージドボリューム](./managed-volume) ストレージ: ボリュームに保存された構造化データ、または非構造化データファイルのコレクション。

</NextChannel>

<NextChannel action="include">

- Dedicated クラスター: Dedicated クラスターに保存されたデータ。

- Serverless クラスター: Serverless クラスターに保存されたデータ。

- [データベース](./database): Lake-Search の Search に使用されるデータベースに保存されたデータ。

    - 管理対象コレクション内のデータとインデックス。

    - 外部コレクション内のインデックス。

- [バックアップ](./create-backup) ストレージ: 災害復旧用に作成するバックアップファイル。Milvus 3.0.x を実行しているクラスターのバックアップには、構築済みのインデックスファイルが含まれます。Milvus 2.6.x を実行しているクラスターのバックアップには、構築済みのインデックスファイルは含まれません。

- [マネージドボリューム](./managed-volume) ストレージ: ボリュームに保存された構造化データ、または非構造化データファイルのコレクション。

</NextChannel>

## コストの計算\{#cost-calculation}

```plaintext
Storage Cost = Storage Unit Price x Data Size x Duration
```

<NextChannel action="exclude">

- ストレージ単価: クラウドリージョンとクラスタータイプによって決まります。詳細な料金については、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- データサイズ: 保存されるすべてのデータのサイズ、またはバックアップファイルのサイズで、GB 単位で測定されます。

- 期間: データまたはバックアップファイルが Zilliz Cloud に保存される時間の長さ。

</NextChannel>

<NextChannel action="include">

- ストレージ単価: クラウドリージョンとクラスタータイプによって決まります。詳細な料金については、[Zilliz Cloud の料金](https://zilliz.com/pricing) を参照してください。

- データサイズ: 保存されるすべてのデータのサイズ、またはバックアップファイルのサイズで、GB 単位で測定されます。Milvus 3.0.x を実行しているクラスターでは、請求対象のバックアップファイルサイズに構築済みのインデックスファイルが含まれます。バックアップストレージの単価は変わらないものの、これにより Milvus 2.6.x と比較してバックアップストレージのコストが増加する可能性があります。

- 期間: データまたはバックアップファイルが Zilliz Cloud に保存される時間の長さ。

</NextChannel>

## 請求ルール\{#billing-rules}

クラスターストレージとボリュームストレージの請求ルールは、バックアップストレージおよびコールドデータアクセスとは少し異なります。

- <strong>Dedicated & Serverless クラスター、ボリューム、データベースストレージ:</strong> 1 時間単位で請求され、最低料金は 1 時間分です。

- <strong>バックアップストレージ:</strong> 1 日単位で請求され、最低料金は 1 日分です。

## 例\{#examples}

ストレージコストの計算方法を理解するのに役立つ例を以下に示します。

### 例 1: Dedicated クラスターのストレージコスト\{#example-1-dedicated-cluster-storage-cost}

ベクトルデータベースの構成が次のとおりであるとします。

- **クラウドプロバイダーとリージョン**: AWS us-east-1（Virginia）

- **クラスタータイプ**: Performance-optimized

- **データサイズ**: 500 GB

- **保存期間**: 29 日 23 時間 30 分

クラウドプロバイダーとリージョン、およびクラスタータイプの情報を使用して、[料金ページ](https://zilliz.com/pricing) でストレージ単価が **&#36;0.025/GB 月額** であることを確認できます。

[請求ルール](./storage-cost#billing-rules) により、1 時間に満たない端数は切り上げられて 1 時間単位になります。保存期間である 29 日 23 時間 30 分は 30 日に切り上げられ、これは 1 か月に相当します。

データストレージの合計コストは `$0.025 x 500 × 1 = $12.50` です。

### 例 2: バックアップストレージのコスト\{#example-2-backup-storage-cost}

クラスターの構成が次のとおりであるとします。

<NextChannel action="exclude">

- **クラウドプロバイダーとリージョン**: AWS us-east-1（Virginia）

- **クラスタータイプ**: Performance-optimized

- **バックアップファイルサイズ**: 20 GB

- **バックアップファイルの保持期間**: 44 日 6 時間

</NextChannel>

<NextChannel action="include">

- **クラウドプロバイダーとリージョン**: AWS us-east-1（Virginia）

- **クラスタータイプ**: Performance-optimized

- **バックアップファイルサイズ**: 20 GB（Milvus 3.0.x を実行しているクラスターの構築済みインデックスファイルを含む）

- **バックアップファイルの保持期間**: 44 日 6 時間

</NextChannel>

クラウドプロバイダーとリージョン、およびクラスタータイプの情報を使用して、[料金ページ](https://zilliz.com/pricing) でストレージ単価が **&#36;0.025/GB 月額** であることを確認できます。

[請求ルール](./storage-cost#billing-rules) により、1 日に満たない端数は切り上げられて 1 日単位になります。したがって、保持期間である 44 日 6 時間は 45 日に切り上げられ、これは 1.5 か月に相当します。

この例のクラスターのバックアップストレージの合計コストは `$0.025 x 20 x 1.5 = $0.75` です。

### 例 3: マネージドボリュームのストレージコスト\{#example-3-managed-volume-storage-cost}

インポートのために **10 GB** のデータをボリュームにアップロードし、**1 か月**保持する場合、単価が **&#36;0.04/GB 月額** であれば、コストは `$0.04 × 10 × 1 = $0.40` です。

## FAQ\{#faqs}

1. **クラスターを一時停止しても、ストレージの料金は請求されますか？**

    はい。クラスターを一時停止している場合でも、クラスターのデータ、バックアップ、またはボリュームファイルが保持されている限り、ストレージコストが発生します。

1. **ストレージに最低料金はありますか？**
 はい。ストレージには最低料金が設定されています。

    - クラスターストレージとボリュームストレージ: 最低料金は 1 時間分です。

    - バックアップストレージ: 最低料金は 1 日分です。
