---
title: "プラットフォームリソースの権限  | Cloud"
slug: /platform-privileges
sidebar_label: "プラットフォーム権限"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このリファレンスでは、Zilliz Cloud のアクセス制御で使用されるプラットフォームリソースの権限を一覧表示し、組み込みの組織ロールおよびプロジェクトロールがこれらの権限にどのようにマッピングされるかを示します。 | Cloud"
type: origin
token: GsofwhPKqi0Bfkkk7YqcRzndnah
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# プラットフォームリソースの権限

このリファレンスでは、Zilliz Cloud のアクセス制御で使用されるプラットフォームリソースの権限を一覧表示し、組み込みの組織ロールおよびプロジェクトロールがこれらの権限にどのようにマッピングされるかを示します。

次のような質問に答える必要がある場合は、このページを使用してください。

- 各プラットフォームリソースでは、どの権限を使用できますか？

- オブジェクトレベルのロール付与をサポートするリソースはどれですか？

- 各組み込みの組織ロールまたはプロジェクトロールには、何が含まれていますか？

- アクセスは、組織レベル、プロジェクトレベル、クラスターレベルのいずれで管理すべきですか？

クラスターのデータプレーン権限については、[Privileges & Privilege Groups](./cluster-privileges) を参照してください。このページでは、組織レベルおよびプロジェクトレベルのプラットフォームリソースについて説明します。

## このリファレンスの読み方\{#how-to-read-this-reference}

各リソースのエントリには、次のフィールドが含まれます。

| フィールド | 説明 |
| --- | --- |
| **Domain** | リソースが属するアクセス制御ドメインです。IAM、組織、プロジェクト、データなどがあります。 |
| **Resource** | 権限セットによって制御されるリソースタイプです。 |
| **Available privileges** | リソースに対して付与できるアクションです。 |
| **Object-level grant** | 権限をリソースタイプ全体ではなく、個々のオブジェクトに対して付与できるかどうかを示します。 |
| **Built-in role access** | 各組み込みの組織ロールまたはプロジェクトロールによって付与されるアクセス権です。 |

ロールマッピング表では、次の値を使用します。

| 値 | 意味 |
| --- | --- |
| `*` | ロールには、リソースに対して一覧表示されているすべての権限が含まれます。 |
| `view` | ロールはリソースを表示できます。 |
| `view, modify` | ロールはリソースを表示および変更できます。 |
| `Read` | ロールはリソースのデータを読み取ることができます。 |
| `Read, Write` | ロールはリソースのデータを読み取りおよび書き込むことができます。 |
| `-` | ロールには、リソースに対する権限が含まれていません。 |

<NextChannel action="exclude">

プロジェクトロールの場合、権限は割り当てられたプロジェクト内でのみ適用されます。あるプロジェクトの Project Admin が、別のプロジェクトの Project Admin に自動的になることはありません。

</NextChannel>

<NextChannel action="include">

プロジェクトロールの割り当ては、割り当て先がサービスアカウントである場合も含め、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定されます。

</NextChannel>

## 対象となる定義済みロール\{#predefined-roles-covered}

このリファレンスでは、次の組み込みロールを対象としています。

| スコープ | 定義済みロール |
| --- | --- |
| 組織 | Org Owner, Billing Admin, Public |
| プロジェクト | Project Admin, Data Admin, Data Operator, Data Viewer |

## RBAC リソース\{#rbac-resources}

<NextChannel action="exclude">

IAM リソースは、Zilliz Cloud プラットフォームで使用されるアイデンティティ、認証情報、ロールを制御します。

</NextChannel>

<NextChannel action="include">

IAM リソースは、Zilliz Cloud プラットフォームで使用されるアイデンティティ、認証情報、ロールを制御します。これらには、ユーザー、グループ、サービスアカウント、API キー、ロールの割り当てが含まれます。

</NextChannel>

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `org_member` | Identity | view, create, modify, delete | No | `*` | `view` | `-` | `-` | `-` | `-` | `-` |
| `project_member` | Identity | view, create, modify, delete | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `group` | Identity | view, create, modify, delete | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| <NextChannel action="exclude">`custom_api_key`</NextChannel> | <NextChannel action="exclude">Credential</NextChannel> | <NextChannel action="exclude">view, create, modify, delete</NextChannel> | <NextChannel action="exclude">No</NextChannel> | <NextChannel action="exclude">`*`</NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> | <NextChannel action="exclude">`-`<br/></NextChannel> |
| <NextChannel action="include">`service_account`<br/></NextChannel> | <NextChannel action="include">Credential<br/></NextChannel> | <NextChannel action="include">view, create, modify, delete<br/></NextChannel> | <NextChannel action="include">No<br/></NextChannel> | <NextChannel action="include">`*`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> |
| `org_role` | Role | view, grant | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `project_role` | Role | view, grant | No | すべてのプロジェクトでの `*` | `-` | `-` | 割り当てられたプロジェクトでの `*` | 割り当てられたプロジェクトでの `view` | 割り当てられたプロジェクトでの `view` | 割り当てられたプロジェクトでの `view` |
| `project_custom_role` | Role | view, create, modify, delete, grant | No | `*` | `-` | `-` | `*` | `-` | `-` | `-` |

<NextChannel action="exclude">

<Admonition type="info" title="Notes">

- 個人用 API キーは個々のユーザーが所有します。各ユーザーは自身の個人用 API キーをリセットできます。個人用 API キーの権限は、リソース権限モデルを通じて個別に管理されません。

- プロジェクトロールへのアクセスはプロジェクトスコープです。たとえば、Project Admin は、Project Admin ロールが割り当てられているプロジェクト内でのみプロジェクトロールを管理できます。

- カスタム API キーは組織レベルで管理されます。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Notes">

- 個人用 API キーは個々のユーザーに関連付けられ、そのユーザーのアクセス権限を使用します。各ユーザーは自身の個人用 API キーをリセットできます。

- サービスアカウントは、組織ロールおよびプロジェクトロールを割り当てることができるアイデンティティです。その API キーは、そのサービスアカウントとしてリクエストを認証し、そのアカウントの権限を使用します。同じサービスアカウント配下のすべての有効な API キーは、これらの権限を共有します。

- サービスアカウントの管理、その API キーの管理、およびロールの割り当てを行う権限は別々です。API キーを管理する権限は、ロールを割り当てる権限を自動的に付与するものではありません。

- プロジェクトロールの割り当てはプロジェクトスコープです。Project Admin は、ロールが割り当てられているプロジェクト内でのみプロジェクトロールを管理できます。

- 組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定されます。

</Admonition>

</NextChannel>

## 組織リソース\{#organization-resources}

組織リソースは、組織全体の設定と機能を制御します。

| リソース | 説明 | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Org Control Ops | 組織の設定および組織レベルの操作 | view, modify, delete | No | `*` | `view` | `view` | `-` | `-` | `-` | `-` |
| Billing & Cost | 請求、コスト、支払い、使用量、および組織アラートへのアクセス | view, manage | No | `*` | `*` | `-` | `-` | `-` | `-` | `-` |
| Authentication | 組織の認証設定 | view, manage | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Recovery (Recycle Bin) | 組織のリサイクルビンおよび復元アクション | view, manage | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Project | プロジェクトのプロビジョニング | create | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| All project | 組織全体のプロジェクト可視性 | view | No | `*` | `-` | `-` | `-` | `-` | `-` | `-` |

<NextChannel action="exclude">

組織リソースはプロジェクトスコープではありません。これらの権限は、組織全体の管理を必要とするユーザーまたはグループにのみ付与してください。

</NextChannel>

<NextChannel action="include">

組織リソースはプロジェクトスコープではありません。これらの権限は、対応する組織レベルのアクセスを必要とするユーザー、グループ、またはサービスアカウントにのみ付与してください。

</NextChannel>

## プロジェクトリソース\{#project-resources}

プロジェクトリソースは、プロジェクトのライフサイクル、プロジェクトの機能、リソースのプロビジョニング、およびプロジェクトスコープのリソース操作を制御します。

### プロジェクトのライフサイクル\{#project-lifecycle}

| リソース | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Project | view, modify, delete, update_plan, update_region | Yes | `-` | `-` | `-` | 割り当てられたプロジェクトでの `*` | `view` | `view` | `view` |

### プロジェクトの制御機能\{#project-control-capabilities}

| リソース | 説明 | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Security | プロジェクトのセキュリティ設定 | view, manage | No | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Backup | プロジェクトのバックアップ設定およびバックアップへのアクセス | view, manage | No | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Observability | プロジェクトの監視、メトリクス、およびオブザーバビリティへのアクセス | view, manage | No | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| <NextChannel action="include">Service account</NextChannel> | <NextChannel action="include">プロジェクトのサービスアカウントおよび API キーへのアクセス。</NextChannel> | <NextChannel action="include">view, manage<br/></NextChannel> | <NextChannel action="include">No<br/></NextChannel> | <NextChannel action="include">`*`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`*`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> | <NextChannel action="include">`-`<br/></NextChannel> |

### リソースのプロビジョニング\{#resource-provisioning}

リソースのプロビジョニング権限は、プロジェクトリソースを作成できるユーザーを制御します。対象リソースがまだ存在しないため、これらの権限はオブジェクトレベルの付与ではありません。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `on_demand_cluster` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `volume` | Compute & storage | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `storage_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `model_provider_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `kms_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `datadog_integration` | Integration | create | No | `-` | `-` | `-` | `*` | `-` | `-` | `-` |

### リソースのライフサイクル\{#resource-lifecycle}

リソースのライフサイクル権限は、既存のプロジェクトリソースに対する操作を制御します。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | view, modify, delete, scale | Yes | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `on_demand_cluster` | Compute & storage | view, modify, delete, scale | Yes | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `volume` | Compute & storage | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `storage_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `model_provider_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `kms_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `datadog_integration` | Integration | view, modify, delete, usage | Yes | `-` | `-` | `-` | `*` | `*` | `-` | `-` |

## データリソース\{#data-resources}

データリソースは、データを保持するリソースへのプロジェクトレベルのアクセスを制御します。これらの権限は、クラスターレベルの RBAC とは別です。プロジェクトレベルのデータ権限を使用して Zilliz Cloud プラットフォームからの広範なアクセスを制御し、クラスターロールおよび権限グループを使用してクラスター内のデータベースおよびコレクションに対するきめ細かい操作を制御します。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster_data` | Compute & storage | Read, Write, &ast; | Yes | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `on_demand_compute_data` | Compute & storage | Read, Write, &ast; | No | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `volume_data` | Compute & storage | Read, Write, &ast; | Yes | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |

データ権限を構成する場合、`Write` は `Read` を暗黙的に含みます。`*` を選択すると、`Read` と `Write` の両方が付与されます。

## オブジェクトレベルの付与\{#object-level-grants}

一部のリソースは、オブジェクトレベルの付与をサポートしています。オブジェクトレベルの付与により、管理者は特定のプロジェクトリソース、クラスター、ボリューム、連携などの特定のオブジェクトへのアクセスを割り当てることができます。

アクセスを限定的にする場合は、オブジェクトレベルの付与を使用します。

- Data Viewer ロールに、1 つのプロジェクトを表示するためのアクセス権を付与します。

- Data Operator ロールに、1 つのボリュームまたは連携を操作するためのアクセス権を付与します。

- データロールに、プロジェクト内のすべてのデータリソースではなく、1 つのデータリソースを読み取りまたは書き込むためのアクセス権を付与します。

オブジェクトレベルの付与がないリソースは、より広い組織またはプロジェクトのスコープで管理されます。
