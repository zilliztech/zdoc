---
title: "手動スケーリング | Cloud"
slug: /manual-scaling
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "必要なターゲットリソース構成がわかっている場合に、手動スケーリングで Dedicated ベクトルデータベースのサイズを変更できます。Query CU を増減してクラスター容量を調整するか、レプリカを増減してクエリのスループットと可用性を調整できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manual-scaling
sidebar_label: "手動スケーリング"
sidebar_position: 55
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manual-scaling/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 手動スケーリング

必要なターゲットリソース構成がわかっている場合に、手動スケーリングで Dedicated ベクトルデータベースのサイズを変更できます。Query CU を増減してクラスター容量を調整するか、レプリカを増減してクエリのスループットと可用性を調整できます。

手動スケーリングは、本番リリース、負荷テスト、移行期間、予測可能なトラフィック増加、トラフィック減少後の 1 回限りのコスト最適化など、計画された変更に適しています。

手動スケーリングはベクトルデータベースにのみ適用されます。Lake-Search は、リクエストが到着すると自動的にスケールし、アイドル状態になるとゼロにスケールバックします。

<Admonition type="info" title="Note">

Query CU の手動スケーリングは、すべてのプランでサポートされています。

レプリカの手動スケーリングは、Enterprise プラン以上でサポートされています。

オートスケーリングとスケジュールスケーリングは、Enterprise プラン以上でサポートされています。

</Admonition>

## 事前準備\{#before-you-start}

作業を始める前に、[クラスタースケーリングの計画](./plan-cluster-scaling) を参照して、スケーリングの主要な概念を理解し、ワークロードに適したスケーリング方法を選択してください。

## Web コンソールでの手動スケーリング\{#manual-scaling-via-web-console}

### Query CU を手動でスケーリングする\{#scale-query-cu-manually}

<Supademo id="cmd2r0jc634jlc4kju69onxyh" title=""  />

<Procedures>

1. **クラスター Details** ページに移動します。

1. **Query** **CU Settings** カードの **Scale** をクリックします。

1. スケーリング方法として **Manual** を選択し、希望する新しい Query CU サイズを設定します。

1. **Save** をクリックします。

</Procedures>


### レプリカを手動でスケーリングする\{#scale-replica-manually}

<Supademo id="cmd2rwczv35ktc4kjyxwa5xwr" title=""  />

<Procedures>

1. **クラスター Details** ページに移動します。

1. **Replica Settings** カードの **Scale** をクリックします。

1. スケーリング方法として **Manual** を選択し、希望する新しいレプリカ数を設定します。

1. **Save** をクリックします。

</Procedures>


## RESTful API による手動スケーリング\{#manual-scaling-via-restful-api}

RESTful API を使用すると、1 回の [Modify クラスター](/reference/restful/modify-cluster-v2) リクエストで Query CU とレプリカを手動でスケーリングできます。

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
    "cuSize": 2,
    "replica": 2
}'
```

## スケーリングの進行状況を確認する\{#view-scaling-progress}

手動スケーリングリクエストが送信されると、Zilliz Cloud はジョブレコードを作成します。

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトに移動します。

1. **Jobs** に移動します。

1. 対象クラスターのスケーリングジョブを探します。

1. ジョブのステータスを確認します。

</Procedures>

スケーリングジョブの実行中、クラスターのステータスは `Modifying` です。ジョブが成功すると、クラスターのステータスは `Running` に戻ります。

## FAQ\{#faq}

**新しい構成の課金はいつ開始されますか？**

新しい構成の課金は、スケーリングジョブが正常に完了した後にのみ開始されます。ジョブがまだ実行中の場合、または完了しない場合、課金は以前の構成に基づいたままです。

**スケールダウンが許可されない場合はどうなりますか？**

対象の Query CU サイズが現在のデータ量、コレクション数、またはパーティション数をサポートできない場合、スケールダウンリクエストが失敗することがあります。その場合は、現在のサイズを維持するか、より大きなターゲット構成を選択してください。

**手動スケーリング、スケジュールスケーリング、動的スケーリングのどれを使用すべきですか？**

いつ、どの程度スケーリングするかを正確に把握している場合は、手動スケーリングを使用してください。定期的に繰り返されるトラフィックパターンには、スケジュールスケーリングを使用してください。予測できないワークロードで、Zilliz Cloud が設定済みの範囲内でリソースを自動的に調整すべき場合は、動的スケーリングを使用してください。
