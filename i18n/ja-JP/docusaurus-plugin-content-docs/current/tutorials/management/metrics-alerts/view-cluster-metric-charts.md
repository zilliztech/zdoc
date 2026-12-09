---
title: "メトリクスチャートの表示 | Cloud"
slug: /view-cluster-metric-charts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "メトリクスチャートを使用して、ベクトルデータベースまたは個別のコレクションのトラフィック、レイテンシ、リソース使用状況を追跡します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-view-cluster-metric-charts
sidebar_label: "メトリクスチャートの表示"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-cluster-metric-charts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# メトリクスチャートの表示

メトリクスチャートを使用して、ベクトルデータベースまたは個別のコレクションのトラフィック、レイテンシ、リソース使用状況を追跡します。

## クラスターチャート\{#cluster-charts}

このデモでは、クラスター一覧からクラスターを開き、**Key Metrics** でリクエストパフォーマンスを確認する方法を説明します。

<Supademo id="cmwu34ytl00lmqmq1do1j6xfd" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、**Serving クラスター** を選択します。

1. 調査するクラスターを探します。クラスターを比較するには、まず一覧の上部で **QPS**、**Latency (P99)**、または **Error Rate** を選択します。クラスター間で同じ列（Search、Query、Hybrid Search）の値を比較します。クラスター名を選択し、**Metrics** を開きます。

1. 時間範囲を選択します。最近のアクティビティには相対時間範囲を使用するか、インシデントに合わせて開始時刻と終了時刻を入力します。同じタイムスタンプのメトリクスを比較するには、**Sync Tooltips** をオンにして、チャート内のデータポイントにカーソルを合わせます。

1. 使用できるチャートはクラスタータイプによって異なります。Dedicated クラスターでは、概要を確認するためにまず **Key Metrics** から始めます。以下の表からチャートグループを選択するか、**All Metrics** を開いて使用可能なすべてのチャートを参照します。

    | チャートグループ | メトリクスの例と使用するタイミング |
    | --- | --- |
    | パフォーマンス | リクエスト量を追跡するには読み取り QPS を、リクエストにかかる時間を確認するにはレイテンシを、リクエストの失敗頻度を確認するには失敗率を確認します。 |
    | リソース | CPU 使用率を確認するには Query CU Computation を、クラスターがメモリまたはストレージの上限にどの程度近づいているかを確認するには Query CU Capacity を確認します。 |
    | データ | データ量の変化については Entity Count を、コレクション数の変化については コレクション Count（コレクション数）を確認します。 |

    定義、単位、クラスタータイプ別の可用性については、[resource metrics](./metrics-alerts-reference#resources)、[performance metrics](./metrics-alerts-reference#performance)、[data metrics](./metrics-alerts-reference#data) を参照してください。

</Procedures>

## コレクションチャート\{#collection-charts}

これらのチャートには、ベクトルデータベース内の 1つのコレクションのメトリクスが表示されます。

このデモでは、リソースツリーからコレクションを開き、QPS（Read）を使用して、読み取りリクエストレートが時間の経過とともにどのように変化するかを示します。

<Supademo id="cmwu3bdzt00q6qmq1j8730zt5" title=""  />

<Procedures>

1. **Serving クラスター** を開き、アプリケーションにサービスを提供しているクラスターを特定します。

1. 調査するコレクションのメトリクスチャートを開きます。

    - 名前がわかっている場合は、クラスターを開き、リソースツリーでデータベースを展開してコレクション名を選択し、**Metrics** を開きます。

    - To compare コレクション first, open **Collection Overview** using the icon next to the クラスター name.

        データベースを選択してから、**QPS**、**Latency (P99)**、または **Error Rate** を選択します。コレクション間で同じ列（Search、Query、Hybrid Search）の値を比較します。コレクション名を選択して、そのチャートを開きます。

1. コレクションのメトリクスが時間の経過とともにどのように変化するかを確認するには、時間範囲を選択します。概要を確認するには、まず **Key Metrics** から始めます。読み取り QPS、レイテンシ、失敗率を確認するには、**Performance** を開きます。エンティティ数を追跡するには、**Data** を開きます。

    コレクションレベルのリクエストメトリクスについては、[Performance](./metrics-alerts-reference#performance) を参照してください。エンティティ数については、[Data](./metrics-alerts-reference#data) を参照してください。

</Procedures>
