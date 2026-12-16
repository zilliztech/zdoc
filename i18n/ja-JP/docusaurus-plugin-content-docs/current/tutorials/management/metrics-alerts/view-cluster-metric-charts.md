---
title: "メトリクスチャートを表示する | Cloud"
slug: /view-cluster-metric-charts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "メトリクスチャートを使用して、ベクトルデータベースまたは個々のコレクションのトラフィック、レイテンシ、リソース使用量を追跡します。 | Cloud"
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

メトリクスチャートを使用すると、ベクトルデータベースまたは個々のコレクションのトラフィック、レイテンシ、リソース使用量を追跡できます。

## クラスターチャート\{#cluster-charts}

このデモでは、クラスターリストからクラスターを開き、**Key Metrics** でリクエストのパフォーマンスを確認する方法を示します。

<Supademo id="cmwu34ytl00lmqmq1do1j6xfd" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、**Serving クラスター** を選択します。

1. 確認するクラスターを見つけます。先にクラスターを比較するには、リストの上にある **QPS**、**Latency (P99)**、または **Error Rate** を選択します。クラスター間で同じ列（Search、Query、または Hybrid Search）の値を比較します。クラスター名を選択し、**Metrics** を開きます。

1. 時間範囲を選択します。最近のアクティビティには相対範囲を使用するか、インシデントに合わせて開始時刻と終了時刻を入力します。同じタイムスタンプのメトリクスを比較するには、**Sync Tooltips** をオンにして、チャート内のデータポイントにポインターを合わせます。

1. 利用可能なチャートはクラスタータイプによって異なります。Dedicated クラスターでは、まず **Key Metrics** で概要を確認します。以下の表からチャートグループを選択するか、**All Metrics** を開いて利用可能なすべてのチャートを参照します。

    | チャートグループ | メトリクスの例と使用する場面 |
    | --- | --- |
    | Performance | 読み取り QPS を確認してリクエスト量を追跡し、レイテンシを確認してリクエストにかかる時間を把握し、失敗率を確認してリクエストが失敗する頻度を把握します。 |
    | Resources | Query CU Computation で CPU 使用率を確認し、Query CU Capacity でクラスターがメモリまたはストレージの上限にどの程度近づいているかを確認します。 |
    | Data | データ量の変化については Entity Count を、コレクション数の変化については コレクション Count を確認します。 |

    定義、単位、クラスタータイプ別の可用性については、[resource metrics](./metrics-alerts-reference#resources)、[performance metrics](./metrics-alerts-reference#performance)、および [data metrics](./metrics-alerts-reference#data) を参照してください。

</Procedures>

## コレクションチャート\{#collection-charts}

これらのチャートは、ベクトルデータベース内の1つのコレクションのメトリクスを表示します。

このデモでは、リソースツリーからコレクションを開き、QPS（Read）を使用して、読み取りリクエスト率が時間の経過とともにどのように変化するかを示します。

<Supademo id="cmwu3bdzt00q6qmq1j8730zt5" title=""  />

<Procedures>

1. **Serving Clusters** を開き、アプリケーションにサービスを提供するクラスターを特定します。

1. 確認するコレクションのメトリクスチャートを開きます。

    - コレクション名がわかっている場合は、クラスターを開き、リソースツリーでクラスターのデータベースを展開し、コレクション名を選択して、**Metrics** を開きます。

    - 先にコレクションを比較するには、クラスター名の横にあるアイコンを使用して **Collection Overview** を開きます。

        データベースを選択し、**QPS**、**Latency (P99)**、または **Error Rate** を選択します。コレクション間で同じ列（Search、Query、または Hybrid Search）の値を比較します。コレクション名を選択して、そのチャートを開きます。

1. 時間範囲を選択して、コレクションのメトリクスが時間の経過とともにどのように変化するかを確認します。概要については、まず **Key Metrics** で確認します。読み取り QPS、レイテンシ、または失敗率を確認するには、**Performance** を開きます。エンティティ数を追跡するには、**Data** を開きます。

    コレクションレベルのリクエストメトリクスについては、[Performance](./metrics-alerts-reference#performance) を参照してください。エンティティ数については、[Data](./metrics-alerts-reference#data) を参照してください。

</Procedures>
