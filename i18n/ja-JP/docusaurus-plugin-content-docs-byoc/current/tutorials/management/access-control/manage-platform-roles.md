---
title: "プラットフォームロールの管理 | BYOC"
slug: /manage-platform-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud の 2 種類のプラットフォームロール（組織ロールとプロジェクトロール）を紹介し、その管理方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-manage-platform-roles
sidebar_label: "プラットフォームロールの管理"
sidebar_position: 54
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-platform-roles/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# プラットフォームロールの管理

このガイドでは、Zilliz Cloud の 2 種類のプラットフォームロール（組織ロールとプロジェクトロール）を紹介し、その管理方法について説明します。

## 組織ロールを管理する\{#manage-organization-roles}

組織ロールは、組織レベルのアクセスを制御します。組織レベルのリソースおよび操作に対する権限を付与するために、ユーザー、グループ、またはサービスアカウントに割り当てることができます。対象となる操作には、メンバー、サービスアカウント、組織設定、課金とサブスクリプション、セキュリティ設定、組織アラート、プラットフォーム監査ログ、API キー、プロジェクト、ごみ箱の管理が含まれます。

<Admonition type="info" title="Note">

組織ロールは組織レベルのリソースのみを対象とします。クラスター、データベース、コレクションの権限は定義しません。

</Admonition>

### 定義済みの組織ロール\{#predefined-organization-roles}

次の表では、3つの定義済み組織ロールについて説明します。

| ロール | 説明 | 編集可能 |
| --- | --- | --- |
| Organization Owner | アクセス制御、設定、課金、セキュリティ、サービスアカウント管理、プロジェクトロールの割り当てを含む、組織レベルでの完全な管理を行います。 | 不可 |
| Billing Admin | 関連する組織およびプロジェクトのコンテキストに対する読み取り専用アクセスを使用して、課金とサブスクリプションを管理します。 | 不可 |
| Public | すべての組織メンバーに自動的に付与される、ログイン専用のベースラインロールです。 | 不可 |

## プロジェクトロールを管理する\{#manage-project-roles}

プロジェクトロールは、特定のプロジェクト内のアクセスを制御します。プロジェクトのリソースおよび操作に対する権限を付与するために、ユーザー、グループ、またはサービスアカウントにプロジェクトロールを割り当てることができます。対象となる操作には、プロジェクトメンバー、クラスターライフサイクル操作、Lake-Search アクセス、統合、バックアップ、移行、アラート、ボリューム、プロジェクトスコープのデータアクセスの管理が含まれます。

<Admonition type="info" title="Note">

プロジェクトロールの割り当ては、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定され、別のプロジェクトには割り当てられません。

</Admonition>

### 定義済みのプロジェクトロール\{#predefined-project-roles}

次の表では、4つの定義済みプロジェクトロールについて説明します。

| ロール | 最適な用途 | 一般的な権限 |
| --- | --- | --- |
| Project Admin | プロジェクト所有者およびプラットフォーム管理者 | コラボレーター、ロール、クラスターライフサイクル、コンピューティング、データアクセスを含む、プロジェクトの完全な管理 |
| Data Admin | データベース管理者およびプラットフォームエンジニア | スケーリング、バックアップ、クラスター操作、データアクセスなどのデータ管理 |
| Data Operator | アプリケーションチームおよびデータエンジニア | 限定的なプロジェクト管理を伴う、データの読み取りおよび書き込み操作 |
| Data Viewer | アナリスト、開発者、および読み取り専用アプリケーション | 表示、クエリ、検索のワークフロー向けの読み取り専用アクセス |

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

    ![Menu Access で Role Template ドロップダウンを開いた状態](https://zdoc-images.s3.us-west-2.amazonaws.com/role-template-dropdown-open-in-menu-access.png "Menu Access で Role Template ドロップダウンを開いた状態")

1. ロールのアクセス権を構成し、**Create** をクリックします。カスタムプロジェクトロールに追加できる権限の完全なリストについては、[Resource Privilege Reference](./platform-privileges) を参照してください。

    ![Project Role ウィザードの Data Access セクションと External Integration セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/data-access-and-external-integration-sections-of-the-project-role-wizard.png "Project Role ウィザードの Data Access セクションと External Integration セクション")

</Procedures>

#### カスタムプロジェクトロールを編集する\{#edit-a-custom-project-role}

権限を変更する必要がある場合は、カスタムプロジェクトロールを編集します。変更内容は、そのロールが割り当てられているすべてのユーザー、グループ、サービスアカウントに適用されます。サービスアカウントの場合、更新された権限は既存の有効な API キーにも適用されます。

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを探し、**Actions** メニューから **Edit** を選択します。

    ![Edit オプションと Delete オプションがあるカスタムロール行の Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-custom-role-row-with-edit-and-delete-options.png "Edit オプションと Delete オプションがあるカスタムロール行の Actions メニュー")

1. ロールの詳細または権限を更新し、**Save** をクリックします。

    ![Save ボタンがあるカスタムプロジェクトロールの編集画面](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-screen-of-a-custom-project-role-with-a-save-button.png "Save ボタンがあるカスタムプロジェクトロールの編集画面")

</Procedures>

#### カスタムプロジェクトロールを削除する\{#delete-a-custom-project-role}

<Admonition type="info" title="Note">

ユーザー、グループ、またはサービスアカウントにまだ割り当てられているプロジェクトロールは削除できません。ロールを削除する前に、既存の割り当てを解除してください。

</Admonition>

![Delete Project Role 確認ダイアログ（確認のため role-01 と入力）](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-project-role-confirmation-dialog-type-role-01-to-confirm.png "Delete Project Role 確認ダイアログ（確認のため role-01 と入力）")

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを探し、**Actions** メニューから **Delete** を選択します。

1. 削除を確認します。

</Procedures>
