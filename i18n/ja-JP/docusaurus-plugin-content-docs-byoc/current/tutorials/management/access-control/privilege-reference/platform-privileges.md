---
title: "プラットフォームリソースの権限 | BYOC"
slug: /platform-privileges
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリファレンスでは、Zilliz Cloud のアクセス制御で使用されるプラットフォームリソースの権限を一覧表示し、組み込みの組織ロールおよびプロジェクトロールがそれらの権限にどのようにマッピングされるかを示します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-platform-privileges
sidebar_label: "プラットフォーム権限"
sidebar_position: 22
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/platform-privileges/source.md"

---

import Admonition from '@theme/Admonition';

# プラットフォームリソースの権限

このリファレンスでは、Zilliz Cloud のアクセス制御で使用されるプラットフォームリソースの権限を一覧表示し、組み込みの組織ロールおよびプロジェクトロールがそれらの権限にどのようにマッピングされるかを示します。

次のような疑問に答える必要がある場合は、このページを使用してください。

- 各プラットフォームリソースでは、どの権限を使用できますか？

- どのリソースがオブジェクトレベルのロール付与をサポートしていますか？

- 各組み込みの組織ロールまたはプロジェクトロールには、何が含まれますか？

- アクセスは、組織レベル、プロジェクトレベル、クラスターレベルのどれで管理すべきですか？

クラスターデータプレーンの権限については、[Privileges & Privilege Groups](./cluster-privileges) を参照してください。このページでは、組織レベルおよびプロジェクトレベルのプラットフォームリソースについて説明します。

## このリファレンスの読み方\{#how-to-read-this-reference}

各リソースのエントリには、次のフィールドが含まれます。

| フィールド | 説明 |
| --- | --- |
| **Domain** | リソースが属するアクセス制御ドメインです。たとえば、IAM、組織、プロジェクト、データなどです。 |
| **Resource** | 権限セットによって制御されるリソースの種類です。 |
| **Available privileges** | リソースに対して付与できるアクションです。 |
| **Object-level grant** | リソースタイプ全体ではなく、個々のオブジェクトに対して権限を付与できるかどうかを示します。 |
| **Built-in role access** | 各組み込みの組織ロールまたはプロジェクトロールによって付与されるアクセスです。 |

ロールマッピングテーブルでは、次の値を使用します。

| 値 | 意味 |
| --- | --- |
| `*` | ロールに、リソースに対して一覧表示されているすべての権限が含まれます。 |
| `view` | ロールはリソースを表示できます。 |
| `view, modify` | ロールはリソースを表示および変更できます。 |
| `Read` | ロールはリソースのデータを読み取ることができます。 |
| `Read, Write` | ロールはリソースのデータを読み取りおよび書き込むことができます。 |
| `-` | ロールには、リソースに対する権限が含まれていません。 |

プロジェクトロールの割り当ては、割り当て先がサービスアカウントである場合も含め、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定されます。

## 対象となる定義済みロール\{#predefined-roles-covered}

このリファレンスでは、次の組み込みロールを対象としています。

| スコープ | 定義済みロール |
| --- | --- |
| 組織 | Org Owner, Billing Admin, Public |
| プロジェクト | Project Admin, Data Admin, Data Operator, Data Viewer |

## RBAC リソース\{#rbac-resources}

IAM リソースは、Zilliz Cloud プラットフォームで使用されるアイデンティティ、認証情報、ロールを制御します。これらには、ユーザー、グループ、サービスアカウント、API キー、ロールの割り当てが含まれます。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `org_member` | Identity | view, create, modify, delete | いいえ | `*` | `view` | `-` | `-` | `-` | `-` | `-` |
| `project_member` | Identity | view, create, modify, delete | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `group` | Identity | view, create, modify, delete | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `service_account` | Credential | view, create, modify, delete | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `org_role` | Role | view, grant | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| `project_role` | Role | view, grant | いいえ | `*`（すべてのプロジェクト） | `-` | `-` | `*`（割り当てられたプロジェクト内） | `view`（割り当てられたプロジェクト内） | `view`（割り当てられたプロジェクト内） | `view`（割り当てられたプロジェクト内） |
| `project_custom_role` | Role | view, create, modify, delete, grant | いいえ | `*` | `-` | `-` | `*` | `-` | `-` | `-` |

<Admonition type="info" title="Notes">

- 個人用 API キーは個々のユーザーに関連付けられ、そのユーザーのアクセス権限を使用します。各ユーザーは、自身の個人用 API キーをリセットできます。

- サービスアカウントは、組織ロールおよびプロジェクトロールを割り当てることができるアイデンティティです。その API キーは、そのサービスアカウントとしてリクエストを認証し、サービスアカウントの権限を使用します。同じサービスアカウントの下にあるすべての有効な API キーは、それらの権限を共有します。

- サービスアカウントの管理、その API キーの管理、ロールの割り当てを行う権限は、それぞれ別個のものです。API キーを管理する権限では、ロールを割り当てる権限は自動的に付与されません。

- プロジェクトロールの割り当てはプロジェクトスコープです。Project Admin は、ロールが割り当てられているプロジェクト内でのみ、プロジェクトロールを管理できます。

- 組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定されます。

</Admonition>

## 組織リソース\{#organization-resources}

組織リソースは、組織全体の設定と機能を制御します。

| リソース | 説明 | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Org Control Ops | 組織の設定および組織レベルの操作 | view, modify, delete | いいえ | `*` | `view` | `view` | `-` | `-` | `-` | `-` |
| Billing & Cost | 請求、コスト、支払い、使用量、組織アラートへのアクセス | view, manage | いいえ | `*` | `*` | `-` | `-` | `-` | `-` | `-` |
| Authentication | 組織の認証設定 | view, manage | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Recovery (Recycle Bin) | 組織のごみ箱および復元アクション | view, manage | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| Project | プロジェクトのプロビジョニング | create | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |
| All project | 組織全体でのプロジェクトの可視性 | view | いいえ | `*` | `-` | `-` | `-` | `-` | `-` | `-` |

組織リソースはプロジェクトスコープではありません。これらの権限は、対応する組織レベルのアクセスを必要とするユーザー、グループ、またはサービスアカウントにのみ付与してください。

## プロジェクトリソース\{#project-resources}

プロジェクトリソースは、プロジェクトのライフサイクル、プロジェクト機能、リソースのプロビジョニング、およびプロジェクトスコープのリソース操作を制御します。

### プロジェクトのライフサイクル\{#project-lifecycle}

| リソース | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Project | view, modify, delete, update_plan, update_region | はい | `-` | `-` | `-` | `*`（割り当てられたプロジェクト内） | `view` | `view` | `view` |

### プロジェクト制御機能\{#project-control-capabilities}

| リソース | 説明 | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Security | プロジェクトのセキュリティ設定 | view, manage | いいえ | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Backup | プロジェクトのバックアップ設定およびバックアップへのアクセス | view, manage | いいえ | `-` | `-` | `-` | `*` | `view` | `view` | `view` |
| Observability | プロジェクトの監視、メトリクス、可観測性へのアクセス | view, manage | いいえ | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| Service account | プロジェクトのサービスアカウントおよび API キーへのアクセス。 | view, manage | いいえ | `*` | `-` | `-` | `*` | `-` | `-` | `-` |

### リソースのプロビジョニング\{#resource-provisioning}

リソースのプロビジョニング権限では、プロジェクトリソースを作成できるユーザーを制御します。対象リソースがまだ存在しないため、これらの権限はオブジェクトレベルの付与ではありません。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `on_demand_cluster` | Compute & storage | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `volume` | Compute & storage | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `storage_integration` | Integration | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `model_provider_integration` | Integration | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `kms_integration` | Integration | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |
| `datadog_integration` | Integration | create | いいえ | `-` | `-` | `-` | `*` | `-` | `-` | `-` |

### リソースのライフサイクル\{#resource-lifecycle}

リソースのライフサイクル権限は、既存のプロジェクトリソースに対する操作を制御します。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster` | Compute & storage | view, modify, delete, scale | はい | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `on_demand_cluster` | Compute & storage | view, modify, delete, scale | はい | `-` | `-` | `-` | `*` | `*` | `view` | `view` |
| `volume` | Compute & storage | view, modify, delete, usage | はい | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `storage_integration` | Integration | view, modify, delete, usage | はい | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `model_provider_integration` | Integration | view, modify, delete, usage | はい | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `kms_integration` | Integration | view, modify, delete, usage | はい | `-` | `-` | `-` | `*` | `*` | `view, modify` | `view` |
| `datadog_integration` | Integration | view, modify, delete, usage | はい | `-` | `-` | `-` | `*` | `*` | `-` | `-` |

## データリソース\{#data-resources}

データリソースは、データを保持するリソースへのプロジェクトレベルのアクセスを制御します。これらの権限は、クラスターレベルの RBAC とは別個のものです。プロジェクトレベルのデータ権限を使用して Zilliz Cloud プラットフォームからの広範なアクセスを制御し、クラスターロールと権限グループを使用してクラスター内のデータベースおよびコレクションの詳細な操作を制御します。

| リソース | 表示カテゴリ | 使用可能な権限 | オブジェクトレベルの付与 | Org Owner | Billing Admin | Public | Project Admin | Data Admin | Data Operator | Data Viewer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `serving_cluster_data` | Compute & storage | Read, Write, &ast; | はい | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `on_demand_compute_data` | Compute & storage | Read, Write, &ast; | いいえ | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |
| `volume_data` | Compute & storage | Read, Write, &ast; | はい | `-` | `-` | `-` | `*` | `*` | `Read, Write` | `Read` |

データ権限を構成する場合、`Write` は `Read` を暗黙的に含みます。`*` を選択すると、`Read` と `Write` の両方が付与されます。

## オブジェクトレベルの付与\{#object-level-grants}

一部のリソースはオブジェクトレベルの付与をサポートしています。オブジェクトレベルの付与を使用すると、管理者は特定のプロジェクトリソース、クラスター、ボリューム、統合など、特定のオブジェクトへのアクセスを割り当てることができます。

アクセスを限定する必要がある場合は、オブジェクトレベルの付与を使用します。

- Data Viewer ロールに、1 つのプロジェクトを表示するアクセス権を付与します。

- Data Operator ロールに、1 つのボリュームまたは統合を操作するアクセス権を付与します。

- データロールに、プロジェクト内のすべてのデータリソースではなく、1 つのデータリソースを読み取りまたは書き込むアクセス権を付与します。

オブジェクトレベルの付与をサポートしないリソースは、より広い組織またはプロジェクトのスコープで管理されます。
