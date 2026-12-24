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

Zilliz Cloud の **Usage** ページで使用状況とコストにアクセスして分析するには、**Organization Owner** または **Billing Admin** の権限が必要です。

## 手順\{#procedures}

Zilliz Cloud でコストを分析するには、2つの方法があります。

- [Web コンソール](./analyze-cost#via-web-ui) を使用して、使用量とコストの傾向を表示します。単価、使用量、使用金額の精度は **小数点以下 10 桁**です。コンソールでは末尾のゼロが省略されます。

- [RESTful API](./analyze-cost#via-restful-api) を使用して、集計と照合のために日次使用量の詳細を取得します。API とコンソールでは、同じ精度が使用されます。

### Web UI 経由\{#via-web-ui}

**Billing** ページで **Usage** タブに切り替えます。さまざまな観点から使用量とコストの傾向を監視できます。

<Admonition type="info" title="Notes">

使用状況データは 1 時間ごとに更新されます。

</Admonition>

![コスト分析](https://zdoc-images.s3.us-west-2.amazonaws.com/analyzecost.png "analyze_cost")

- **By Project**

    異なるビジネスや部門ごとに複数のプロジェクトを作成している場合は、特定のプロジェクトの使用量とコストをフィルターして表示できます。

    たとえば、研究開発部門用の Default Project とマーケティング部門用の Project_01 という 2つのプロジェクトを作成している場合、プロジェクトフィルターで Default Project を選択すると、過去 1 か月間の研究開発部門の使用量とコストを分析できます。

    Usage Amount の棒グラフは日々の使用量の変化を視覚的に表し、Usage Amount Details テーブルはデータを表形式で提供します。


- **By クラスター**

    ビジネスに応じて複数の異なるクラスターを作成している場合は、クラスターごとに特定のクラスターの使用量とコストをフィルターして表示できます。

    たとえば、ユーザー情報用と注文情報用にそれぞれ異なる 2つのクラスターを作成している場合、注文情報を保存するクラスターの使用量とコストを確認する必要があるときは、フィルターで該当するクラスターを選択できます。


- **By Time Period**

    特定の期間における使用量とコストの傾向を確認するには、フィルターで期間を選択できます。

    デフォルトの期間は 1 か月で、最大期間は 2 か月です。

    たとえば、2024 年 8 月の日々の使用量と費用を分析するには、日付フィルターで 2024 年 8 月 1 日から 2024 年 8 月 31 日を選択します。Usage Amount 棒グラフには、選択した期間の日々のコスト傾向が表示されます。


- **By Cost Type**

    特定のコストタイプの使用量とコストの傾向を確認するには、フィルターで目的の請求項目を選択できます。

    使用可能なコストタイプには、CU Costs、Write Costs、Read Costs、Storage Costs (Serverless)、Storage Costs (Dedicated)、Backup Costs、Pipelines Costs があります。

    たとえば、過去 1 か月間の全プロジェクトのバックアップコストの合計を分析するには、コストタイプフィルターで Backup Costs を選択します。Usage Amount 棒グラフには、選択した期間の日次バックアップコストの合計が表示されます。


- **By Cloud Region**

    複数のクラウドリージョンにサービスをデプロイしている場合は、クラウドリージョンでフィルタリングして、リージョン固有の使用量とコストを表示できます。

    たとえば、AWS us-east-1（バージニア）と GCP europe-west3（フランクフルト）の両方にクラスターをデプロイしている場合、AWS us-east-1（バージニア）リージョンの使用量とコストをフィルターして表示できます。


分析ニーズに応じて複数のフィルターを組み合わせ、可視化された使用量とコストのデータを表示できます。たとえば、プロジェクト、期間、コストタイプ、リージョンでフィルタリングして、使用量の傾向とコストを包括的に把握できます。



### RESTful API 経由\{#via-restful-api}

組織の日次使用量の詳細を取得するには、[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を使用します。請求書を照合するには、同じ請求期間と通貨の日次使用金額を合計します。各金額の元の精度を維持します。合計を小数点以下 2 桁に丸めてから、請求書の対応する使用金額と比較します。

次の例では、2024 年 1 月の日次使用量を取得します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/usage/query" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-31T00:00:00Z"
}'
```

上記のコマンドでは、

- `start` は、クエリ期間の開始日時を RFC 3339 形式（例：`2024-01-01T00:00:00Z`）で指定します。UTC の午前 0 時に設定します。API はオフセットが異なるタイムスタンプを UTC に変換するため、日付が変わる場合があります。開始日時が UTC の午前 0 時でない場合、API はエラーを報告せず、その日の空の `items` 配列と `0` の `total` を返します。

- `end` は、クエリ期間の終了日時を RFC 3339 形式（例：`2024-01-31T00:00:00Z`）で指定します。終了日は期間に含まれます。`end` を `start` と同じ値に設定すると、API は 1 日分の使用量を返します。

## FAQ\{#faq}

**Zilliz Cloud の使用状況の詳細に表示される金額はどの程度正確ですか？**

Zilliz Cloud は料金を **小数点以下 10 桁**まで計算します。この精度は、各使用項目の単価、数量、金額に適用されます。請求書の合計額は小数点以下 2 桁で表示されます。

- 日次使用量の詳細を取得するには、[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を呼び出します。合計を計算するときは、各金額の元の精度を維持します。

- **Web コンソール**では末尾のゼロが省略されます。たとえば、`0.1234000000` は `0.1234` と表示されます。
