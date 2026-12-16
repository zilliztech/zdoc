---
title: "コストを分析する | Cloud"
slug: /analyze-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Usage ページには、可視化されたコスト分析ツールが用意されており、複数の観点から Zilliz Cloud の使用状況と費用を確認・追跡できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-analyze-cost
sidebar_label: "コストを分析する"
sidebar_position: 60
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/analyze-cost/source.md"

---

import Admonition from '@theme/Admonition';

# コストを分析する

Zilliz Cloud の **Usage** ページには、可視化されたコスト分析ツールが用意されており、複数の観点から Zilliz Cloud の使用状況と費用を確認・追跡できます。


マーケットプレイスを通じてサブスクリプションを契約しており、マーケットプレイスアカウントごとに請求を分ける必要がある場合は、[AWS Marketplace での Zilliz Cloud 請求の分離](./separate-zilliz-cloud-billing-on-aws-marketplace) とその関連ページを参照してください。


## 事前準備\{#prerequisites}

Zilliz Cloud の **Usage** ページでコストにアクセスして分析するには、**Organization Owner** または **Billing Admin** の権限が必要です。

## 手順\{#procedures}

Zilliz Cloud でコストを分析するには、2 つの方法があります。

- [Web UI 経由](./analyze-cost#via-web-ui): コストの傾向を可視化する必要がある場合は、Web UI の使用をお勧めします。Web UI の使用状況の詳細は、**小数点以下 10 桁**に丸められます。

- [RESTful API 経由](./analyze-cost#via-restful-api): 日々の使用量についてより詳細なインサイトが必要な場合は、RESTful API の使用をお勧めします。RESTful API から取得した使用状況の詳細は、**小数点以下 10 桁**まで正確です。

### Web UI 経由\{#via-web-ui}

**Billing** ページで **Usage** タブに切り替えます。さまざまな観点から使用量とコストの傾向を監視できます。

<Admonition type="info" title="Notes">

使用状況データは 1 時間ごとに更新されます。

</Admonition>

![コスト分析](https://zdoc-images.s3.us-west-2.amazonaws.com/analyzecost.png "analyze_cost")

- **By Project**

    異なるビジネスや部門のために複数のプロジェクトを作成している場合は、特定のプロジェクトの使用量とコストをフィルタリングして表示できます。

    たとえば、研究開発部門用の Default Project とマーケティング部門用の Project_01 という 2 つのプロジェクトを作成している場合、プロジェクトフィルターで Default Project を選択すると、過去 1 か月間の研究開発部門の使用量とコストを分析できます。

    Usage Amount の棒グラフでは日々の使用量の変化を視覚的に表し、Usage Amount Details テーブルではデータを表形式で提供します。


- **By クラスター**

    ビジネスに応じて複数の異なるクラスターを作成している場合は、クラスターに応じて特定のクラスターの使用量とコストをフィルタリングして表示できます。

    たとえば、ユーザー情報用と注文情報用にそれぞれ 2 つの異なるクラスターを作成している場合、注文情報を保存するクラスターの使用量とコストを確認する必要があるときは、フィルターで該当するクラスターを選択できます。


- **By Time Period**

    特定の期間における使用量とコストの傾向を確認するには、フィルターで期間を選択できます。

    デフォルトの期間は 1 か月で、最大 2 か月です。

    たとえば、2024 年 8 月の日々の使用量と費用を分析するには、日付フィルターで 2024 年 8 月 1 日から 2024 年 8 月 31 日を選択します。Usage Amount 棒グラフには、選択した期間の日々のコスト傾向が表示されます。


- **By Cost Type**

    特定のコストタイプの使用量とコストの傾向を確認するには、フィルターで目的の請求項目を選択できます。

    使用可能なコストタイプには、CU Costs、Write Costs、Read Costs、Storage Costs (Serverless)、Storage Costs (Dedicated)、Backup Costs、Pipelines Costs があります。

    たとえば、過去 1 か月間の全プロジェクトのバックアップコストの合計を分析するには、コストタイプフィルターで Backup Costs を選択します。Usage Amount 棒グラフには、選択した期間の日次バックアップコストの合計が表示されます。


- **By Cloud Region**

    複数のクラウドリージョンにサービスをデプロイしている場合は、クラウドリージョンでフィルタリングして、リージョン固有の使用量とコストを表示できます。

    たとえば、AWS us-east-1（バージニア）と GCP europe-west3（フランクフルト）の両方にクラスターをデプロイしている場合、AWS us-east-1（バージニア）リージョンの使用量とコストをフィルタリングして表示できます。


分析ニーズに応じて複数のフィルターを組み合わせ、可視化された使用量とコストのデータを表示できます。たとえば、プロジェクト、期間、コストタイプ、リージョンでフィルタリングして、使用量の傾向とコストを包括的に把握できます。



### RESTful API 経由\{#via-restful-api}

<Admonition type="info" title="Notes">

Query Daily Usage RESTful API は現在パブリックプレビューです。この API を使用するには、[お問い合わせ](http://support.zilliz.com)ください。

</Admonition>

また、[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を使用して、組織の日々の使用量をクエリすることもできます。この RESTful API から取得する使用状況の詳細は、小数点以下 8 桁まで正確です。日次コストがどのように累積され、小数点以下 2 桁に丸められるかを理解する必要がある場合は、RESTful API の使用をお勧めします。日次使用量を合計すると、小数点以下 8 桁まで正確な使用量の合計が得られます。次に、この使用量の合計を小数点以下 2 桁に丸めます（例：&#36;60.56724390 は &#36;60.57 に丸められます）。最終的な使用量の合計は、請求書に表示される金額と一致する必要があります。

次の例では、組織の日々の使用量をクエリする方法を示します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/usage/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-02-01T00:00:00Z"
}'
```

上記のコマンドでは、

- `start`: クエリ期間の開始日時を RFC 3339 形式（例：`2024-01-01T00:00:00Z`）で指定します。UTC の午前 0 時でなければなりません。UTC 以外のオフセットは最初に UTC に変換されるため、日付がずれます。UTC の午前 0 時でない開始日時を指定すると、その日のバケットが空の `items` 配列と `0` の `total` とともに返され、エラーは発生しません。

- `end`: クエリ期間の終了日時を RFC 3339 形式（例：`2024-02-01T00:00:00Z`）で指定します。終了日は期間に含まれます。`end` を `start` と同じに設定すると、1 つの日次バケットが返されます。

## FAQ\{#faq}

**Zilliz Cloud の使用状況の詳細に表示される金額はどの程度正確ですか？**

Zilliz Cloud は、**小数点以下 10 桁**の精度で料金を計算し、すべての請求はこの精度レベルで計算されます。日次料金は最初に小数点以下 10 桁で計算され、請求プロセス中に合計されて小数点以下 10 桁に丸められます。

- **RESTful API**: すべての数値（Unit Price、Usage、Usage Amount など）は常に小数点以下 10 桁で正確に返されます。値の小数桁数が 10 桁未満の場合は、10 桁に達するまで末尾にゼロが埋められます。RESTful API の使用方法については、[Query Daily Usage](/reference/restful/query-daily-usage-v2) を参照してください。

- **Web Console UI**: 表示される金額は API の値と一致しますが、読みやすさのために末尾のゼロは省略されます。たとえば、`0.1234000000` は UI で `0.1234` と表示されます。
