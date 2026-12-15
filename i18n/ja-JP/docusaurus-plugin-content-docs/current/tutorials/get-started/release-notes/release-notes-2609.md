---
title: "2026年9月 リリースノート | Cloud"
slug: /release-notes-2609
sidebar_label: "2026年9月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: O1kHwD3jsioeD1km983cCRx7ndh
sidebar_position: 5
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年9月 リリースノート

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-09-03**

    </div>

    <div>

        ## カスタムロールと SCIM プロビジョニングによるアクセス制御の強化\{#enhanced-access-control-with-custom-roles-and-scim-provisioning}

        Zilliz Cloud は、組織ロールとプロジェクトロールを分離し、カスタムプロジェクトロールを定義できるようにするとともに、SCIM を通じて ID プロバイダーからユーザーとグループをプロビジョニングするようになりました。これにより、各レベルで最小権限のアクセスを付与し、組織の状況に合わせて維持できます。

        - **組織ロールとプロジェクトロールの分離:** 組織ロール（Organization Owner、Billing Admin、Public）は、組織の設定と請求を管理します。プロジェクトロール（Project Admin、Data Admin、Data Operator、Data Viewer）は、プロジェクト内のクラスターとデータを管理します。ユーザーまたはグループは複数のロールを保持でき、有効な権限はそれらの和集合になります。詳細は、[アクセス制御の概要](/docs/access-control-overview) を参照してください。

        - **カスタムプロジェクトロール:** 定義済みのテンプレートからロールを作成し、プラットフォーム、コンピュート、データアクセスの権限を組み合わせて、コンピュートとデータアクセスのスコープをプロジェクト内のすべてのクラスターまたは特定のクラスターに設定できます。詳細は、[プラットフォームロールの管理](/docs/manage-platform-roles) および [プラットフォームリソースの権限リファレンス](/docs/platform-privileges) を参照してください。

        - **グループベースのロール割り当て:** ID プロバイダーから同期されたグループに組織ロールとプロジェクトロールを割り当てることで、アクセス権がチームのメンバーシップに連動します。詳細は、[SCIM 同期グループの表示](/docs/view-scim-synced-groups) を参照してください。

        - **Okta および Microsoft Entra による SCIM プロビジョニング:** ID プロバイダーからユーザー、グループ、グループメンバーシップをプロビジョニングします。SCIM は ID のみを同期し、ロールは Zilliz Cloud で割り当てます。詳細は、[SCIM プロビジョニングの概要](/docs/scim-provisioning-overview)、[Okta を使用した SCIM プロビジョニングの構成](/docs/configure-scim-provisioning-with-okta)、[Microsoft Entra を使用した SCIM プロビジョニングの構成](/docs/configure-scim-provisioning-with-microsoft-entra) を参照してください。

        - **RESTful API によるロール管理:** ロールの一覧表示、カスタムプロジェクトロールの作成、メンバーおよびグループに対するロールの付与や取り消しをプログラムから実行できるため、自動化ワークフローでコンソールと同じモデルを利用できます。詳細は、[Role Management API Reference](/reference/restful/list-cloud-roles-v2) を参照してください。

        - **刷新された Access Control ページ:** Members、Groups、Project Roles の各タブに加え、組織ロールと任意のプロジェクトアクセスを 1 ステップで設定できる Invite Member フローがあります。詳細は、[プラットフォームユーザーの管理](/docs/manage-platform-users) を参照してください。

        <Admonition type="info" title="Notes">

        - **Organization Owner はプロジェクトへのアクセスを継承しなくなりました。** 組織ロールが対象とするのは、組織の設定、メンバー、請求、認証のみになりました。Organization Owner がプロジェクトのリソースを管理またはアクセスするには、プロジェクトロールが必要です。プロジェクトを作成した Organization Owner には、そのプロジェクトの Project Admin ロールが自動的に付与されます。
        
        - **既存の Organization Owner のアクセスは維持されます。** このリリースより前にアクセスできていたすべてのプロジェクトで、Project Admin ロールが付与されています。このリリース以降に他のメンバーが作成したプロジェクトについては、Web コンソールから、または **API 経由で** プロジェクトロールを明示的に割り当ててください。
        
        - **既存のロール割り当ては自動的にマッピングされます。** Admin は Data Admin に、Read-Write は Data Operator に、Read-Only は Data Viewer になります。特定のクラスターに限定された割り当ては、同じ制限を持つカスタムロールになります。有効な権限は変わりません。
        
        - **対応が必要になるのは、ロール管理を自動化している場合だけです。** Terraform または API でロールを管理している場合は、Organization Owner にプロジェクトロールを明示的に割り当て、新しいロール名を使用するようにワークフローを更新してください。

        </Admonition>

        ## Dedicated クラスターのスローログ\{#slow-logs-for-dedicated-clusters}

        Enterprise プロジェクトの Dedicated クラスターでは、低速な Search、Hybrid Search、Query リクエストを記録し、追加費用なしで Storage Integration を通じてご自身のオブジェクトストレージに配信できるようになりました。

        - **しきい値の設定:** 実行時間が設定したしきい値（デフォルトは 150 ms）を超えるすべてのリクエストをログに記録します。変更は新しいエントリにすぐに適用されます。

        - **ご利用のバケットへの配信:** Storage Integration とディレクトリを選択します。ログは、JSON Lines ファイルとして `/<cluster-id>/slow/<date>/` 配下に書き込まれます。

        - <strong>分析に利用できるフィールド:</strong>  タイムスタンプ、実行時間、データベース、コレクション、SDK とバージョン、クライアント IP、Trace ID、ステータスが含まれており、下流での可観測性と分析に活用できます。

        詳細は、Slow Logs の設定および Slow Logs Reference を参照してください。

        ## クラスター作成時のレプリカとオートスケーリング\{#replicas-and-autoscaling-at-cluster-creation}

        Dedicated クラスターまたは Global クラスターの作成時に、レプリカ数と Query CU のオートスケーリング範囲を設定できるようになりました。クラスターの稼働後にこれらを調整する必要はありません。

        - **Dedicated クラスター:** Enterprise プロジェクトでは、Query CU のオートスケーリングがデフォルトで有効になっており、最小値と最大値を設定できます。レプリカ数も選択できます。複数のレプリカを使用するには 8 CU 以上が必要です。

        - **Global クラスター:** コンソールまたは Create Global クラスター API を使用して、プライマリクラスターでオートスケーリングを構成し、プライマリクラスターと各セカンダリクラスターに異なるレプリカ数を設定します。

        詳細は、[クラスターの作成](/docs/create-cluster) および [Global クラスターの作成](/docs/create-global-cluster) を参照してください。

        ## リージョンを考慮したプロジェクトナビゲーション\{#region-aware-project-navigation}

        Web コンソールでプロジェクトのリソースがリージョンごとに整理されるようになり、マルチリージョンプロジェクトを扱いやすくなりました。

        - **プロジェクトレベルのリージョンセレクター:** クラスター、Volumes、Backups、Lake-Search、API Playground の各ページでは、一度に 1 つのリージョンが表示され、選択内容はプロジェクトごとに保持されます。

        - **Project Settings ページ:** プロジェクトの情報とバインドされているすべてのリージョンを確認し、1 か所からリージョンを追加できます。刷新された Create Project ダイアログと Add Region ダイアログには、クラウドプロバイダーと各リージョンでサポートされるクラスタータイプが表示されます。

        - **クラスター作成の迅速化:** Create Cluster では現在のリージョンが事前に選択されます。Business Critical プロジェクトでは、作成中に新しいリージョンを自動的に追加できます。

        - **マルチリージョンプロジェクトからのリージョンの削除** — Business Critical プロジェクトでは、クラスター、ボリューム、バックアップ、統合が存在しなくなったリージョンを、コンソールまたは API から削除できるようになりました。少なくとも 1 つのリージョンは残す必要があります。BYOC プロジェクトでは利用できません。

        詳細は、[プロジェクトの管理](/docs/manage-projects) を参照してください。

        ## 機能強化\{#enhancements}

        - **Lake-Search のインプレースサイズ変更** — コンソールまたは Update Lake-Search API から、既存の Lake-Search のクエリ CU 数に加えて、名前、説明、自動一時停止間隔も変更できるようになりました。詳細は、[Lake-Search の管理](/docs/manage-lake-search-clusters) を参照してください。

        - **デフォルトプロジェクトの削除** — デフォルトプロジェクトも、クラスターやボリュームなどが存在しなくなれば、他のプロジェクトと同様に削除できるようになりました。詳細は、[プロジェクトの管理](/docs/manage-projects) を参照してください。

        - **コンソールでのコレクションエイリアスの管理** — コレクションリストと Overview ページにエイリアスが表示されるようになり、SDK を呼び出さずに Actions メニューからエイリアスを作成、変更、削除できます。詳細は、[コレクションの管理（コンソール）](/docs/manage-collections-console) を参照してください。

        - **移行のソースとターゲットの選択がより明確に** — クラスター間移行ウィザードで、ソース側とターゲット側それぞれで選択したプロジェクトに基づいてクラスターがフィルタリングされ、有効なソースクラスターとターゲットクラスターのみが表示されるようになりました。詳細は、[オフライン移行](/docs/offline-migration) を参照してください。

        - **ログ転送失敗に関するプロジェクトアラート** — Audit Log、Access Log、Slow Log の転送失敗に対するプロジェクトアラートを作成できるようになりました。転送が失敗すると、Zilliz Cloud は設定済みの受信者に通知し、問題を迅速に特定できるようにします。Audit Log の請求は自動的に一時停止され、転送が復旧すると再開されます。詳細は、[プロジェクトアラートの管理](/docs/manage-project-alerts) を参照してください。

        - **BYOC 向け Lake-Search** — BYOC プロジェクトでは、Serving Clusters の下にある新しい Lake-Search エントリから Data Plane ごとに Lake-Search を有効にし、ご自身のクラウドアカウント内で Lake-Search、外部コレクション、プロジェクトデータベースを使用できるようになりました。詳細は、[Lake-Search での検索クイックスタート](/docs/byoc/quick-start-to-on-demand-search)、[Lake-Search データベース](/docs/byoc/on-demand-database)、[外部コレクションの管理（コンソール）](/docs/byoc/manage-external-collections-console) を参照してください。

    </div>

</Grid>
