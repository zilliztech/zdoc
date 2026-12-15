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
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/scale-global-cluster/source.md"

---

# グローバルクラスターのスケーリング

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）デプロイメントおよび BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、Google Cloud の `us-central1` リージョンと `us-east4` リージョンでは、リクエストに応じて利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

グローバルクラスターのスケーリングは、通常の Dedicated クラスターのスケーリングとは動作が異なります。一部のリソース設定はプライマリクラスターから一元的に制御されますが、その他の設定はクラスターごとに個別に構成されます。

このページでは、グローバルクラスターのスケーリング動作と、各リソースタイプのスケーリング方法について説明します。

## 事前準備\{#before-you-start}

- **Project Admin** であること。

## スケーリング動作の概要\{#scaling-behavior-overview}

次の表に、グローバルクラスターでサポートされるスケーリング動作の概要を示します。

| **リソース** | **プライマリクラスター** | **セカンダリクラスター** |
| --- | --- | --- |
| Query CU | サポートされています。<br/>すべてのスケーリング方法（手動、動的、スケジュール済み）を利用できます。 | プライマリに自動的に追従します。個別にスケーリングすることはできません。 |
| レプリカ | サポートされています。<br/>すべてのスケーリング方法（手動、動的、スケジュール済み）を利用できます。 | サポートされています。<br/>すべてのスケーリング方法（手動、動的、スケジュール済み）を利用できます。<br/>クラスターごとに個別に構成されます。 |

## Query CU のスケーリング\{#scale-query-cus}

Query CU のスケーリングは、プライマリクラスターレベルで制御されます。プライマリの Query CU 数を変更すると、Zilliz Cloud は新しい Query CU 数をすべてのセカンダリクラスターに自動的に適用します。セカンダリクラスターの Query CU を個別にスケーリングすることはできません。セカンダリクラスターの Query CU は常にプライマリと一致します。

Query CU のオートスケーリングポリシーとスケジュール済みスケーリングポリシーは、グローバルクラスターレベルで構成します。変更はプライマリに適用され、セカンダリクラスターに自動的に反映されます。一般的な構成手順については、[オートスケーリング](./auto-scaling) および [スケジュール済みスケーリング](./scheduled-scaling) を参照してください。

プライマリクラスターの Query CU のスケーリングは、通常の Dedicated クラスターと同じ手順に従います。詳細については、以下を参照してください。

- [手動スケーリング](./manual-scaling#scale-query-cu-manually)（Web コンソール）

- [動的スケーリング](./auto-scaling#via-web-console)（Web コンソール）

- [スケジュール済みスケーリング](./scheduled-scaling#query-cu-scheduled-scaling)（Web コンソール）

-  [Modify Global Cluster CU](/reference/restful/modify-global-cluster-cu-v2) (RESTful API)

### 考慮事項\{#considerations}

- 通常の Dedicated クラスターと同じ[リソース制限](./limits#cus) が適用されます（例：Query CU × Replica ≤ 10,240）。

- Query CU のスケーリング中、クラスターのステータスは Modifying に変わります。スケーリングの進行中は[スイッチオーバー](./switchover-and-failover#perform-a-switchover) がブロックされます。

- 緊急操作として、Query CU のスケーリング中でも[フェイルオーバー](./switchover-and-failover#perform-a-failover) をトリガーできますが、スケーリングタスクは失敗し、フェイルオーバーの完了後に再試行されます。

## レプリカのスケーリング\{#scale-replicas}

レプリカのスケーリングは、クラスターごとに個別に制御されます。グローバルクラスター内の各クラスター（プライマリとセカンダリ）は、リージョンのワークロードに合わせて異なるレプリカ数を設定できます。これにより、トラフィックの多いリージョンにはより多くのリソースを割り当て、他のリージョンでは過剰なプロビジョニングを避けられます。

レプリカのオートスケーリングポリシーとスケジュール済みスケーリングポリシーは、プライマリクラスターまたはセカンダリクラスターごとに個別に構成します。一般的な構成手順については、[オートスケーリング](./auto-scaling) および [スケジュール済みスケーリング](./scheduled-scaling) を参照してください。

以下は、各クラスターのレプリカを構成する例です。

| **クラスター** | **リージョン** | **レプリカ** | **理由** |
| --- | --- | --- | --- |
| プライマリ | us-west-2 | 2 | 中程度の読み取り + すべての書き込みトラフィック |
| セカンダリ_01 | eu-west-1 | 4 | ヨーロッパでの読み取りトラフィックが多い |
| セカンダリ_02 | ap-southeast-1 | 1 | トラフィックが少なく、災害復旧用のスタンバイのみ |

プライマリクラスターまたはセカンダリクラスターのレプリカのスケーリングは、通常の Dedicated クラスターと同じ手順に従います。詳細については、以下を参照してください。

- [手動スケーリング](./manual-scaling#scale-replica-manually)（Web コンソール）

- [動的スケーリング](./auto-scaling#via-web-console)（Web コンソール）

- [スケジュール済みスケーリング](./scheduled-scaling#replica-scheduled-scaling)（Web コンソール）

- [Modify Cluster Replica](/reference/restful/modify-cluster-replica-v2) (RESTful API)

### 考慮事項\{#considerations-1}

- 通常の Dedicated クラスターと同じ[レプリカ制限](./limits#replicas) が適用されます：

    - マルチレプリカを有効にするには、最低 8 CU が必要です。

    - レプリカの最大数は 10 です。

    - CU × Replica ≤ 10,240 です。

- レプリカのスケーリング中、グローバルクラスターでは[スイッチオーバー](./switchover-and-failover#perform-a-switchover) がブロックされます。

- レプリカのスケーリング中でも[フェイルオーバー](./switchover-and-failover#perform-a-failover) をトリガーできますが、スケーリングタスクは失敗し、フェイルオーバーの完了後に再試行されます。

## FAQ\{#faqs}

1. **プライマリクラスターとセカンダリクラスターで異なる数の Query CU を設定できますか？**

    いいえ。CU のスケーリングは常にプライマリで開始され、すべてのセカンダリが自動的に追従します。これにより、グローバルクラスター全体で一貫した容量が確保されます。

1. **異なるクラスターで異なるレプリカ数を設定できますか？**

    はい。レプリカのスケーリングはクラスターごとに完全に独立しています。これは、リージョンごとにトラフィックパターンが異なる場合に便利です。たとえば、トラフィックの多いリージョンではレプリカを増やし、スタンバイ専用のリージョンでは減らすことができます。

1. **スイッチオーバー後、スケーリング設定はどうなりますか？**

    スイッチオーバー後、Query CU のスケーリングは新しいプライマリクラスターを対象とします。各クラスターのレプリカ構成は変更されません。
