---
title: "メトリクスチャートを表示する | BYOC"
slug: /view-cluster-metric-charts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "メトリクスチャートを使用して、ベクトルデータベースまたは個別のコレクションのトラフィック、レイテンシ、リソース使用量を追跡します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-view-cluster-metric-charts
sidebar_label: "メトリクスチャートを表示する"
sidebar_position: 38
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-cluster-metric-charts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# メトリクスチャートを表示する

メトリクスチャートを使用して、ベクトルデータベースまたは個別のコレクションのトラフィック、レイテンシ、リソース使用量を追跡します。

## クラスターチャート\{#cluster-charts}

このデモでは、クラスター一覧からクラスターを開き、Key Metrics でリクエストパフォーマンスを確認する方法を示します。

<Supademo id="cmwu34ytl00lmqmq1do1j6xfd" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、**Serving クラスター** を選択します。

1. 確認するクラスターを見つけます。クラスターを先に比較する場合は、一覧の上にある **QPS**、**Latency (P99)**、または **Error Rate** を選択します。クラスター間で同じ列（Search、Query、Hybrid Search）の値を比較します。クラスター名を選択し、**Metrics** を開きます。

1. 時間範囲を選択します。最近のアクティビティには相対範囲を使用するか、インシデントに合わせて開始時刻と終了時刻を入力します。同じタイムスタンプのメトリクスを比較するには、**Sync Tooltips** をオンにし、チャート内のデータポイントにカーソルを合わせます。

1. 使用可能なチャートはクラスタータイプによって異なります。Dedicated クラスターでは、まず **Key Metrics** で概要を確認します。以下の表からチャートグループを選択するか、**All Metrics** を開いて、使用可能なすべてのチャートを参照します。

    | チャートグループ | メトリクスの例と使用する場面 |
    | --- | --- |
    | Performance | 読み取り QPS を確認してリクエスト量を追跡し、レイテンシを確認してリクエストにかかる時間を把握し、失敗率を確認してリクエストが失敗する頻度を把握します。 |
    | Resources | Query CU Computation を確認して CPU 使用量を把握し、Query CU Capacity を確認して、クラスターがメモリまたはストレージの上限にどの程度近いかを把握します。 |
    | Data | Entity Count を確認してデータ量の変化を把握し、コレクション Count を確認してコレクション数の変化を把握します。 |

    定義、単位、クラスタータイプごとの利用可否については、[resource metrics](./metrics-alerts-reference#resources)、[performance metrics](./metrics-alerts-reference#performance)、[data metrics](./metrics-alerts-reference#data) を参照してください。

</Procedures>

## コレクションチャート\{#collection-charts}

これらのチャートには、ベクトルデータベース内の1つのコレクションのメトリクスが表示されます。

このデモでは、リソースツリーからコレクションを開き、QPS (Read) を使用して、読み取りリクエスト率が時間の経過とともにどのように変化するかを示します。

<Supademo id="cmwu3bdzt00q6qmq1j8730zt5" title=""  />

<Procedures>

1. **Serving クラスター** を開き、アプリケーションを提供しているクラスターを見つけます。

1. 確認するコレクションのメトリクスチャートを開きます。

    - 名前がわかっている場合は、クラスターを開き、リソースツリーでそのデータベースを展開し、コレクション名を選択して、**Metrics** を開きます。

    - コレクションを先に比較する場合は、クラスター名の横にあるアイコンを使用して **コレクション Overview** を開きます。

        データベースを選択し、**QPS**、**Latency (P99)**、または **Error Rate** を選択します。コレクション間で同じ列（Search、Query、Hybrid Search）の値を比較します。コレクション名を選択して、そのチャートを開きます。

1. 時間範囲を選択して、コレクションのメトリクスが時間の経過とともにどのように変化するかを確認します。概要を確認するには、まず **Key Metrics** から開始します。読み取り QPS、レイテンシ、または失敗率を確認するには、**Performance** を開きます。エンティティ数を追跡するには、**Data** を開きます。

    コレクションレベルのリクエストメトリクスについては、[Performance](./metrics-alerts-reference#performance) を参照してください。エンティティ数については、[Data](./metrics-alerts-reference#data) を参照してください。

</Procedures>
