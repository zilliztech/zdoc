---
title: "Terraform Provider | Cloud"
slug: /terraform-provider
sidebar_label: "Terraform Provider"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz はフルマネージドの Milvus サービスを提供しており、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを簡素化し、Zilliz が提供するクラウドインフラストラクチャとユーザー自身のインフラストラクチャの両方を含む複雑なインフラストラクチャの構築と保守を不要にします。 | Cloud"
type: origin
token: BX6iwjUzLi7udfksJoxc7jK1nsW
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Terraform Provider

Zilliz はフルマネージドの Milvus サービスを提供しており、セキュリティを考慮しながらベクトル検索アプリケーションのデプロイとスケーリングを簡素化し、Zilliz が提供するクラウドインフラストラクチャとユーザー自身のインフラストラクチャの両方を含む複雑なインフラストラクチャの構築と保守を不要にします。

[Zilliz Cloud Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest) は、Zilliz Cloud リソースを動的に構築、変更、バージョン管理できるオープンソースの Infrastructure as Code（IaC）ソリューションです。使用する前に、適切な権限を持つ Zilliz Cloud API キーなどの適切な認証情報でプロバイダーを構成する必要があります。すぐに開始するには、[Getting Started ガイド](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/get-start) から始めてください。

## Authentication\{#authentication}

<NextChannel action="exclude">

Terraform を使用してリソースのデプロイを開始する前に、Terraform を Zilliz Cloud プラットフォームで認証する必要があります。この Terraform プロバイダーで操作を行う前に、適切な権限を持つ Zilliz Cloud API キーを使用して認証を完了する必要があります。Zilliz Cloud API キーを作成するには、以下の手順に従ってください。

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login)にサインインします。

1. 上部ナビゲーションバーの右側にある **API Keys** をクリックします。

1. API Keys ページの右上隅にある **+ API Key** をクリックします。

1. 表示される **Create API Key** ダイアログボックスで、API キー名を入力し、アクセス権限を設定して、**Create** をクリックして API キーを生成します。

</Procedures>

API キーの管理に関する詳細は、[API Keys](/docs/byoc/manage-api-keys) を参照してください。

</NextChannel>

<NextChannel action="include">

Terraform プロバイダーを使用する前に、管理するリソースに必要な権限を持つ Zilliz Cloud API キーでプロバイダーを設定します。アプリケーションおよび自動化されたワークフローでは、サービスアカウント API キーを使用します。

サービスアカウント API キーを取得するには、以下の手順に従ってください。

<Procedures>

1. [サービスアカウントを作成](./manage-service-accounts)し、Terraform の操作に必要なロールのみを割り当てます。

1. サービスアカウントの [API キーを作成](./manage-api-keys-next)します。キーが表示されたらコピーまたはダウンロードし、安全に保管します。

1. API キーを使用するようにプロバイダーを設定します。

</Procedures>

API キーの管理とローテーションについては、[API Keys](./manage-api-keys-next) を参照してください。

</NextChannel>

プロバイダーは、以下の引数を受け入れます。

- `api_key`: 認証に使用する Zilliz Cloud API キーです。`ZILLIZCLOUD_API_KEY` 環境変数を使用して指定することもできます。

- `host_address`: Zilliz Cloud コントロールプレーンのアドレスです。

- `region_id`: 一部のリソースで使用されるデフォルトのクラウドリージョンです。

- `qps` / `burst`: API 呼び出しのレート制限を制御するパラメーターで、デフォルト値はそれぞれ 10.0 と 10 です。

## Manageable Resources\{#manageable-resources}

現在、このプロバイダーを使用して以下の種類のリソースを管理できます。

### クラスター\{#clusters}

[Zilliz Cloud クラスター](/docs/manage-cluster) は、Zilliz Cloud 上で動作する Milvus インスタンスです。Zilliz Cloud は、クラスターを **Free**、**Serverless**、**Dedicated (Standard)**、**Dedicated (Enterprise)**、**On-Demand**、**Global**、**Bring Your Own Cloud (BYOC)** など、さまざまな提供形態に分類しています。これらの提供形態の詳細については、[詳細なプラン比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

Zilliz Cloud Terraform Provider を使用して、任意の提供形態のクラスターを作成および管理できます。詳細については、以下のリソース、データソース、チュートリアルを参照してください。

<Admonition type="info" title="Notes">

Terraform Provider を BYOC で使用する場合、サポートされるのは Dedicated と BYOC のクラスタータイプのみです。BYOC プロジェクトでは Free および Serverless クラスターの作成はできません。

</Admonition>

**リソース**

- [クラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/cluster)

- [オンデマンドクラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/on_demand_cluster)

- [グローバルクラスター（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/global_cluster)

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

- [BYOC クラスター用のカスタムバケットの構成](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/configure-custom-bucket-for-byoc-cluster)

- [既存のクラスターを Terraform 管理にインポートする](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/import-cluster)

### データベース\{#database}

Zilliz Cloud では、[データベース](/docs/database) はデータを整理および管理するための論理単位として機能します。これは専用クラスターでのみ使用できます。クラスターの作成時に、デフォルトのデータベースが作成されます。Zilliz Cloud Terraform Provider を使用してデータベースを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [データベース (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/database)

- [データベース (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/databases)

### コレクション & Aliases\{#collection-and-aliases}

[コレクション](/docs/manage-collections) は、固定された列と可変の行を持つ二次元テーブルです。各列はフィールドを表し、各行はエンティティを表します。Zilliz Cloud Terraform Provider を使用してコレクションを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [Aliases (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/alias)

- [コレクション (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/collection)

- [Aliases (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/aliases)

- [コレクション (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/collections)

### Partition\{#partition}

パーティションはコレクションのサブセットです。各パーティションは親コレクションと同じデータ構造を共有しますが、コレクション内のデータの一部のみを含みます。このページは、パーティションを管理する方法の理解に役立ちます。Zilliz Cloud Terraform Provider を使用してパーティションを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [Partitions (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/partitions)

- [Partitions (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/partitions)

### インデックス\{#index}

Zilliz Cloud は、効率的な類似性検索を実現するために [AUTOINDEX](/docs/autoindex-explained) を採用しています。また、ベクトル埋め込み間の距離を測定するために、**Cosine Similarity**（COSINE）、**Euclidean Distance**（L2）、**Inner Product**（IP）、**JACCARD**、**HAMMING** といった [メトリックタイプ](/docs/search-metrics-explained) も提供しています。AUTOINDEX はスカラーフィールドにも適用され、メタデータフィルタリングを高速化します。Zilliz Cloud Terraform Provider を使用してインデックスを管理する方法の詳細については、以下のリソースおよびデータソースを参照してください。

- [インデックス (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/index)

- [インデックス (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/indexes)

### Users & Roles\{#users-and-roles}

Zilliz Cloud では、クラスター ユーザーを作成し、それらにクラスター ロールを割り当てて権限を定義することで、データセキュリティを実現できます。ユーザーは適切に設定された認証情報を持つデータベース ユーザーを表し、一連のロールが割り当てられます。一方、ロールは一連の権限をカプセル化するエンティティであり、ユーザーに割り当てることができます。このセクションのリソースおよびデータソースを使用して、ロールベースのアクセス制御（RBAC）を実装できます。詳細については、以下のリソースおよびデータソースを参照してください。

- [User (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user)

- [Users (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/users)

- [Role (Resource)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/user_role)

- [Roles (Data Source)](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/roles)

### バックアップと復元\{#backup-and-restore}

プロバイダーを使用して、バックアップ頻度、保存期間、クロスリージョンコピーなどのクラスターの自動バックアップを構成できます。詳細については、以下のリソースを参照してください。

- [バックアップポリシー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/backup_policy)

### プロジェクト\{#projects}

プロジェクトは、Zilliz Cloud でクラスターとその関連リソースを整理する単位です。プロバイダーを使用してプロジェクトを作成および管理し、他のリソースで必要なプロジェクト ID を取得できます。詳細については、以下を参照してください。

- [プロジェクト（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/project)

- [プロジェクト（データソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/data-sources/project)

- [Zilliz Cloud アカウントでプロジェクト ID を取得する](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/list-project)

### API キー\{#api-keys}

プロバイダーを使用して、スコープ付き権限を持つ共有 API キーを作成および管理できます。詳細については、以下のリソースを参照してください。

- [API キー（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/api_key)

### プライベート接続\{#private-connectivity}

プロバイダーを使用して、プロジェクトのプライベートリンクエンドポイントとそのホワイトリストを管理し、VPC と Zilliz Cloud 間のプライベート接続を実現できます。詳細については、以下を参照してください。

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

プロバイダーを使用して、Zilliz Cloud プロジェクトのボリュームを管理できます。詳細については、以下のリソースを参照してください。

- [ボリューム（リソース）](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/resources/volume)
