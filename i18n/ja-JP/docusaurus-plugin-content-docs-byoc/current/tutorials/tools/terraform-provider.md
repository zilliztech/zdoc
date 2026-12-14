---
title: "Terraform Provider | BYOC"
slug: /terraform-provider
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz は、セキュリティを考慮してベクトル検索アプリケーションのデプロイとスケーリングを効率化するフルマネージドの Milvus サービスを提供しており、Zilliz が提供するクラウドインフラストラクチャとユーザー自身のクラウドインフラストラクチャの両方を含め、複雑なインフラストラクチャを構築および維持する必要をなくします。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-terraform-provider
sidebar_label: "Terraform Provider"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/terraform-provider/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Terraform Provider

Zilliz は、セキュリティを考慮してベクトル検索アプリケーションのデプロイとスケーリングを効率化するフルマネージドの Milvus サービスを提供しており、Zilliz が提供するクラウドインフラストラクチャとユーザー自身のクラウドインフラストラクチャの両方を含め、複雑なインフラストラクチャを構築および維持する必要をなくします。

[Zilliz Cloud Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) は、Zilliz Cloud リソースを動的に構築、変更、バージョン管理できるオープンソースの Infrastructure as Code（IaC）ソリューションです。使用する前に、適切な権限を持つ Zilliz Cloud API キーなど、適切な認証情報を使用してプロバイダーを構成する必要があります。すぐに開始するには、[Getting Started guide](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start) から始めてください。

## 認証\{#authentication}

Terraform Provider を使用する前に、管理対象のリソースに必要な権限を持つ Zilliz Cloud API キーを使用して構成してください。アプリケーションおよび自動化ワークフローでは、サービスアカウントの API キーを使用します。

サービスアカウントの API キーを取得するには、次の手順を実行します。



<Procedures>

1. [サービスアカウントを作成](/docs/byoc/manage-service-accounts)し、Terraform オペレーションに必要なロールのみを割り当てます。

1. サービスアカウントの [API キーを作成](/docs/byoc/manage-api-keys)します。キーが表示されたら、コピーまたはダウンロードして安全に保管します。

1. API キーを使用するようにプロバイダーを構成します。

</Procedures>

API キーの管理とローテーションについては、[API キー](/docs/byoc/manage-api-keys) を参照してください。


プロバイダーは次の引数を受け入れます。

- `api_key`: 認証に使用する Zilliz Cloud API キーです。`ZILLIZCLOUD_API_KEY` 環境変数を使用して指定することもできます。

- `host_address`: Zilliz Cloud コントロールプレーンのアドレスです。

- `region_id`: 一部のリソースで使用されるデフォルトのクラウドリージョンです。

- `qps` / `burst`: API 呼び出しのレート制限を制御します。デフォルトはそれぞれ 10.0 と 10 です。


コレクションの操作、検索、クエリなどのデータプレーン操作を実行するには、対象クラスターのユーザー名とパスワードをコロンで区切った `username:password` 形式の文字列を、クラスターアクセストークンとして使用する必要があります。

以下に示すリソースのうち、クラスター、ユーザーとロール、および BYOC プロジェクトのリソースには Zilliz Cloud API を使用します。また、データベース、コレクションとエイリアス、パーティション、およびインデックスのリソースにはクラスターアクセストークンを使用します。


## 管理可能なリソース\{#manageable-resources}

現在、このプロバイダーを使用して次の種類のリソースを管理できます。

### クラスター\{#clusters}

[Zilliz Cloud クラスター](/docs/manage-cluster)は、Zilliz Cloud 上で動作する Milvus インスタンスです。Zilliz Cloud はクラスターを **Free**、**Serverless**、**Dedicated (Standard)**、**Dedicated (Enterprise)**、**On-Demand**、**Global**、**Bring Your Own Cloud (BYOC)** などのさまざまなオファリングに分類します。これらのオファリングの詳細については、[詳細なプラン比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

Zilliz Cloud Terraform Provider を使用すると、任意のオファリングのクラスターを作成および管理できます。詳細については、以下のリソース、データソース、およびチュートリアルを参照してください。

<Admonition type="info" title="Notes">

BYOC で Terraform Provider を使用する場合、サポートされるのは Dedicated クラスタータイプと BYOC クラスタータイプのみです。BYOC プロジェクトでは、Free クラスターおよび Serverless クラスターの作成は利用できません。

</Admonition>

**リソース**

- [クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [On-Demand クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [Global クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

**データソース**

- [クラスター（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster)

- [クラスター（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/clusters)

- [クラスターバージョン（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster_versions)

- [リージョン（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/regions)

- [クラウドプロバイダー（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cloud_providers)

**チュートリアル**

- [Free クラスターを作成する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-free-cluster)

- [Serverless クラスターを作成する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-serverless-cluster)

- [Dedicated クラスターを作成する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-standard-cluster)

- [クラスターをスケールする](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/scale-cluster)

- [固定 CU サイズから CU オートスケーリングへの移行](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-cluster-autoscaling)

- [固定レプリカからレプリカオートスケーリングへの移行](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-replica-autoscaling)

- [BYOC クラスター用のカスタムバケットを構成する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)

- [既存のクラスターを Terraform 管理にインポートする](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)


Azure BYOC プロジェクトの各クラスターに事前に作成したストレージコンテナをバインドする手順の詳細については、[カスタムバケットの使用](./use-custom-bucket-azure) を参照してください。


### データベース\{#database}

Zilliz Cloud では、[データベース](/docs/database)はデータを整理および管理するための論理単位として機能します。データベースは Dedicated クラスターでのみ使用できます。クラスターを作成すると、デフォルトのデータベースが作成されます。Zilliz Cloud Terraform Provider を使用してデータベースを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [データベース（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [データベース（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### コレクションとエイリアス\{#collection-and-aliases}

[コレクション](/docs/manage-collections)は、固定された列と可変の行を持つ 2 次元テーブルです。各列はフィールドを表し、各行はエンティティを表します。Zilliz Cloud Terraform Provider を使用してコレクションを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [エイリアス（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [コレクション（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [エイリアス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [コレクション（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### パーティション\{#partition}

パーティションはコレクションのサブセットです。各パーティションは親コレクションと同じデータ構造を共有しますが、コレクション内のデータのサブセットのみを含みます。このページでは、パーティションの管理方法について説明します。Zilliz Cloud Terraform Provider を使用してパーティションを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [パーティション（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [パーティション（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### インデックス\{#index}

Zilliz Cloud は、効率的な類似検索を可能にするために [AUTOINDEX](/docs/autoindex-explained) を使用します。また、ベクトル埋め込み間の距離を測定するための次の[メトリックタイプ](/docs/search-metrics-explained)：**Cosine Similarity**（COSINE）、**Euclidean Distance**（L2）、**Inner Product**（IP）、**JACCARD**、**HAMMING** も提供します。AUTOINDEX はスカラーフィールドにも適用され、メタデータフィルタリングを高速化します。Zilliz Cloud Terraform Provider を使用してインデックスを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [インデックス（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [インデックス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### ユーザーとロール\{#users-and-roles}

Zilliz Cloud では、クラスターユーザーを作成してクラスターロールを割り当て、権限を定義することで、データセキュリティを実現できます。ユーザーは、適切に構成された認証情報を持つデータベースユーザーを表し、一連のロールが割り当てられます。一方、ロールは一連の権限をカプセル化するエンティティであり、ユーザーに割り当てることができます。このセクションのリソースおよびデータソースを使用して、ロールベースのアクセス制御（RBAC）を実装できます。詳細については、以下のリソースおよびデータソースを参照してください。

- [ユーザー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [ユーザー（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [ロール（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [ロール（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### バックアップと復元\{#backup-and-restore}

プロバイダーを使用すると、バックアップ頻度、保持期間、リージョン間コピーなど、クラスターの自動バックアップを構成できます。詳細については、以下のリソースを参照してください。

- [バックアップポリシー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### プロジェクト\{#projects}

プロジェクトは、Zilliz Cloud でクラスターとその関連リソースを整理する単位です。プロバイダーを使用すると、プロジェクトを作成および管理し、他のリソースで必要なプロジェクト ID を取得できます。詳細については、以下を参照してください。

- [プロジェクト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [プロジェクト（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Zilliz Cloud アカウントでのプロジェクト ID の取得](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API キー\{#api-keys}

プロバイダーを使用すると、スコープ付き権限を持つ共有 API キーを作成および管理できます。詳細については、以下のリソースを参照してください。

- [API キー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### プライベート接続\{#private-connectivity}

プロバイダーを使用すると、プロジェクトのプライベートリンクエンドポイントとその許可リストを管理し、VPC と Zilliz Cloud 間のプライベート接続を実現できます。詳細については、以下を参照してください。

**リソース**

- [プライベートエンドポイント（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint)

- [プライベートエンドポイント許可リスト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint_whitelist)

**データソース**

- [プライベートエンドポイント（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoints)

- [プライベートエンドポイントサービス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoint_services)

- [BYOC VPC エンドポイントサービス（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_vpc_endpoint_service)

**チュートリアル**

- [AWS PrivateLink を使用した Zilliz Cloud へのプライベート接続](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/aws-privatelink)

### ボリューム\{#volumes}

プロバイダーを使用すると、Zilliz Cloud プロジェクト内のボリュームを管理できます。詳細については、以下のリソースを参照してください。

- [ボリューム（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)


### BYOC プロジェクト\{#byoc-projects}

Zilliz Cloud は、組織が Zilliz Cloud のインフラストラクチャに依存せず、独自のクラウドアカウントでアプリケーションとデータをホストできる BYOC ソリューションも提供しています。BYOC ソリューションは、クロスアカウント権限を通じてユーザーに代わって Zilliz Cloud がインフラストラクチャリソースを管理することを許可するかどうかに応じて、BYOC モードまたは BYOC-I モードでデプロイできます。詳細については、[BYOC の概要](/docs/byoc/byoc-intro) を参照してください。

Zilliz Cloud Terraform Provider を使用すると、BYOC プロジェクトまたは BYOC-I プロジェクトを作成し、VPC 内に関連するデータプレーンリソースをデプロイできます。詳細については、以下のリソース、データソース、およびチュートリアルを参照してください。

**リソース**

- [BYOC プロジェクト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_project)

- [BYOC-I プロジェクト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project)

- [BYOC-I プロジェクトエージェント（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_agent)

- [BYOC-I プロジェクト設定（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/byoc_i_project_settings)

**データソース**

- [BYOC-I プロジェクト設定（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_i_project_settings)

- [外部 ID（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/external_id)

- [GCP サービスアカウント（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/gcp_service_account)

**チュートリアル**

- [Terraform を使用した BYOC プロジェクトの作成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-project)

- [Terraform を使用した BYOC-I プロジェクトの作成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-i-project)

- [AWS BYOC プロジェクト設定用のリソースの準備](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-aws-byoc)

- [GCP BYOC プロジェクト設定用のリソースの準備](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/prepare-resources-for-gcp-byoc)

- [BYOC クラスターのクライアント側暗号化（CSE）の構成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-aws-cse-for-byoc-cluster)

- [BYOC 環境での Milvus クラスターの管理](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/managing-milvus-in-byoc)

