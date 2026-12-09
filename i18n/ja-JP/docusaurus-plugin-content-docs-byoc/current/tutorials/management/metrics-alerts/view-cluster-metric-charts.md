---
title: "メトリックチャートの表示 | BYOC"
slug: /view-cluster-metric-charts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "ベクトルデータベースまたは個々のコレクションのトラフィック、レイテンシ、リソース使用量を追跡するには、メトリクスチャートを使用します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-view-cluster-metric-charts
sidebar_label: "メトリックチャートの表示"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-cluster-metric-charts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# メトリックチャートの表示

ベクトルデータベースまたは個々のコレクションのトラフィック、レイテンシ、リソース使用量を追跡するには、メトリクスチャートを使用します。

## クラスターチャート\{#cluster-charts}

このデモでは、クラスターリストからクラスターを開き、Key Metrics でリクエストパフォーマンスを確認する方法を示します。

<Supademo id="cmwu34ytl00lmqmq1do1j6xfd" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、**Serving クラスター** を選択します。

1. 調査対象のクラスターを見つけます。先にクラスターを比較するには、リストの上で **QPS**、**Latency (P99)**、または **Error Rate** を選択します。クラスター間で、同じ列（Search、Query、Hybrid Search）の値を比較します。クラスター名を選択し、**Metrics** を開きます。

1. 時間範囲を選択します。最近のアクティビティには相対時間範囲を使用するか、インシデントに合わせて開始時刻と終了時刻を入力します。同じタイムスタンプのメトリクスを比較するには、**Sync Tooltips** をオンにして、チャート内のデータポイントにカーソルを合わせます。

1. 利用可能なチャートはクラスタータイプによって異なります。Dedicated クラスターでは、まず **Key Metrics** で概要を確認します。以下の表からチャートグループを選択するか、**All Metrics** を開いて利用可能なすべてのチャートを参照します。

    | チャートグループ | メトリクスの例と使用するタイミング |
    | --- | --- |
    | Performance | 読み取り QPS でリクエスト量を、レイテンシでリクエストにかかる時間を、失敗率でリクエストが失敗する頻度を確認します。 |
    | Resources | Query CU Computation で CPU 使用量を、Query CU Capacity でクラスターがメモリまたはストレージの上限にどの程度近づいているかを確認します。 |
    | Data | データ量の変化については Entity Count を、コレクション数の変化については コレクション Count（コレクション数）を確認します。 |

    定義、単位、クラスタータイプ別の可用性については、[resource metrics](./metrics-alerts-reference#resources)、[performance metrics](./metrics-alerts-reference#performance)、[data metrics](./metrics-alerts-reference#data) を参照してください。

</Procedures>

## コレクションチャート\{#collection-charts}

これらのチャートは、ベクトルデータベース内の1つのコレクションのメトリクスを示します。

このデモでは、リソースツリーからコレクションを開き、QPS (Read) を使用して、読み取りリクエストレートが時間の経過とともにどのように変化するかを示します。

<Supademo id="cmwu3bdzt00q6qmq1j8730zt5" title=""  />

<Procedures>

1. **Serving クラスター** を開き、アプリケーションにサービスを提供するクラスターを特定します。

1. 調査するコレクションのメトリクスチャートを開きます。

    - 名前がわかっている場合は、クラスターを開き、リソースツリーでデータベースを展開してコレクション名を選択し、**Metrics** を開きます。

    - To compare コレクション first, open **Collection Overview** using the icon next to the クラスター name.

        データベースを選択してから、**QPS**、**Latency (P99)**、または **Error Rate** を選択します。コレクション間で、同じ列（Search、Query、Hybrid Search）の値を比較します。コレクション名を選択して、そのチャートを開きます。

1. 時間範囲を選択して、コレクションのメトリクスが時間の経過とともにどのように変化するかを確認します。まず **Key Metrics** で概要を確認します。読み取り QPS、レイテンシ、失敗率を確認するには、**Performance** を開きます。エンティティ数を追跡するには、**Data** を開きます。

    コレクションレベルのリクエストメトリクスについては、[Performance](./metrics-alerts-reference#performance) を参照してください。エンティティ数については、[Data](./metrics-alerts-reference#data) を参照してください。

</Procedures>
