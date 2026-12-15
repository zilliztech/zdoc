---
title: "Terraform Provider | クラウド"
slug: /terraform-provider
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz はフルマネージドの Milvus サービスを提供しており、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを効率化し、Zilliz が提供するクラウドインフラストラクチャーとお客様自身のインフラストラクチャーの両方を含む複雑なインフラストラクチャーを構築および維持する必要をなくします。 | クラウド"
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

Zilliz はフルマネージドの Milvus サービスを提供しており、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを効率化し、Zilliz が提供するクラウドインフラストラクチャーとお客様自身のインフラストラクチャーの両方を含む複雑なインフラストラクチャーを構築および維持する必要をなくします。

[Zilliz Cloud Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) は、Zilliz Cloud リソースを動的に構築、変更、バージョン管理できるオープンソースの Infrastructure as Code（IaC）ソリューションです。使用する前に、適切な権限を持つ Zilliz Cloud API キーなどの正しい認証情報を使用してプロバイダーを構成する必要があります。迅速に稼働を開始するには、[Getting Started guide](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start) から始めてください。

## 認証\{#authentication}

Terraform プロバイダーを使用する前に、管理するリソースに必要な権限を持つ Zilliz Cloud API キーを使用して構成してください。アプリケーションと自動化ワークフローでは、サービスアカウント API キーを使用してください。

サービスアカウント API キーを取得するには、次の手順を実行します。


<Procedures>

1. [サービスアカウントを作成](/docs/manage-service-accounts)し、Terraform オペレーションに必要なロールのみを割り当てます。

1. サービスアカウント用の [API キーを作成](/docs/manage-api-keys)します。キーが表示されたらコピーまたはダウンロードし、安全に保管します。

1. API キーを使用するようにプロバイダーを構成します。

</Procedures>

API キーの管理とローテーションについては、[API キー](/docs/manage-api-keys) を参照してください。



プロバイダーは次の引数を受け付けます。

- `api_key`: 認証に使用する Zilliz Cloud API キーです。`ZILLIZCLOUD_API_KEY` 環境変数でも指定できます。

- `host_address`: Zilliz Cloud コントロールプレーンのアドレスです。

- `region_id`: 一部のリソースで使用されるデフォルトのクラウドリージョンです。

- `qps` / `burst`: API 呼び出しのレート制限を制御するパラメーターです。デフォルト値はそれぞれ 10.0 と 10 です。


## 管理可能なリソース\{#manageable-resources}

現在、このプロバイダーを使用して次の種類のリソースを管理できます。

### クラスター\{#clusters}

[Zilliz Cloud クラスター](/docs/manage-cluster)は、Zilliz Cloud 上で動作する Milvus インスタンスです。Zilliz Cloud はクラスターを **Free**、**Serverless**、**Dedicated (Standard)**、**Dedicated (Enterprise)**、**On-Demand**、**Global**、**Bring Your Own Cloud (BYOC)** などの各種提供プランに分類しています。これらの提供プランの詳細については、[詳細なプラン比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

Zilliz Cloud Terraform Provider を使用すると、任意の提供プランのクラスターを作成および管理できます。詳細については、以下のリソース、データソース、チュートリアルを参照してください。

<Admonition type="info" title="Notes">

BYOC で Terraform Provider を使用する場合、Dedicated クラスターと BYOC クラスターのタイプのみがサポートされます。BYOC プロジェクトでは、Free クラスターおよび Serverless クラスターを作成できません。

</Admonition>

**リソース**

- [クラスター (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [On-Demand クラスター (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [Global クラスター (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

**データソース**

- [クラスター (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster)

- [クラスター (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/clusters)

- [クラスター Versions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cluster_versions)

- [Regions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/regions)

- [Cloud Providers (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/cloud_providers)

**チュートリアル**

- [Create a Free クラスター](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-free-cluster)

- [Create a Serverless クラスター](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-serverless-cluster)

- [Create a Dedicated クラスター](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-standard-cluster)

- [Scale クラスター](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/scale-cluster)

- [Migrating from Fixed CU Size to CU Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-cluster-autoscaling)

- [Migrating from Fixed Replica to Replica Autoscaling](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/enable-replica-autoscaling)

- [Configuring a Custom Bucket for BYOC Clusters](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)


- [Import Existing Clusters into Terraform Management](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)


### データベース\{#database}

Zilliz Cloud では、[データベース](/docs/database)はデータを整理および管理するための論理単位として機能します。データベースは Dedicated クラスターでのみ使用できます。クラスターを作成すると、デフォルトのデータベースが作成されます。Zilliz Cloud Terraform Provider を使用してデータベースを管理する方法の詳細については、以下のリソースとデータソースを参照してください。

- [データベース (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [Databases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### コレクションとエイリアス\{#collection-and-aliases}

[コレクション](/docs/manage-collections)は、固定された列と可変の行を持つ 2 次元テーブルです。各列はフィールドを表し、各行はエンティティを表します。Zilliz Cloud Terraform Provider を使用してコレクションを管理する方法の詳細については、以下のリソースとデータソースを参照してください。

- [Aliases (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [コレクション (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [Aliases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [コレクション (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### パーティション\{#partition}

パーティションはコレクションのサブセットです。各パーティションは親コレクションと同じデータ構造を共有しますが、コレクション内のデータのサブセットのみを含みます。このページでは、パーティションを管理する方法について説明します。Zilliz Cloud Terraform Provider を使用してパーティションを管理する方法の詳細については、以下のリソースとデータソースを参照してください。

- [Partitions (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [Partitions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### インデックス\{#index}

Zilliz Cloud は、効率的な類似検索を可能にするために [AUTOINDEX](/docs/autoindex-explained) を採用しています。また、ベクトル埋め込み間の距離を測定するための次の [メトリックタイプ](/docs/search-metrics-explained) を提供しています：**Cosine Similarity**（COSINE）、**Euclidean Distance**（L2）、**Inner Product**（IP）、**JACCARD**、**HAMMING**。AUTOINDEX はスカラーフィールドにも適用され、メタデータフィルタリングを高速化します。Zilliz Cloud Terraform Provider を使用してインデックスを管理する方法の詳細については、以下のリソースとデータソースを参照してください。

- [インデックス (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [インデックス (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### ユーザーとロール\{#users-and-roles}

Zilliz Cloud では、クラスターユーザーを作成し、権限を定義するクラスターロールを割り当てることで、データセキュリティを実現できます。ユーザーは、認証情報が適切に構成されたデータベースユーザーを表し、一連のロールが割り当てられます。一方、ロールは一連の権限をカプセル化するエンティティであり、ユーザーに割り当てることができます。このセクションのリソースとデータソースを使用して、ロールベースアクセス制御（RBAC）を実装できます。詳細については、以下のリソースとデータソースを参照してください。

- [User (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [Users (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [Role (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [Roles (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### バックアップと復元\{#backup-and-restore}

プロバイダーを使用して、バックアップ頻度、保持期間、クロスリージョンコピーなど、クラスターの自動バックアップを構成できます。詳細については、以下のリソースを参照してください。

- [Backup Policy (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### プロジェクト\{#projects}

プロジェクトは、Zilliz Cloud でクラスターとそれに関連するリソースを整理する単位です。プロバイダーを使用してプロジェクトを作成および管理し、他のリソースで必要となるプロジェクト ID を取得できます。詳細については、以下を参照してください。

- [Project (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [Project (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Retrieving Project IDs in Your Zilliz Cloud Account](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API キー\{#api-keys}

プロバイダーを使用して、スコープ付き権限を持つ共有 API キーを作成および管理できます。詳細については、以下のリソースを参照してください。

- [API Key (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### プライベート接続\{#private-connectivity}

プロバイダーを使用して、プロジェクトのプライベートリンクエンドポイントとその許可リストを管理し、VPC と Zilliz Cloud 間のプライベート接続を実現できます。詳細については、以下を参照してください。

**リソース**

- [Private Endpoint (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint)

- [Private Endpoint Whitelist (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/private_endpoint_whitelist)

**データソース**

- [Private Endpoints (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoints)

- [Private Endpoint Services (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/private_endpoint_services)

- [BYOC VPC Endpoint Service (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/byoc_vpc_endpoint_service)

**チュートリアル**

- [Connecting Privately to Zilliz Cloud with AWS PrivateLink](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/aws-privatelink)

### ボリューム\{#volumes}

プロバイダーを使用して、Zilliz Cloud プロジェクト内のボリュームを管理できます。詳細については、以下のリソースを参照してください。

- [Volume (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)
