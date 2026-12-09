---
title: "メトリクスリファレンス | Cloud"
slug: /metrics-alerts-reference
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、組織のメトリクスと、ベクトルデータベースおよびそのコレクションのメトリクスについて説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-metrics-alerts-reference
sidebar_label: "メトリクスリファレンス"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/metrics-alerts-reference/source.md"

---

# メトリクスリファレンス

このページでは、組織のメトリクスと、ベクトルデータベースおよびそのコレクションのメトリクスについて説明します。

## 組織のメトリクス\{#organization-metrics}


組織のメトリクスは、Zilliz Cloud 組織のすべてのプロジェクトにわたる請求状況を示します。請求額、残高、クレジットまたは支払いカードが期限切れになるまでの残り時間を対象とします。金額は米ドルで表示されます。

| メトリクス | 説明 |
| --- | --- |
| Usage Amount in the Past Day (&#36;) | 過去 1 日間の使用料金の合計です。 |
| Credit Validity (day) | 無料クレジットが期限切れになるまでの日数です。 |
| Remaining Credits (&#36;) | 未使用の無料クレジットの残高です。 |
| Credit Card Validity (day) | 保存されている支払いカードが期限切れになるまでの日数です。 |
| Advance Pay Balance (&#36;) | 前払いアカウントに残っている資金です。 |



## Serving クラスターのメトリクス\{#serving-cluster-metrics}

These metrics apply to クラスター listed under **Serving クラスター** in the console. クラスター-level values cover the entire クラスター. コレクション-level values cover one コレクション. The charts available in the console depend on the cluster type.


### リソース\{#resources}


これらのメトリクスはクラスター全体を測定します。Query CU とレプリカのメトリクスは Dedicated クラスターに適用されます。Read vCU と Write vCU は Free クラスターと Serverless クラスターに適用されます。

| メトリクス | 説明 |
| --- | --- |
| Read vCUs (count) | 検索およびクエリ操作で消費される vCU です。このメトリクスではアラートを利用できません。 |
| Write vCUs (count) | insert、delete、upsert 操作で消費される vCU です。このメトリクスではアラートを利用できません。 |
| Query CU Computation (%) | クエリノードの CPU 使用量を、その CPU 上限に対する割合で示します。高い値が継続する場合は、クエリ実行が使用可能な CPU 上限に近づいていることを示します。 |
| Query CU Capacity (%) | ロード済みデータが使用するメモリの割合と、使用中のクラスターストレージクォータの割合のうち、高い方の値です。高い値が継続する場合は、これらのリソースの少なくとも 1つが上限に近づいていることを示します。 |
| Total Query CU (count) | レプリカあたりの Query CU 数にレプリカ数を掛けた値です。レプリカあたり 2 Query CU、レプリカが 2つある場合は、合計 4 Query CU になります。 |
| Replica (count) | クラスター内のレプリカ数です。 |
| Storage (GB) | データおよびインデックスで使用される永続ストレージです。*すべてのベクトルデータベースタイプに適用されます。* |



### パフォーマンス\{#performance}

各項目に制限が明記されていない限り、これらのメトリクスは、クラスターレベルとコレクションレベルの両方で、すべてのベクトルデータベースタイプに適用されます。


| メトリクス | 説明 |
| --- | --- |
| QPS（読み取り） | 操作別に分類された 1 秒あたりの読み取りリクエスト数です。各リクエストは、複数のクエリベクトルを含む場合でも 1 回としてカウントされます。 |
| QPS（書き込み） | insert、bulk insert、upsert、delete の各操作における 1 秒あたりの書き込みリクエスト数です。 |
| 1 秒あたりの検索 NQ | 1 秒あたりに検索リクエストに含まれるクエリベクトル数です。1つの検索リクエストに複数のベクトルを含めることができます。 |
| 書き込みスループット (エンティティ/sec) | 書き込み操作全体で 1 秒あたりに書き込まれるエンティティ数です。1つの書き込みリクエストで複数のエンティティが対象になる場合があります。 |
| 読み取りレイテンシ（ms） | 読み取りリクエストを送信してから応答を受信するまでの平均時間または 99 パーセンタイル（P99）時間です。 |
| 書き込みレイテンシ（ms） | 書き込みリクエストを送信してから応答を受信するまでの平均時間または 99 パーセンタイル（P99）時間です。 |
| 読み取りリクエストの失敗率（%） | 検索およびクエリを含む読み取りリクエストの報告失敗率を、パーセントで示します。 |
| 書き込みリクエストの失敗率（%） | 書き込みリクエストの報告失敗率を、パーセントで示します。 |
| スロークエリ数 (counts/min) | 1 分あたりのスロークエリ数です。デフォルトでは、レイテンシが 5 秒を超えるクエリがスロークエリと見なされます。*Enterprise または Business Critical プランの Dedicated クラスターが対象です。* |
| クラスターの書き込みパフォーマンス容量（%） | クラスターの書き込みレート上限に対する、現在の書き込みレートの割合です。値が 80% を超える場合は、書き込みレートを下げることを検討してください。*クラスターレベルのみです。Enterprise または Business Critical プランの Dedicated クラスターが対象です。* |
| flush 操作数 (counts/min) | 1 分あたりの flush 操作数です。flush が頻繁に実行されると、クラスターのパフォーマンスが低下する可能性があります。*クラスターレベルのみです。Enterprise または Business Critical プランの Dedicated クラスターが対象です。*（[Zilliz Cloud の制限事項](./limits#flush)） |
| キャッシュヒット率（%） | クエリ全体の平均キャッシュヒット率です。各クエリのヒット率は、（スキャンした総データ − スキャンしたコールドデータ）/ スキャンした総データです。*クラスターレベルのみです。階層型ストレージと Milvus 2.6.x を備えた Dedicated クラスターが対象です。* |



### データ\{#data}

これらのメトリクスはコレクション数とエンティティ数をカウントします。各項目に別段の指定がない限り、これらはすべてのベクトルデータベースタイプにわたってクラスター全体に適用されます。


| メトリクス | 説明 |
| --- | --- |
| コレクション数 | クラスター内のコレクション数です。 |
| エンティティ数 | 単一 insert と bulk insert を含め、クラスターまたはコレクションに挿入されたエンティティ数です。*個々のコレクションでも利用できます。* |
| ロード済みエンティティ数（概算） | ロード済みエンティティ数の概算です。*Dedicated クラスターが対象です。個々のコレクションでも利用できます。* |
| アンロード済みコレクション数 | 現在アンロードされている、クラスター内のコレクション数です。*Enterprise または Business Critical プランの Dedicated クラスターが対象です。* |



## 関連トピック\{#related-topics}

- [メトリクスチャートを表示する](./view-cluster-metric-charts)
