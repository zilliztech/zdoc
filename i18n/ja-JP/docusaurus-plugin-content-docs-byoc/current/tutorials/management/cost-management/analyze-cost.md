---
title: "コストの分析 | BYOC"
slug: /analyze-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の **Usage** ページでは、コストを視覚的に分析できるツールを提供しており、複数の観点から Zilliz Cloud の使用量と費用を表示・追跡できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-analyze-cost
sidebar_label: "コストの分析"
sidebar_position: 60
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/analyze-cost/source.md"

---

import Admonition from '@theme/Admonition';

# コストの分析

Zilliz Cloud の **Usage** ページでは、コストを視覚的に分析できるツールを提供しており、複数の観点から Zilliz Cloud の使用量と費用を表示・追跡できます。


## 事前準備\{#prerequisites}

Zilliz Cloud の使用量ページからコストにアクセスして分析するには、**Organization Owner** または **Billing Admin** の権限が必要です。

## 手順\{#procedures}

Zilliz Cloud でコストを分析する方法は 2 つあります。

- [Web コンソール](./analyze-cost#via-web-ui)を使用して、使用量とコストの傾向を表示します。単価、使用量、および使用金額は、**小数点以下 10 桁**の精度になります。コンソールでは末尾のゼロが省略されます。

- [RESTful API](./analyze-cost#via-restful-api)を使用して、集計と照合のための日次使用量の詳細を取得します。API とコンソールは同じ精度を使用します。

### Web UI を使用する\{#via-web-ui}

**Billing** ページで **Usage** タブに切り替えます。さまざまな観点から使用量とコストの傾向を監視できます。

<Admonition type="info" title="Notes">

使用量データは 1 時間ごとに更新されます。

</Admonition>

![analyze_cost](https://zdoc-images.s3.us-west-2.amazonaws.com/analyzecost.png "analyze_cost")

- **By Project**

    異なる事業や部門向けに複数のプロジェクトを作成している場合は、特定のプロジェクトの使用量とコストをフィルターして表示できます。

    たとえば、Default Project（研究開発部門用）と Project_01（マーケティング部門用）の 2 つのプロジェクトを作成している場合は、プロジェクトフィルターで Default Project を選択し、過去 1 か月間の研究開発部門の使用量とコストを分析できます。

    Usage Amount の棒グラフは日々の使用量の変化を視覚的に表し、Usage Amount Details テーブルはデータを表形式で提供します。


- **By Time Period**

    特定の期間における使用量とコストの傾向を確認するには、フィルターで期間を選択できます。

    デフォルトの期間は 1 か月で、最大期間は 2 か月です。

    たとえば、2024 年 8 月の日次使用量と費用を分析するには、日付フィルターで 2024 年 8 月 1 日から 2024 年 8 月 31 日までを選択します。Usage Amount の棒グラフには、選択した期間の日次コストの傾向が表示されます。


- **By Cloud Region**

    複数のクラウドリージョンにサービスをデプロイしている場合は、クラウドリージョンでフィルターして、リージョン固有の使用量とコストを表示できます。

    たとえば、AWS us-east-1（バージニア）と GCP europe-west3（フランクフルト）の両方にクラスターをデプロイしている場合は、AWS us-east-1（バージニア）リージョンの使用量とコストをフィルターして表示できます。



分析のニーズに応じて複数のフィルターを組み合わせ、視覚化された使用量とコストのデータを表示できます。


### RESTful API を使用する\{#via-restful-api}

[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を使用して、組織の日次使用量の詳細を取得します。請求書を照合するには、同じ請求期間と通貨の日次使用金額を合計します。各金額の元の精度を維持します。合計を小数点以下 2 桁に丸めてから、請求書の対応する使用金額と比較します。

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

上記のコマンドでは、次のとおりです。

- `start` は、RFC 3339 形式（例：`2024-01-01T00:00:00Z`）でクエリ期間の開始時点を指定します。UTC の午前 0 時に設定します。API は他のオフセットを持つタイムスタンプを UTC に変換するため、日付が変わる場合があります。開始時点が UTC の午前 0 時でない場合、API はエラーを報告せず、その日の空の `items` 配列と `total` の `0` を返します。

- `end` は、RFC 3339 形式（例：`2024-01-31T00:00:00Z`）でクエリ期間の終了時点を指定します。終了日はその日を含みます。`end` に `start` と同じ値を設定すると、API は 1 日分の使用量を返します。

## よくある質問\{#faq}

**Zilliz Cloud の使用量の詳細に表示される金額の精度はどの程度ですか？**

Zilliz Cloud は料金を **小数点以下 10 桁**の精度で計算します。この精度は、各使用項目の単価、数量、および金額に適用されます。請求書の合計は小数点以下 2 桁で表示されます。

- 日次使用量の詳細を取得するには、[Query Daily Usage](/reference/restful/query-daily-usage-v2) API を呼び出します。合計を計算するときは、各金額の元の精度を維持します。

- **Web コンソール**では末尾のゼロが省略されます。たとえば、`0.1234000000` は `0.1234` と表示されます。
