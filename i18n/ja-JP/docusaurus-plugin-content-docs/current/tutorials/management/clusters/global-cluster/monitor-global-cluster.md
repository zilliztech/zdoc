---
title: "グローバルクラスターの監視 | Cloud"
slug: /monitor-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、グローバルクラスターの正常性、レプリケーションステータス、パフォーマンスを監視する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-monitor-global-cluster
sidebar_label: "グローバルクラスターの監視"
sidebar_position: 111
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/monitor-global-cluster/source.md"

---

# グローバルクラスターの監視

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）デプロイメントおよび BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、リクエストに応じて Google Cloud の `us-central1` および `us-east4` リージョンでも利用できます。Microsoft Azure では利用できません。

</FeatureNote>

このページでは、グローバルクラスターの正常性、レプリケーションステータス、パフォーマンスを監視する方法について説明します。

## グローバルトポロジー\{#global-topology}

グローバルクラスターページの **Global Topology** カードでは、グローバルクラスターの構成と正常性をリアルタイムで確認できます。

![GbpRw8cuyhmqKLbVHmUcUugenNb](https://zdoc-images.s3.us-west-2.amazonaws.com/GbpRw8cuyhmqKLbVHmUcUugenNb.png)

グローバルトポロジーカードには、次の情報が表示されます。

- プライマリークラスターと、それぞれのリージョンおよびレプリカ数情報を含むすべてのセカンダリークラスターが表示されます。

- 各クラスターの現在のステータスが表示されます。

- プライマリークラスターと各セカンダリークラスター間の同期ステータスおよび遅延が表示されます。

このビューは、スイッチオーバーなどの操作を実行する前に、すべてのセカンダリークラスターが同期され、正常な状態であることを確認するために使用します。

## クラスターステータス\{#cluster-status}

グローバルクラスター内の各クラスターは、次のいずれかのステータスを報告します。

| **ステータス** | **説明** | **アクション** |
| --- | --- | --- |
| CREATING | クラスターをプロビジョニングしています。フェイルオーバー後に再構築または自動再作成されるセカンダリークラスターにも適用されます。 | プロビジョニングが完了するまで待ちます。 |
| RUNNING | クラスターは正常に動作しています。 | なし。 |
| ABNORMAL | プライマリークラスターで問題が検出されました。 | 問題を調査します。プライマリーに到達できない場合は、[フェイルオーバー](./switchover-and-failover) の開始を検討します。必要に応じて、[サポート](http://support.zilliz.com/) に問い合わせてください。 |
| SWITCHING | スイッチオーバーまたはフェイルオーバーを実行しています。プライマリーロールを移行しています。 | 操作が完了するまで待ちます。追加のスイッチオーバーを開始しないでください。 |

## 同期ラグ\{#synchronization-lag}

同期ラグは、プライマリークラスターでコミットされた書き込みがセカンダリークラスターで利用可能になるまでの遅延を測定します。**Global Topology** タブでは、各セカンダリークラスターの同期ラグを監視できます。

- 通常の条件下では、同期ラグは数秒程度です。

- 書き込み負荷が高い場合や大規模な一括インポート中は、ラグが一時的に増加することがあります。

次の表は、同期ラグのレベルと推奨されるアクションについて説明します。

| **同期ラグ** | **意味** |
| --- | --- |
| 5 秒未満 | 正常です。セカンダリークラスターはほぼ最新の状態です。 |
| 5-30 秒 | 上昇しています。[スイッチオーバー](./switchover-and-failover#perform-a-switchover) は引き続き許可されています。増加が継続していないか監視してください。 |
| 30 秒超 | [スイッチオーバー](./switchover-and-failover#perform-a-switchover) はブロックされます。書き込み負荷またはセカンダリークラスターの正常性を調査してください。スイッチオーバーを試みる前に根本原因を解決してください。 |
| 180 秒超 | 重大です。[フェイルオーバー](./switchover-and-failover#perform-a-failover) の RPO リスクが高くなります。直ちに調査する必要があります。 |

同期ラグが高いときに [フェイルオーバー](./switchover-and-failover#perform-a-failover) を実行すると、新しいプライマリークラスターに最新の書き込みが欠落している可能性があります。潜在的なデータ損失量（RPO）は、フェイルオーバー時点の同期ラグと同じです。

## クラスターのメトリクスとアラート\{#cluster-metrics-and-alerts}


グローバルクラスター内の各クラスターは、プライマリーとセカンダリーの両方とも、通常の Dedicated クラスターと同じメトリクスを公開します。これらのメトリクスは、クラスターの詳細ページで表示できます。また、これらのメトリクスに対するアラートを作成したり、外部の監視システムにエクスポートしたりできます。詳細は、[Metrics Reference](/docs/metrics-alerts-reference) を参照してください。
