---
title: "プラットフォームロールの管理 | Cloud"
slug: /manage-platform-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud のプラットフォームロールである組織ロールとプロジェクトロールの 2 種類を紹介し、その管理方法を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-platform-roles
sidebar_label: "プラットフォームロールの管理"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-platform-roles/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# プラットフォームロールの管理

このガイドでは、Zilliz Cloud のプラットフォームロールである組織ロールとプロジェクトロールの 2 種類を紹介し、その管理方法を説明します。

## 組織ロールの管理\{#manage-organization-roles}

組織ロールは、組織レベルのアクセスを制御します。組織ロールをユーザー、グループ、またはサービスアカウントに割り当てることで、メンバー、サービスアカウント、組織設定、請求とサブスクリプション、セキュリティ設定、組織アラート、プラットフォーム監査ログ、API キー、プロジェクト、ごみ箱の管理など、組織レベルのリソースと操作に対する権限を付与できます。

<Admonition type="info" title="Note">

組織ロールは、組織レベルのリソースのみを対象とします。クラスター、データベース、コレクションの権限は定義しません。

</Admonition>

### 定義済みの組織ロール\{#predefined-organization-roles}

次の表では、定義済みの組織ロール 3つについて説明します。

| ロール | 説明 | 編集可能 |
| --- | --- | --- |
| Organization Owner | 組織レベルで完全な管理を行います。これには、アクセス制御、設定、請求、セキュリティ、サービスアカウント管理、プロジェクトロールの割り当てが含まれます。 | 不可 |
| Billing Admin | 関連する組織およびプロジェクトのコンテキストに対する読み取り専用アクセス権を持ち、請求とサブスクリプションを管理します。 | 不可 |
| Public | すべての組織メンバーに自動的に付与される、ログインのみを許可する基本ロールです。 | 不可 |

## プロジェクトロールの管理\{#manage-project-roles}

プロジェクトロールは、特定のプロジェクト内のアクセスを制御します。プロジェクトロールをユーザー、グループ、またはサービスアカウントに割り当てることで、プロジェクトのメンバー管理、クラスターのライフサイクル操作、Lake-Search へのアクセス、統合、バックアップ、移行、アラート、ボリューム、プロジェクト単位のデータアクセスなど、プロジェクトのリソースと操作に対する権限を付与できます。

<Admonition type="info" title="Note">

プロジェクトロールの割り当ては、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定され、別のプロジェクトには割り当てられません。

</Admonition>

### 定義済みのプロジェクトロール\{#predefined-project-roles}

次の表では、定義済みのプロジェクトロール 4つについて説明します。

| ロール | 最適な用途 | 一般的な権限 |
| --- | --- | --- |
| Project Admin | プロジェクトの所有者とプラットフォーム管理者 | 共同作業者、ロール、クラスターのライフサイクル、コンピューティング、データアクセスを含む、プロジェクトの完全な管理です。 |
| Data Admin | データベース管理者とプラットフォームエンジニア | スケーリング、バックアップ、クラスター操作、データアクセスなどのデータ管理を行います。 |
| Data Operator | アプリケーションチームとデータエンジニア | プロジェクト管理を限定したデータの読み取り・書き込み操作です。 |
| Data Viewer | アナリスト、開発者、読み取り専用アプリケーション | 表示、クエリ、検索のワークフローに使用する読み取り専用アクセスです。 |

### カスタムプロジェクトロール\{#custom-project-roles}

定義済みロールがチームの責任範囲に合わない場合は、カスタムプロジェクトロールを作成します。カスタムプロジェクトロールでは、プロジェクト内のプラットフォーム権限、コンピューティング権限、データアクセス権限を組み合わせることができます。

#### カスタムプロジェクトロールを作成する\{#create-a-custom-project-role}

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. **+ Project Role** をクリックします。

    ![定義済みロールとカスタムロールが表示された Project Roles タブ](https://zdoc-images.s3.us-west-2.amazonaws.com/project-roles-tab-with-predefined-and-custom-roles.png "定義済みロールとカスタムロールが表示された Project Roles タブ")

1. カスタムロールの名前と説明を入力します。

    ![Project Role ウィザードの Basic Information セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/basic-information-section-of-the-project-role-wizard.png "Project Role ウィザードの Basic Information セクション")

1. ロールテンプレートを選択し、**Next** をクリックします。

    ![Menu Access で開いた Role Template ドロップダウン](https://zdoc-images.s3.us-west-2.amazonaws.com/role-template-dropdown-open-in-menu-access.png "Menu Access で開いた Role Template ドロップダウン")

1. ロールのアクセス権を設定し、**Create** をクリックします。カスタムプロジェクトロールに追加できる権限の完全な一覧については、[Resource Privilege Reference](./platform-privileges) を参照してください。

    ![Project Role ウィザードの Data Access セクションと External Integration セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/data-access-and-external-integration-sections-of-the-project-role-wizard.png "Project Role ウィザードの Data Access セクションと External Integration セクション")

</Procedures>

#### カスタムプロジェクトロールを編集する\{#edit-a-custom-project-role}

カスタムプロジェクトロールの権限を変更する必要がある場合は、そのロールを編集します。変更内容は、ロールが割り当てられているすべてのユーザー、グループ、サービスアカウントに適用されます。サービスアカウントの場合、更新された権限は既存の有効な API キーにも適用されます。

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを見つけ、**Actions** メニューから **Edit** を選択します。

    ![Edit と Delete オプションがあるカスタムロール行の Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-custom-role-row-with-edit-and-delete-options.png "Edit と Delete オプションがあるカスタムロール行の Actions メニュー")

1. ロールの詳細または権限を更新し、**Save** をクリックします。

    ![Save ボタンがあるカスタムプロジェクトロールの編集画面](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-screen-of-a-custom-project-role-with-a-save-button.png "Save ボタンがあるカスタムプロジェクトロールの編集画面")

</Procedures>

#### カスタムプロジェクトロールを削除する\{#delete-a-custom-project-role}

<Admonition type="info" title="Note">

ユーザー、グループ、またはサービスアカウントにまだ割り当てられているプロジェクトロールは削除できません。ロールを削除する前に、既存の割り当てを解除してください。

</Admonition>

![Project Role の削除確認ダイアログ（role-01 を入力して確認）](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-project-role-confirmation-dialog-type-role-01-to-confirm.png "Project Role の削除確認ダイアログ（role-01 を入力して確認）")

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを見つけ、**Actions** メニューから **Delete** を選択します。

1. 削除を確定します。

</Procedures>
