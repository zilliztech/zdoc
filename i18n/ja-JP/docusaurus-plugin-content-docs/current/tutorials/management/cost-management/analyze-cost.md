---
title: "コストの分析 | Cloud"
slug: /analyze-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の Usage ページでは、可視化されたコスト分析ツールを提供し、複数の軸から Zilliz Cloud の使用量と費用を表示および追跡できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-analyze-cost
sidebar_label: "コストの分析"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/analyze-cost/source.md"

---

import Admonition from '@theme/Admonition';

# コストの分析

Zilliz Cloud の **Usage** ページでは、可視化されたコスト分析ツールを利用でき、複数の軸から Zilliz Cloud の使用量と費用を表示および追跡できます。


マーケットプレイス経由でサブスクライブしており、マーケットプレイスアカウントごとに請求を分けたい場合は、[AWS Marketplace での Zilliz Cloud 請求の分離](./separate-zilliz-cloud-billing-on-aws-marketplace) および関連ページを参照してください。


## 事前準備\{#prerequisites}

Zilliz Cloud の Usage ページからコストにアクセスして分析するには、**Organization Owner** または **Billing Admin** の権限が必要です。

## 手順\{#procedures}

Zilliz Cloud でコストを分析する方法は 2つあります。

- [Web UI を使用する](./analyze-cost#via-web-ui): コストの推移を可視化する必要がある場合は、Web UI の使用をお勧めします。Web UI の使用量の詳細は、**小数点以下 10 桁**に丸められます。

- [RESTful API を使用する](./analyze-cost#via-restful-api): 日次使用量についてより詳細な分析情報が必要な場合は、RESTful API の使用をお勧めします。RESTful API から取得した使用量の詳細は、**小数点以下 10 桁**まで正確です。

### Web UI を使用する\{#via-web-ui}

**Billing** ページで **Usage** タブに切り替えます。さまざまな軸で使用量とコストの推移を監視できます。

<Admonition type="info" title="Notes">

使用量データは 1 時間ごとに更新されます。

</Admonition>

![analyze_cost](https://zdoc-images.s3.us-west-2.amazonaws.com/analyzecost.png "analyze_cost")

- **プロジェクト別**

    異なるビジネスや部門向けに複数のプロジェクトを作成している場合は、特定のプロジェクトの使用量とコストを絞り込んで表示できます。

    たとえば、研究開発部門向けの Default Project とマーケティング部門向けの Project_01 の 2 つのプロジェクトを作成している場合、プロジェクトフィルターで Default Project を選択すると、研究開発部門の過去 1 か月間の使用量とコストを分析できます。

    Usage Amount の棒グラフは日々の使用量の変化を視覚的に表し、Usage Amount Details テーブルはデータを表形式で提供します。


- **クラスター別**

    ビジネスに応じて複数の異なるクラスターを作成している場合は、クラスター別に、特定のクラスターの使用量とコストを絞り込んで表示できます。

    たとえば、ユーザー情報用と注文情報用にそれぞれ異なる 2 つのクラスターを作成している場合、注文情報を保存するクラスターの使用量とコストを確認する必要があるときは、フィルターで該当するクラスターを選択できます。


- **期間別**

    特定の期間における使用量とコストの推移を確認するには、フィルターで期間を選択できます。

    デフォルトの期間は 1 か月で、最大で 2 か月です。

    たとえば、2024 年 8 月の日次使用量と費用を分析するには、日付フィルターで 2024 年 8 月 1 日から 2024 年 8 月 31 日を選択します。Usage Amount の棒グラフには、選択した期間の日次コストの推移が表示されます。


- **コストタイプ別**

    特定のコストタイプの使用量とコストの推移を確認するには、フィルターで目的の請求項目を選択できます。

    利用可能なコストタイプには、CU Costs、Write Costs、Read Costs、Storage Costs (Serverless)、Storage Costs (Dedicated)、Backup Costs、Pipelines Costs があります。

    たとえば、過去 1 か月の全プロジェクトの合計バックアップコストを分析するには、コストタイプフィルターで Backup Costs を選択します。Usage Amount の棒グラフには、選択した期間の日次バックアップコストの合計が表示されます。


- **クラウドリージョン別**

    複数のクラウドリージョンにサービスをデプロイしている場合は、クラウドリージョンでフィルターして、リージョン固有の使用量とコストを表示できます。

    たとえば、AWS us-east-1（バージニア）と GCP europe-west3（フランクフルト）の両方にクラスターをデプロイした場合、AWS us-east-1（バージニア）リージョンの使用量とコストを絞り込んで表示できます。


分析のニーズに応じて複数のフィルターを組み合わせ、使用量とコストのデータを可視化して表示できます。たとえば、プロジェクト、期間、コストタイプ、リージョンでフィルターすると、使用量の推移とコストを包括的に把握できます。



### RESTful API を使用する\{#via-restful-api}

<Admonition type="info" title="Notes">

Query Daily Usage RESTful API は現在パブリックプレビューです。この API を使用するには、[お問い合わせください](http://support.zilliz.com)。

</Admonition>

また、[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を使用して、組織の日次使用量をクエリできます。この RESTful API から取得した使用量の詳細は、小数点以下 8 桁まで正確です。日次コストがどのように累積され、小数点以下 2 桁に丸められるかを把握する必要がある場合は、RESTful API の使用をお勧めします。日次使用量を合計すると、小数点以下 8 桁まで正確な合計使用量が得られます。次に、この合計使用量を小数点以下 2 桁に丸めます（例: &#36;60.56724390 は &#36;60.57 に丸められます）。最終的な合計使用量は、請求書に表示される金額と一致する必要があります。

次の例は、組織の日次使用量をクエリする方法を示しています。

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

- `start`: クエリ期間の開始日時です。RFC 3339 形式（例: `2024-01-01T00:00:00Z`）で指定します。UTC の午前 0 時である必要があります。UTC 以外のオフセットは最初に UTC に変換されるため、日付がずれます。UTC の午前 0 時でない開始日時を指定すると、エラーは発生せず、その日のバケットに空の `items` 配列と `0` の `total` が返されます。

- `end`: クエリ期間の終了日時です。RFC 3339 形式（例: `2024-02-01T00:00:00Z`）で指定します。終了日は両端に含まれます。`end` を `start` と同じ値に設定すると、1 つの日次バケットが返されます。

## FAQ\{#faq}

**Zilliz Cloud の使用量の詳細に表示される金額は、どの程度の精度ですか？**

Zilliz Cloud は**小数点以下 10 桁**の精度で料金を計算し、すべての請求はこの精度で計算されます。日次料金はまず小数点以下 10 桁で計算され、その後、請求処理の過程で合計され、小数点以下 10 桁に丸められます。

- **RESTful API**: すべての数値（単価、使用量、使用金額など）は、常に小数点以下 10 桁で正確に返されます。値の小数点以下の桁数が 10 桁未満の場合は、10 桁になるように末尾にゼロが補完されます。RESTful API の使用方法の詳細については、[Query Daily Usage](/reference/restful/query-daily-usage-v2) を参照してください。

- **Web Console UI**: 表示される金額は API の値と一致しますが、読みやすさのため末尾のゼロは省略されます。たとえば、`0.1234000000` は UI では `0.1234` と表示されます。
