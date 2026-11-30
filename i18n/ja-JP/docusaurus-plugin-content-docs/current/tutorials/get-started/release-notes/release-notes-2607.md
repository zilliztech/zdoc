---
title: "2026年7月 リリースノート | Cloud"
slug: /release-notes-2607
sidebar_label: "2026年7月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(プレースホルダー) | Cloud"
type: origin
token: CUuywySLVil4MKkmYZecUl9snLg
sidebar_position: 4
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年7月 リリースノート

<Grid columnSize="2" widthRatios="15,84">

    <div>

        **2026-07-30**

    </div>

    <div>

        ## 機能強化\{#enhancements}

        - **Hugging Face 埋め込みモデル** — Bring Your Own Key 統合を通じて、Hugging Face がモデルプロバイダーとして利用可能になりました。詳細は、[Hugging Face](./hugging-face) を参照してください。

        - **BYOC 向け ベクトル Lakebase の利用**: BYOC 組織は、オンデマンド利用を有効にすることで、コミット済みの vCPU 容量を超えてスケーリングを継続できるようになりました。コミット済み容量を超える使用量は vCPU-分単位で計測され、Usage ページと請求書ページに反映されます。詳細は、[BYOC の請求を理解する](/docs/byoc/understand-byoc-billing) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="15,84">

    <div>

        **2026-07-15**

    </div>

    <div>

        ## BYOC が Storage Integration と External Volume をサポート\{#byoc-supports-storage-integrations-and-external-volumes}

        BYOC が Storage Integration と External Volume をサポートするようになりました。クロスアカウント認可を通じてオブジェクトストレージバケットを統合し、External Volume として設定できるようになりました。

        - **IAM ベースの認可:** 長期的なクラウド認証情報を埋め込むことなく、IAM を通じてバケットアクセスを認可します。

        詳細は、[Integrate with AWS S3](./integrate-with-aws-s3) および [External Volumes](./external-volume) を参照してください。

        ## BYOC がクラスターアクセス用の API Key をサポート\{#byoc-supports-api-key-for-cluster-access}

        API Key を使用して、クラスターエンドポイント経由でクラスターにアクセスできるようになりました。クラスターレベルのきめ細かなアクセス制御を備えたカスタマイズされた API Key もサポートされています。

        詳細は、[API Keys](/docs/byoc/manage-api-keys) を参照してください。

        ## ベクトル Lakebase のコレクションレベルメトリクス\{#collection-level-metrics-for-vector-lakebase}

        ベクトル Lakebase は、Web コンソールでレイテンシと QPS を含むコレクションレベルのパフォーマンスメトリクスを公開するようになりました。これにより、ワークロードの動作を切り分け、個々のコレクションをより正確にトラブルシューティングできます。

        詳細は、[Metrics Reference](./metrics-alerts-reference) を参照してください。

        ## ベクトル Lakebase データベースと有料ボリュームのストレージおよびストレージリクエストの課金\{#storage-and-storage-request-billing-for-vector-lakebase-databases-and-paid-volumes}

        ベクトル Lakebase は、AWS 上の ベクトル Lakebase データベースのストレージ容量を計測し、課金するようになりました。ストレージリクエストは、ベクトル Lakebase データベースと有料ボリュームの両方に対して課金され、コストに寄与するストレージリソースと操作をより明確に把握できます。

        詳細は、[ベクトル Lakebase Cost](./vector-lakebase-cost) および [ストレージリクエストコスト](./storage-request-cost) を参照してください。

        ## RESTful API による Storage Integration の管理\{#manage-storage-integrations-through-restful-apis}

        Storage Integration を RESTful API を通じてプログラムで管理できるようになりました。この API は、統合の作成、一覧表示、詳細の取得、検証、削除をサポートし、RESTful API、CLI、Terraform 全体で自動化ワークフローを整合させます。

        詳細は、[Storage Integration Operations](/reference/restful/storage-integration-operations-v2) および [Integrate with AWS S3](./integrate-with-aws-s3) を参照してください。

        ## ユーザーとロールへの説明の追加\{#add-descriptions-to-users-and-roles}

        クラスターユーザーとロールの説明を追加および表示できるようになり、権限の識別と管理が容易になりました。説明の更新は API と監査ログからも利用できます。

        詳細は、以下のドキュメントを参照してください。

        - [クラスターユーザーの管理（コンソール）](./cluster-users)

        - [クラスターユーザーの管理（SDK）](./cluster-users-sdk)

        - [クラスターロールの管理（コンソール）](./cluster-roles)

        - [クラスターロールの管理（SDK）](./cluster-roles-sdk)

        ## 機能強化\{#enhancements}

        - **グローバルクラスター:** グローバルクラスターは、自動化ワークフロー向けに RESTful API と Terraform の両方をサポートするようになりました。

        - **ベクトル Lakebase Search の Azure 可用性の拡大:** マネージドコレクションを備えた ベクトル Lakebase Search が Azure East US で利用できるようになりました。詳細は、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) および [ベクトル Lakebase](/docs/on-demand-cluster) を参照してください。

        - **スケール上限の引き上げ:** 最大レプリカ数が 100 になり、Dedicated Query CU の上限が 2,048 になりました。詳細は、[Zilliz Cloud Limits](./limits) を参照してください。

        - **ベクトル Lakebase の自動サスペンドのカスタマイズ:** クラスターの作成後に、ベクトル Lakebase の自動サスペンド間隔を更新できるようになりました。これにより、ワークロードパターンの変化に応じて、クエリの準備状態とアイドル時のコンピューティングコストのバランスをより細かく制御できます。詳細は、[ベクトル Lakebase](/docs/on-demand-cluster) を参照してください。

        - **機能ガイダンスの改善:** 製品内の新しいガイダンスにより、CMEK、グローバルクラスター、Cross-Region Backup を見つけて設定しやすくなりました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="15,84">

    <div>

        **2026-07-06**

    </div>

    <div>

        ## GCP で BYOC-I が利用可能に\{#byoc-i-now-available-on-gcp}

        Zilliz Cloud **Bring Your Own Cloud Infrastructure (BYOC-I)** が **Google Cloud Platform (GCP)** をサポートするようになりました。

        - **セキュリティの強化:** BYOC-I により、Kubernetes API をパブリックインターネットに公開する必要がなくなります。

        - **高度な柔軟性:** BYOC-I では、公式の Terraform Provider を通じて、より広範なカスタムネットワーク設定を利用できます。企業のニーズに合わせてカスタマイズできるようになりました。

        詳細は、手順ごとのマニュアルガイドについては [Deploy BYOC-I on GCP](/docs/byoc/deploy-byoc-i-gcp)、IaC 自動化については [Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs) を参照してください。

        ## 機能強化\{#enhancements}

        - **ベクトル Lakebase の利用可能リージョンの拡大** — ベクトル Lakebase がすべての AWS リージョンで利用できるようになり、Serving Dedicated がサポートするリージョンと整合しています。

    </div>

</Grid>
