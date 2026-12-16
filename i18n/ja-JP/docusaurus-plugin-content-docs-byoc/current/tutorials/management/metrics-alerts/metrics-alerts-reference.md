---
title: "メトリクスリファレンス | BYOC"
slug: /metrics-alerts-reference
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、組織のメトリクスと、ベクトルデータベースおよびそのコレクションのメトリクスについて説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-metrics-alerts-reference
sidebar_label: "メトリクスリファレンス"
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/metrics-alerts-reference/source.md"

---

# メトリクスリファレンス

このページでは、組織のメトリクスと、ベクトルデータベースおよびそのコレクションのメトリクスについて説明します。

## 組織のメトリクス\{#organization-metrics}



組織のメトリクスは、ライセンスの有効性、ライセンス対象の CPU コア使用量、および組織内のすべてのプロジェクトにわたる請求を対象とします。金額は米ドルで表示されます。

| メトリクス | 説明 |
| --- | --- |
| License Validity (day) | 組織のライセンスが期限切れになるまでの残り日数です。更新のしきい値は 60 日未満です。ライセンスが期限切れになると、クラスターの作成とスケーリングが制限される場合があります。 |
| License Core Usage (%) | 使用中の CPU コア数を、ライセンス対象のコア数に対する割合で示します。70% を超える値は、容量に近づいていることを示します。100% の場合は、ライセンス対象のすべてのコアが使用されています。 |
| Usage Amount in the Past Day (&#36;) | 過去 1 日間の使用料金の合計です。 |
| Credit Validity (day) | 無料クレジットが期限切れになるまでの日数です。 |
| Remaining Credits (&#36;) | 未使用の無料クレジットの残高です。 |
| Credit Card Validity (day) | 保存されている支払いカードが期限切れになるまでの日数です。 |
| Advance Pay Balance (&#36;) | 前払いアカウントに残っている資金です。 |


## Serving クラスターのメトリクス\{#serving-cluster-metrics}

これらのメトリクスは、コンソールの **Serving クラスター** に一覧表示されるクラスターに適用されます。クラスターレベルの値はクラスター全体を対象とします。コレクションレベルの値は 1 つのコレクションを対象とします。コンソールで使用できるチャートは、クラスタータイプによって異なります。


### Pod & container resources\{#pod-and-container-resources}

これらの BYOC メトリクスは、Pod とそのコンテナの CPU、メモリ、ネットワーク使用量を測定します。

| メトリクス | 説明 |
| --- | --- |
| CPU Usage (core) | Pod が使用する CPU コア数です。 |
| CPU Usage Rate for Limit (%) | Pod の CPU 使用量を、Pod の CPU 上限に対する割合で示します。 |
| Memory Usage (MB) | キャッシュを除く、Pod 内のコンテナが使用するメモリです。 |
| Memory Usage Rate for Limit (%) | Pod のメモリ使用量を、Pod のメモリ上限に対する割合で示します。 |
| Network Inbound Flow (Mbps) | Pod への受信ネットワークトラフィックをメガビット/秒で示します。 |
| Network Outbound Flow (Mbps) | Pod からの送信ネットワークトラフィックをメガビット/秒で示します。 |


### Resources\{#resources}



これらのメトリクスはクラスター全体を測定します。Query CU とレプリカのメトリクスは BYOC クラスターに適用されます。

| メトリクス | 説明 |
| --- | --- |
| Query CU Computation (%) | クエリノードの CPU 使用量を、CPU 上限に対する割合で示します。高い値が継続する場合は、クエリ実行が使用可能な CPU 上限に近づいていることを示します。 |
| Query CU Capacity (%) | ロード済みデータが使用するメモリの割合と、使用中のクラスターストレージクォータの割合のうち、高い方の値です。高い値が継続する場合は、これらのリソースの少なくとも 1つが上限に近づいていることを示します。 |
| Total Query CU (count) | レプリカあたりの Query CU 数にレプリカ数を掛けた値です。レプリカあたり 2 Query CU、レプリカが 2つある場合は、合計 4 Query CU になります。 |
| Replica (count) | クラスター内のレプリカ数です。 |
| Storage (GB) | データとインデックスに使用される永続ストレージです。*すべてのベクトルデータベースタイプに適用されます。* |


### Performance\{#performance}

各項目に制限が明記されていない限り、これらのメトリクスは、クラスターレベルとコレクションレベルの両方で、すべてのベクトルデータベースタイプに適用されます。



| メトリクス | 説明 |
| --- | --- |
| QPS (Read) | 操作別に分類された 1 秒あたりの読み取りリクエスト数です。各リクエストは、複数のクエリベクトルを含む場合でも 1 回としてカウントされます。 |
| QPS (Write) | insert、bulk insert、upsert、delete の各操作における 1 秒あたりの書き込みリクエスト数です。 |
| Search NQ per Second | 1 秒あたりに検索リクエストに含まれるクエリベクトル数です。1 つの検索リクエストに複数のベクトルを含めることができます。 |
| Write Throughput (Entities/sec) | 書き込み操作全体で 1 秒あたりに書き込まれるエンティティ数です。1 つの書き込みリクエストで複数のエンティティが対象になる場合があります。 |
| Latency (Read) (ms) | 読み取りリクエストを送信してから応答を受信するまでの平均時間または 99 パーセンタイル（P99）時間です。 |
| Latency (Write) (ms) | 書き込みリクエストを送信してから応答を受信するまでの平均時間または 99 パーセンタイル（P99）時間です。 |
| Request Failure Rate (Read) (%) | 検索およびクエリを含む読み取りリクエストについて報告される失敗率を、パーセントで示します。 |
| Request Failure Rate (Write) (%) | 書き込みリクエストについて報告される失敗率を、パーセントで示します。 |
| Slow Query Count (counts/min) | 1 分あたりのスロークエリ数です。デフォルトでは、レイテンシが 5 秒を超えるクエリがスロークエリと見なされます。*BYOC クラスターで利用できます。* |
| クラスター Write Performance Capacity (%) | クラスターの書き込みレート上限に対する、現在の書き込みレートの割合です。値が 80% を超える場合は、書き込みレートを下げることを検討してください。*クラスターレベルのみです。BYOC クラスターで利用できます。* |
| Number of Flush Operations (counts/min) | 1 分あたりの flush 操作数です。flush が頻繁に実行されると、クラスターのパフォーマンスが低下する可能性があります。*クラスターレベルのみです。BYOC クラスターで利用できます。*（[Zilliz Cloud の制限事項](./limits#flush)） |
| Cache Hit Rate (%) | クエリ全体の平均キャッシュヒット率です。各クエリのヒット率は、（スキャンした総データ − スキャンしたコールドデータ）/ スキャンした総データです。*クラスターレベルのみです。階層型ストレージと Milvus 2.6.x を備えた BYOC クラスターが対象です。* |


### Data\{#data}

これらのメトリクスは、コレクションとエンティティをカウントします。各項目に別段の指定がない限り、すべてのベクトルデータベースタイプにわたって、クラスター全体に適用されます。



| メトリクス | 説明 |
| --- | --- |
| コレクション Count | クラスター内のコレクション数です。 |
| Entity Count | 単一 insert と bulk insert を含め、クラスターまたはコレクションに挿入されたエンティティ数です。*個々のコレクションでも利用できます。* |
| Loaded Entities (Approx.) | ロード済みエンティティ数の概算です。*BYOC クラスターが対象です。個々のコレクションでも利用できます。* |
| Number of Unloaded コレクション | 現在アンロードされている、クラスター内のコレクション数です。*BYOC クラスターで利用できます。* |


## 関連トピック\{#related-topics}

- [メトリクスチャートの表示](./view-cluster-metric-charts)
