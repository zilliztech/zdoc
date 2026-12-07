---
title: "プラットフォームロールの管理 | BYOC"
slug: /manage-platform-roles
sidebar_label: "プラットフォームロールの管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud のプラットフォームロールである組織ロールとプロジェクトロールの 2 種類を紹介し、その管理方法について説明します。 | BYOC"
type: origin
token: MyKpwdBxUizDsukJm5Kc8orenbT
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# プラットフォームロールの管理

このガイドでは、Zilliz Cloud のプラットフォームロールである組織ロールとプロジェクトロールの 2 種類を紹介し、その管理方法について説明します。

## 組織ロールの管理\{#manage-organization-roles}

組織ロールは、組織レベルのアクセスを制御します。これらはユーザー、グループ、またはサービスアカウントに割り当てて、組織レベルのリソースと操作に対する権限を付与できます。対象となる操作には、メンバー、サービスアカウント、組織設定、請求とサブスクリプション、セキュリティ設定、組織アラート、プラットフォーム監査ログ、API キー、プロジェクト、ごみ箱の管理などがあります。

<Admonition type="info" title="Note">

組織ロールは、組織レベルのリソース専用です。クラスター、データベース、コレクションの権限は定義しません。

</Admonition>

### 事前定義済みの組織ロール\{#predefined-organization-roles}

次の表では、3つの事前定義済み組織ロールについて説明します。

| ロール | 説明 | 編集可能か |
| --- | --- | --- |
| Organization Owner | アクセス制御、設定、請求、セキュリティ、サービスアカウント管理、プロジェクトロールの割り当てを含む、組織レベルの完全な管理を行えます。 | いいえ |
| Billing Admin | 請求とサブスクリプションを管理し、関連する組織およびプロジェクトのコンテキストには読み取り専用でアクセスできます。 | いいえ |
| Public | ログイン専用の基本ロールで、すべての組織メンバーに自動的に付与されます。 | いいえ |

## プロジェクトロールの管理\{#manage-project-roles}

プロジェクトロールは、特定のプロジェクト内のアクセスを制御します。プロジェクトロールをユーザー、グループ、またはサービスアカウントに割り当てることで、プロジェクトのリソースと操作に対する権限を付与できます。対象となる操作には、プロジェクトメンバーの管理、クラスターのライフサイクル操作、Lake-Search へのアクセス、統合、バックアップ、移行、アラート、ボリューム、プロジェクト単位のデータアクセスなどがあります。

<Admonition type="info" title="Note">

プロジェクトロールの割り当ては、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定され、別のプロジェクトには割り当てられません。

</Admonition>

### 事前定義済みのプロジェクトロール\{#predefined-project-roles}

次の表では、4つの事前定義済みプロジェクトロールについて説明します。

| ロール | 最適な用途 | 一般的な権限 |
| --- | --- | --- |
| Project Admin | プロジェクト所有者およびプラットフォーム管理者 | コラボレーター、ロール、クラスターのライフサイクル、コンピューティング、データアクセスを含む、プロジェクトの完全な管理を行えます。 |
| Data Admin | データベース管理者およびプラットフォームエンジニア | スケーリング、バックアップ、クラスター操作、データアクセスなどのデータ管理を行えます。 |
| Data Operator | アプリケーションチームおよびデータエンジニア | 限定されたプロジェクト管理権限で、データの読み取りおよび書き込み操作を行えます。 |
| Data Viewer | アナリスト、開発者、読み取り専用アプリケーション | 表示、クエリ、検索のワークフローに使用できる読み取り専用アクセスです。 |

### カスタムプロジェクトロール\{#custom-project-roles}

事前定義済みのロールがチームの職責に合わない場合は、カスタムプロジェクトロールを作成します。カスタムプロジェクトロールでは、プロジェクト内のプラットフォーム権限、コンピューティング権限、データアクセス権限を組み合わせることができます。

#### カスタムプロジェクトロールを作成する\{#create-a-custom-project-role}

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. **+ Project Role** をクリックします。

    ![事前定義済みロールとカスタムロールが表示された Project Roles タブ](https://zdoc-images.s3.us-west-2.amazonaws.com/project-roles-tab-with-predefined-and-custom-roles.png "事前定義済みロールとカスタムロールが表示された Project Roles タブ")

1. カスタムロールの名前と説明を入力します。

    ![Project Role ウィザードの基本情報セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/basic-information-section-of-the-project-role-wizard.png "Project Role ウィザードの基本情報セクション")

1. ロールテンプレートを選択し、**Next** をクリックします。

    ![Menu Access で Role Template ドロップダウンを開いた画面](https://zdoc-images.s3.us-west-2.amazonaws.com/role-template-dropdown-open-in-menu-access.png "Menu Access で Role Template ドロップダウンを開いた画面")

1. ロールのアクセス権を設定し、**Create** をクリックします。カスタムプロジェクトロールに追加できる権限の完全な一覧については、[Resource Privilege Reference](./platform-privileges) を参照してください。

    ![Project Role ウィザードの Data Access セクションと External Integration セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/data-access-and-external-integration-sections-of-the-project-role-wizard.png "Project Role ウィザードの Data Access セクションと External Integration セクション")

</Procedures>

#### カスタムプロジェクトロールを編集する\{#edit-a-custom-project-role}

権限を変更する必要がある場合は、カスタムプロジェクトロールを編集します。変更は、そのロールが割り当てられているすべてのユーザー、グループ、サービスアカウントに適用されます。サービスアカウントの場合は、更新された権限が既存の有効な API キーにも適用されます。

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

![role-01 と入力して確定する Delete Project Role の確認ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-project-role-confirmation-dialog-type-role-01-to-confirm.png "role-01 と入力して確定する Delete Project Role の確認ダイアログ")

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを見つけ、**Actions** メニューから **Delete** を選択します。

1. 削除を確認します。

</Procedures>
