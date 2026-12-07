---
title: "Terraform プロバイダー | Cloud"
slug: /terraform-provider
sidebar_label: "Terraform プロバイダー"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz は、完全マネージドの Milvus サービスを提供し、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを効率化するとともに、Zilliz が提供するクラウドインフラストラクチャとお客様自身のインフラストラクチャを含む複雑なインフラストラクチャを構築・維持する必要をなくします。 | Cloud"
type: origin
token: BX6iwjUzLi7udfksJoxc7jK1nsW
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Terraform プロバイダー

Zilliz は、完全マネージドの Milvus サービスを提供し、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを効率化するとともに、Zilliz が提供するクラウドインフラストラクチャとお客様自身のインフラストラクチャを含む複雑なインフラストラクチャを構築・維持する必要をなくします。

[Zilliz Cloud Terraform プロバイダー](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) は、オープンソースの Infrastructure as Code（IaC）ソリューションであり、Zilliz Cloud リソースを動的に構築、変更、バージョン管理できます。使用する前に、適切な権限を持つ Zilliz Cloud API キーなど、適切な認証情報を使用してプロバイダーを構成する必要があります。すぐに使い始めるには、[スタートガイド](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start) から始めてください。

## 認証\{#authentication}

Terraform プロバイダーを使用する前に、管理するリソースに必要な権限を持つ Zilliz Cloud API キーを使用してプロバイダーを構成してください。アプリケーションと自動化されたワークフローでは、サービスアカウント API キーを使用してください。

サービスアカウント API キーを取得するには、次の手順に従います:

<Procedures>

1. [サービスアカウントを作成](./manage-service-accounts) し、Terraform の操作に必要なロールのみを割り当てます。

1. サービスアカウントの [API キーを作成](./manage-api-keys) します。キーが表示されたときにコピーまたはダウンロードし、安全に保管します。

1. API キーを使用するようにプロバイダーを構成します。

</Procedures>

API キーの管理とローテーションについては、[API キー](./manage-api-keys) を参照してください。

プロバイダーでは、次の引数を使用できます:

- `api_key`: 認証に使用する Zilliz Cloud API キーです。`ZILLIZCLOUD_API_KEY` 環境変数で指定することもできます。

- `host_address`: Zilliz Cloud コントロールプレーンのアドレスです。

- `region_id`: 一部のリソースで使用されるデフォルトのクラウドリージョンです。

- `qps` / `burst`: API 呼び出しのレート制限です。デフォルト値はそれぞれ 10.0 と 10 です。

## 管理可能なリソース\{#manageable-resources}

現在、このプロバイダーを使用して、次の種類のリソースを管理できます:

### クラスター\{#clusters}

[Zilliz Cloud クラスター](/docs/manage-cluster) は、Zilliz Cloud 上で動作する Milvus インスタンスです。Zilliz Cloud はクラスターを **Free**、**Serverless**、**Dedicated (Standard)**、**Dedicated (Enterprise)**、**On-Demand**、**Global**、**Bring Your Own Cloud (BYOC)** などの提供形態に分類しています。これらの提供形態の詳細については、[詳細なプラン比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

Zilliz Cloud Terraform プロバイダーを使用すると、任意の提供形態のクラスターを作成および管理できます。詳細については、以下のリソース、データソース、チュートリアルを参照してください:

<Admonition type="info" title="Notes">

Terraform プロバイダーを BYOC で使用する場合、サポートされるのは Dedicated クラスターと BYOC クラスターの種類のみです。BYOC プロジェクトでは、Free および Serverless クラスターの作成は利用できません。

</Admonition>

**リソース**

- [クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [On-Demand クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [グローバルクラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

**データソース**

- [クラスター（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster)

- [クラスター（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/clusters)

- [クラスターバージョン（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster_versions)

- [リージョン（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/regions)

- [クラウドプロバイダー（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cloud_providers)

**チュートリアル**

- [無料クラスターを作成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-free-cluster)

- [Serverless クラスターを作成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-serverless-cluster)

- [Dedicated クラスターを作成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-standard-cluster)

- [クラスターをスケール](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/scale-cluster)

- [固定 CU サイズから CU 自動スケーリングへの移行](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-cluster-autoscaling)

- [固定レプリカからレプリカ自動スケーリングへの移行](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-replica-autoscaling)

- [BYOC クラスターのカスタムバケットを構成する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)

- [既存のクラスターを Terraform 管理にインポートする](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)

### データベース\{#database}

Zilliz Cloud では、[データベース](/docs/database) はデータを整理および管理するための論理単位として機能します。データベースは Dedicated クラスターでのみ使用できます。クラスターを作成すると、デフォルトのデータベースが作成されます。Zilliz Cloud Terraform プロバイダーを使用してデータベースを管理する方法の詳細については、以下のリソースとデータソースを参照してください:

- [データベース（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [データベース（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### コレクションとエイリアス\{#collection-and-aliases}

[コレクション](/docs/manage-collections) は、固定された列と可変の行を持つ 2 次元テーブルです。各列はフィールドを表し、各行はエンティティを表します。Zilliz Cloud Terraform プロバイダーを使用してコレクションを管理する方法の詳細については、以下のリソースとデータソースを参照してください:

- [エイリアス（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [コレクション（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [エイリアス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [コレクション（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### パーティション\{#partition}

パーティションはコレクションのサブセットです。各パーティションは親コレクションと同じデータ構造を共有しますが、コレクション内のデータのサブセットのみを含みます。このページでは、パーティションを管理する方法について説明します。Zilliz Cloud Terraform プロバイダーを使用してパーティションを管理する方法の詳細については、以下のリソースとデータソースを参照してください:

- [パーティション（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [パーティション（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### インデックス\{#index}

Zilliz Cloud は、[AUTOINDEX](/docs/autoindex-explained) を使用して効率的な類似検索を実現します。また、ベクトル埋め込み間の距離を測定するために、**Cosine Similarity**（COSINE）、**Euclidean Distance**（L2）、**Inner Product**（IP）、**JACCARD**、**HAMMING** などの[メトリクスタイプ](/docs/search-metrics-explained)を提供します。AUTOINDEX はスカラーフィールドにも適用され、メタデータフィルタリングを高速化します。Zilliz Cloud Terraform プロバイダーを使用してインデックスを管理する方法の詳細については、以下のリソースとデータソースを参照してください:

- [インデックス（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [インデックス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### ユーザーとロール\{#users-and-roles}

Zilliz Cloud では、クラスターユーザーを作成し、クラスターロールを割り当てて権限を定義することで、データセキュリティを実現できます。ユーザーは、適切に構成された認証情報を持つデータベースユーザーを表し、一連のロールが割り当てられます。一方、ロールは一連の権限をカプセル化するエンティティであり、ユーザーに割り当てることができます。このセクションのリソースとデータソースを使用して、ロールベースのアクセス制御（RBAC）を実装できます。詳細については、以下のリソースとデータソースを参照してください:

- [ユーザー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [ユーザー（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [ロール（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [ロール（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### バックアップと復元\{#backup-and-restore}

プロバイダーを使用して、バックアップ頻度、保持期間、クロスリージョンコピーなど、クラスターの自動バックアップを構成できます。詳細については、以下のリソースを参照してください:

- [バックアップポリシー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### プロジェクト\{#projects}

プロジェクトは、Zilliz Cloud でクラスターとその関連リソースを整理する単位です。プロバイダーを使用してプロジェクトを作成および管理し、他のリソースに必要なプロジェクト ID を取得できます。詳細については、以下を参照してください:

- [プロジェクト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [プロジェクト（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Zilliz Cloud アカウントでプロジェクト ID を取得する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API キー\{#api-keys}

プロバイダーを使用して、スコープ付き権限を持つ共有 API キーを作成および管理できます。詳細については、以下のリソースを参照してください:

- [API キー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### プライベート接続\{#private-connectivity}

プロバイダーを使用して、プロジェクトのプライベートリンクエンドポイントとそのホワイトリストを管理し、VPC と Zilliz Cloud 間のプライベート接続を有効にできます。詳細については、以下を参照してください:

**リソース**

- [プライベートエンドポイント（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint)

- [プライベートエンドポイントホワイトリスト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint_whitelist)

**データソース**

- [プライベートエンドポイント（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoints)

- [プライベートエンドポイントサービス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoint_services)

- [BYOC VPC エンドポイントサービス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_vpc_endpoint_service)

**チュートリアル**

- [AWS PrivateLink を使用して Zilliz Cloud にプライベート接続する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/aws-privatelink)

### ボリューム\{#volumes}

プロバイダーを使用して、Zilliz Cloud プロジェクト内のボリュームを管理できます。詳細については、以下のリソースを参照してください:

- [ボリューム（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)
