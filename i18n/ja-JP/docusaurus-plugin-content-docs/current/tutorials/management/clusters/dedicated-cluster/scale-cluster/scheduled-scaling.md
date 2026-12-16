---
title: "スケジュールスケーリング | Cloud"
slug: /scheduled-scaling
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "スケジュールスケーリングを使用すると、事前に定義した時刻に Dedicated ベクトルデータベースのサイズを変更できます。平日の業務時間帯のトラフィック、週末の低トラフィック期間、予測可能なバッチ/queryウィンドウなど、ワークロードに繰り返しのパターンがある場合に使用します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-scheduled-scaling
sidebar_label: "スケジュールスケーリング"
sidebar_position: 93
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/scheduled-scaling/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# スケジュールスケーリング

スケジュールスケーリングを使用すると、事前に定義した時刻に Dedicated ベクトルデータベースのサイズを変更できます。平日の業務時間帯のトラフィック、週末の低トラフィック期間、予測可能なバッチ/queryウィンドウなど、ワークロードに繰り返しのパターンがある場合に使用します。

<Admonition type="info" title="Note">

Query CU の手動スケーリングは、すべてのプランでサポートされています。

レプリカの手動スケーリングは、Enterprise プラン以上でサポートされています。

自動スケーリングとスケジュールスケーリングは、Enterprise プラン以上でサポートされています。

</Admonition>

## 事前準備\{#before-you-start}

作業を始める前に、[クラスタースケーリングの計画](./plan-cluster-scaling) を参照して主要なスケーリングの概念を理解し、ワークロードに適したスケーリング方法を選択してください。

## スケジュールスケーリングの仕組み\{#how-scheduled-scaling-works}

スケジュールスケーリングは、定義したスケジュールに従ってクラスターリソースを変更します。各スケジュールには、時刻表現とターゲットリソース値が含まれます。

| リソース | スケジュールによる変更内容 | 使用する場合 |
| --- | --- | --- |
| Query CU | クラスターの Query CU 数を、スケジュールされたターゲット値に変更します。 | 定期的なピーク時にキャパシティを増やしたい場合、または予測可能な低トラフィック期間にキャパシティを減らしたい場合です。 |
| レプリカ | クラスターのレプリカ数を、スケジュールされたターゲット値に変更します。 | 定期的なトラフィックのピーク時に、クエリスループットまたは可用性を高める必要がある場合です。 |

スケジュールスケーリングは [動的スケーリング](./auto-scaling) とは異なります。スケジュールスケーリングは設定した時刻に実行されます。動的スケーリングは、ワークロードのメトリクスに基づいて、最小値と最大値の範囲内でリソースを自動的に調整します。

## スケジュールスケーリングを使用する場合\{#when-to-use-scheduled-scaling}

| シナリオ | 推奨されるスケジュール |
| --- | --- |
| 平日の業務時間帯にアプリケーションのトラフィックが増加します。 | 業務時間の開始前にスケールアップし、業務時間の終了後にスケールダウンするように、スケジュールスケーリングを設定します。 |
| 週末はワークロードが軽くなります。 | 週末にスケールダウンし、月曜日のトラフィックが始まる前にキャパシティを復元するように、スケジュールスケーリングを設定します。 |
| 定期的なバッチ検索、評価、分析ジョブを実行します。 | ジョブウィンドウの前にスケールアップし、ジョブの完了後にスケールダウンするように、スケジュールスケーリングを設定します。 |
| トラフィックのピークは予測可能ですが、メトリクスに基づく自動スケーリングは不要です。 | リソースを確実に変更するには、動的スケーリングの代わりにスケジュールスケーリングを使用します。 |

## Web コンソールでのスケジュールスケーリング設定\{#configure-scheduled-scaling-via-web-console}

スケジュール間の間隔は 30 分を超える必要があります。

### Query CU のスケジュールスケーリング\{#query-cu-scheduled-scaling}

<Supademo id="cmj8904vh05581w0jubkrtlqk" title=""  />

<Procedures>

1. **クラスター Details** ページに移動します。

1. **CU Settings** カードの **Scale** をクリックします。

1. スケジュールスケーリングを有効にします。

1. タイムゾーンとスケジュールを設定します。スケジュールの設定には、基本モードまたは詳細モード（cron 式の記述）のいずれかを使用できます。詳細モードで cron 式を記述する方法については、[cron 式の理解](./scheduled-scaling) を参照してください。

1. **Save** をクリックします。

</Procedures>

### レプリカのスケジュールスケーリング\{#replica-scheduled-scaling}

<Supademo id="cmd2s33ac35zhc4kjj2zemejj" title=""  />

<Procedures>

1. **クラスター Details** ページに移動します。

1. **Replica Settings** カードの **Scale** をクリックします。

1. スケジュールスケーリングを有効にします。

1. タイムゾーンとスケジュールを設定します。スケジュールの設定には、基本モードまたは詳細モード（cron 式の記述）のいずれかを使用できます。詳細モードで cron 式を記述する方法については、[cron 式の理解](./scheduled-scaling) を参照してください。

1. **Save** をクリックします。

</Procedures>

## RESTful API でのスケジュールスケーリング設定\{#configure-scheduled-scaling-via-restful-api}

RESTful API を使用すると、1 回の [Modify クラスター](/reference/restful/modify-cluster-v2) リクエストで、Query CU とレプリカの両方のスケジュールスケーリングを設定できます。

詳細モードで cron 式を記述する方法については、[cron 式の理解](./scheduled-scaling) を参照してください。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
  --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/modify" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "Accept: application/json" \
  --header "Content-Type: application/json" \
  -d '{
    "autoscaling": {
      "cu": {
        "schedules": [
          {
            "cron": "0 9 * * 1-5",
            "target": 2
          }
        ]
      },
      "replica": {
        "schedules": [
          {
            "cron": "0 9 * * 1-5",
            "target": 2
          }
        ]
      }
    }
  }'
```

## スケーリングの進行状況を確認する\{#view-scaling-progress}

スケーリングイベントがトリガーされると、Zilliz Cloud はジョブレコードを生成します。進行状況は Jobs ページで確認できます。

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトに移動します。

1. **Jobs** に移動します。

1. 対象クラスターのスケーリングジョブを見つけます。

1. ジョブのステータスを確認します。

</Procedures>

スケーリングジョブの進行中は、クラスターのステータスが `Modifying` になります。ジョブが成功すると、クラスターのステータスは `Running` に戻ります。

<Admonition type="info" title="Note">

スケーリングジョブの実行中は、Zilliz Cloud が以前の構成に基づいてクラスターへの課金を継続します。新しい Query CU またはレプリカの構成が課金に使用されるのは、スケーリングジョブが正常に完了した後だけです。これは、スケールアップとスケールダウンの両方の操作に適用されます。

</Admonition>

## FAQ\{#faq}

**2つのスケジュールが互いに近すぎる場合はどうなりますか？**

スケジュール間の間隔は 30 分を超える必要があります。頻繁にトリガーされるスケジュールや、互いに重複するスケジュールは作成しないでください。

**cron はどのタイムゾーンを使用しますか？**

cron スケジュールは、スケジュールスケーリングの設定時に選択したタイムゾーンで評価されます。
