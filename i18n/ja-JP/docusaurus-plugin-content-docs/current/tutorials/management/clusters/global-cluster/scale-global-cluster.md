---
title: "グローバルクラスターのスケーリング | Cloud"
slug: /scale-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "グローバルクラスターのスケーリングは、通常の Dedicated クラスターのスケーリングとは動作が異なります。一部のリソース設定はプライマリクラスターから一元的に制御され、その他の設定はクラスターごとに個別に構成されます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-scale-global-cluster
sidebar_label: "グローバルクラスターのスケーリング"
sidebar_position: 101
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/scale-global-cluster/source.md"

---

# グローバルクラスターのスケーリング

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、Google Cloud の `us-central1` および `us-east4` リージョンでは、リクエストに応じて利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

グローバルクラスターのスケーリングは、通常の Dedicated クラスターのスケーリングとは動作が異なります。一部のリソース設定はプライマリクラスターから一元的に制御され、その他の設定はクラスターごとに個別に構成されます。

このページでは、グローバルクラスターのスケーリング動作と、各リソースタイプのスケール方法について説明します。

## 事前準備\{#before-you-start}

- **Project Admin** であること。

## スケーリング動作の概要\{#scaling-behavior-overview}

次の表は、グローバルクラスターでサポートされているスケーリング動作の概要を示しています。

| **リソース** | **プライマリクラスター** | **セカンダリクラスター** |
| --- | --- | --- |
| クエリ CU | サポートされています。<br/>手動、動的、スケジュール済みのすべてのスケーリング方法を利用できます。 | プライマリに自動追従します。個別にスケールすることはできません。 |
| レプリカ | サポートされています。<br/>手動、動的、スケジュール済みのすべてのスケーリング方法を利用できます。 | サポートされています。<br/>手動、動的、スケジュール済みのすべてのスケーリング方法を利用できます。<br/>クラスターごとに個別に構成されます。 |

## クエリ CU をスケールする\{#scale-query-cus}

クエリ CU のスケーリングは、プライマリクラスターレベルで制御されます。プライマリのクエリ CU 数を変更すると、Zilliz Cloud は新しいクエリ CU 数をすべてのセカンダリクラスターに自動的に適用します。セカンダリクラスターのクエリ CU を個別にスケールすることはできません。セカンダリクラスターのクエリ CU は常にプライマリと一致します。

グローバルクラスターレベルで、クエリ CU のオートスケーリングポリシーとスケジュールされたスケーリングポリシーを構成します。変更はプライマリに適用され、セカンダリクラスターに自動的に反映されます。一般的な構成ガイダンスについては、[オートスケーリング](./auto-scaling) および [スケジュールされたスケーリング](./scheduled-scaling) を参照してください。

プライマリクラスターのクエリ CU のスケーリングは、通常の Dedicated クラスターと同じ手順に従います。詳細については、次を参照してください。

- [手動スケーリング](./manual-scaling#scale-query-cu-manually)（Web コンソール）

- [動的スケーリング](./auto-scaling#via-web-console)（Web コンソール）

- [スケジュールされたスケーリング](./scheduled-scaling#query-cu-scheduled-scaling)（Web コンソール）

- [Modify Global Cluster CU](/reference/restful/modify-global-cluster-cu-v2)（RESTful API）

### 考慮事項\{#considerations}

- 通常の Dedicated クラスターと同じ[リソース制限](./limits#cus)が適用されます（例：クエリ CU × レプリカ ≤ 10,240）。

- クエリ CU のスケーリング中、クラスターのステータスは Modifying に変わります。スケーリングの進行中は、[スイッチオーバー](./switchover-and-failover#perform-a-switchover) がブロックされます。

- クエリ CU のスケーリング中は、緊急操作として[フェイルオーバー](./switchover-and-failover#perform-a-failover) をトリガーすることもできますが、スケーリングタスクは失敗し、フェイルオーバーの完了後に再試行されます。

## レプリカをスケールする\{#scale-replicas}

レプリカのスケーリングは、クラスターごとに個別に制御されます。グローバルクラスター内の各クラスター（プライマリおよびセカンダリ）は、それぞれのリージョンのワークロードに合わせて異なるレプリカ数を持つことができます。これにより、トラフィックの多いリージョンに多くのリソースを割り当て、他のリージョンでは過剰なプロビジョニングを避けることができます。

プライマリまたはセカンダリの各クラスターについて、レプリカのオートスケーリングポリシーとスケジュールされたスケーリングポリシーを個別に構成します。一般的な構成ガイダンスについては、[オートスケーリング](./auto-scaling) および [スケジュールされたスケーリング](./scheduled-scaling) を参照してください。

次の表は、各クラスターのレプリカ構成の例です。

| **クラスター** | **リージョン** | **レプリカ** | **理由** |
| --- | --- | --- | --- |
| プライマリ | us-west-2 | 2 | 中程度の読み取りとすべての書き込みトラフィック |
| Secondary_01 | eu-west-1 | 4 | ヨーロッパの読み取りトラフィックが多い |
| Secondary_02 | ap-southeast-1 | 1 | トラフィックが少なく、災害復旧用のスタンバイ専用 |

プライマリまたはセカンダリクラスターのレプリカのスケーリングは、通常の Dedicated クラスターと同じ手順に従います。詳細については、次を参照してください。

- [手動スケーリング](./manual-scaling#scale-replica-manually)（Web コンソール）

- [動的スケーリング](./auto-scaling#via-web-console)（Web コンソール）

- [スケジュールされたスケーリング](./scheduled-scaling#replica-scheduled-scaling)（Web コンソール）

- [Modify Cluster Replica](/reference/restful/modify-cluster-replica-v2)（RESTful API）

### 考慮事項\{#considerations-1}

- 通常の Dedicated クラスターと同じ[レプリカ制限](./limits#replicas)が適用されます：

    - マルチレプリカを有効にするには、最低 8 CU が必要です。

    - 最大レプリカ数は 10 です。

    - CU × レプリカ ≤ 10,240

- レプリカのスケーリング中は、グローバルクラスターで[スイッチオーバー](./switchover-and-failover#perform-a-switchover) がブロックされます。

- レプリカのスケーリング中も、緊急操作として[フェイルオーバー](./switchover-and-failover#perform-a-failover) をトリガーできますが、スケーリングタスクは失敗し、フェイルオーバーの完了後に再試行されます。

## FAQ\{#faqs}

1. **プライマリクラスターとセカンダリクラスターで異なる数のクエリ CU を設定できますか？**

    いいえ。CU のスケーリングは常にプライマリで開始され、すべてのセカンダリが自動的に追従します。これにより、グローバルクラスター全体で一貫した容量が確保されます。

1. **異なるクラスターで異なるレプリカ数を設定できますか？**

    はい。レプリカのスケーリングはクラスターごとに完全に独立しています。これは、リージョンごとにトラフィックパターンが異なる場合に便利です。たとえば、トラフィックの多いリージョンではレプリカを増やし、スタンバイ専用のリージョンでは減らすことができます。

1. **スイッチオーバー後、スケーリング設定はどうなりますか？**

    スイッチオーバー後、クエリ CU のスケーリング対象は新しいプライマリクラスターになります。各クラスターのレプリカ構成は変更されません。
