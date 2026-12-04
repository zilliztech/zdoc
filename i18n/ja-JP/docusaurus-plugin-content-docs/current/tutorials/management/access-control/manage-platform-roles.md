---
title: "プラットフォームロールの管理 | Cloud"
slug: /manage-platform-roles
sidebar_label: "プラットフォームロールの管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud における 2 種類のプラットフォームロール（組織ロールとプロジェクトロール）を紹介し、その管理方法を説明します。 | Cloud"
type: origin
token: MyKpwdBxUizDsukJm5Kc8orenbT
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# プラットフォームロールの管理

このガイドでは、Zilliz Cloud における 2 種類のプラットフォームロール（組織ロールとプロジェクトロール）を紹介し、その管理方法を説明します。

## 組織ロールの管理\{#manage-organization-roles}

<NextChannel action="exclude">

組織ロールは、組織レベルのアクセスを制御します。組織ロールを使用すると、メンバー、グループ、組織設定、請求とサブスクリプション、セキュリティ設定、組織アラート、プラットフォーム監査ログの表示、API キー、プロジェクト管理、ごみ箱操作の権限を管理できます。

</NextChannel>

<NextChannel action="include">

組織ロールは、組織レベルのアクセスを制御します。組織ロールは、ユーザー、グループ、またはサービスアカウントに割り当てることで、メンバー、サービスアカウント、組織設定、請求とサブスクリプション、セキュリティ設定、組織アラート、プラットフォーム監査ログ、API キー、プロジェクト、ごみ箱の管理など、組織レベルのリソースおよび操作に対する権限を付与できます。

</NextChannel>

<Admonition type="info" title="Note">

組織ロールの対象は組織レベルのリソースのみです。クラスター、データベース、コレクションの権限は定義しません。

</Admonition>

### 事前定義済み組織ロール\{#predefined-organization-roles}

次の表では、3つの事前定義済み組織ロールについて説明します。

| ロール | 説明 | 編集可否 |
| --- | --- | --- |
| Organization Owner | <NextChannel action="exclude"><br/>アクセス制御、設定、請求、セキュリティ、サービスプリンシパル、プロジェクトロールの割り当てを含む、組織レベルの完全な管理<br/></NextChannel><br/><NextChannel action="include"><br/>アクセス制御、設定、請求、セキュリティ、サービスアカウント管理、プロジェクトロールの割り当てを含む、組織レベルの完全な管理<br/></NextChannel> | 不可 |
| Billing Admin | 関連する組織およびプロジェクトのコンテキストへの読み取り専用アクセスを使用して、請求とサブスクリプションを管理します。 | 不可 |
| Public | すべての組織メンバーに自動的に付与される、ログインのみの基本ロールです。 | 不可 |

## プロジェクトロールの管理\{#manage-project-roles}

<NextChannel action="exclude">

プロジェクトロールは、特定のプロジェクト内のアクセスを制御します。プロジェクトロールを使用すると、プロジェクトのメンバー、クラスターのライフサイクル操作、Lake-Search へのアクセス、統合、バックアップ、移行、アラート、ボリューム、およびプロジェクトスコープのデータアクセスを管理できます。

<Admonition type="info" title="Note">

プロジェクトロールは特定のプロジェクトに属します。プロジェクトロールを割り当てると、その割り当ては選択したプロジェクトにのみ適用されます。

</Admonition>

</NextChannel>

<NextChannel action="include">

プロジェクトロールは、特定のプロジェクト内のアクセスを制御します。プロジェクトロールは、ユーザー、グループ、またはサービスアカウントに割り当てることで、プロジェクトメンバー、クラスターのライフサイクル操作、Lake-Search へのアクセス、統合、バックアップ、移行、アラート、ボリューム、プロジェクトスコープのデータアクセスの管理など、プロジェクトのリソースおよび操作に対する権限を付与できます。

<Admonition type="info" title="Note">

プロジェクトロールの割り当ては、選択したプロジェクトにのみ適用されます。組織のサービスアカウントには、選択したプロジェクトでロールを割り当てることができます。プロジェクトのサービスアカウントは、作成されたプロジェクトに限定され、別のプロジェクトには割り当てられません。

</Admonition>

</NextChannel>

### 事前定義済みプロジェクトロール\{#predefined-project-roles}

次の表では、4つの事前定義済みプロジェクトロールについて説明します。

| ロール | 最適な用途 | 主な権限 |
| --- | --- | --- |
| Project Admin | プロジェクトオーナーおよびプラットフォーム管理者。 | コラボレーター、ロール、クラスターのライフサイクル、コンピュート、データアクセスを含む、プロジェクトの完全な管理を行います。 |
| Data Admin | データベース管理者およびプラットフォームエンジニア。 | スケーリング、バックアップ、クラスター操作、データアクセスなどのデータ管理を行います。 |
| Data Operator | アプリケーションチームおよびデータエンジニア。 | 限定的なプロジェクト管理権限を伴うデータの読み取り・書き込み操作を行います。 |
| Data Viewer | アナリスト、開発者、読み取り専用アプリケーション。 | 表示、クエリ、検索ワークフローのための読み取り専用アクセスを提供します。 |

### カスタムプロジェクトロール\{#custom-project-roles}

事前定義済みロールがチームの責務に合わない場合は、カスタムプロジェクトロールを作成します。カスタムプロジェクトロールでは、プロジェクト内のプラットフォーム権限、コンピュート権限、データアクセス権限を組み合わせることができます。

#### カスタムプロジェクトロールの作成\{#create-a-custom-project-role}

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. **+ Project Role** をクリックします。

    ![事前定義されたロールとカスタムロールを含む Project Roles タブ](https://zdoc-images.s3.us-west-2.amazonaws.com/project-roles-tab-with-predefined-and-custom-roles.png "事前定義されたロールとカスタムロールを含む Project Roles タブ")

1. カスタムロールの名前と説明を入力します。

    ![プロジェクトロールウィザードの Basic Information セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/basic-information-section-of-the-project-role-wizard.png "プロジェクトロールウィザードの Basic Information セクション")

1. ロールテンプレートを選択し、**Next** をクリックします。

    ![Menu Access で Role Template ドロップダウンを開いた状態](https://zdoc-images.s3.us-west-2.amazonaws.com/role-template-dropdown-open-in-menu-access.png "Menu Access で Role Template ドロップダウンを開いた状態")

1. ロールのアクセス権を設定し、**Create** をクリックします。カスタムプロジェクトロールに追加できる権限の完全な一覧については、[リソース権限リファレンス](./platform-privileges) を参照してください。

    ![プロジェクトロールウィザードの Data Access および External Integration セクション](https://zdoc-images.s3.us-west-2.amazonaws.com/data-access-and-external-integration-sections-of-the-project-role-wizard.png "プロジェクトロールウィザードの Data Access および External Integration セクション")

</Procedures>

#### カスタムプロジェクトロールの編集\{#edit-a-custom-project-role}

<NextChannel action="exclude">

権限セットを変更する必要がある場合は、カスタムプロジェクトロールを編集します。変更内容は、そのロールが付与されているすべてのユーザー、グループ、またはカスタマイズされた API キーに適用されます。

</NextChannel>

<NextChannel action="include">

権限を変更する必要がある場合は、カスタムプロジェクトロールを編集します。変更内容は、そのロールが割り当てられているすべてのユーザー、グループ、およびサービスアカウントに適用されます。サービスアカウントの場合、更新された権限は既存の有効な API キーにも適用されます。

</NextChannel>

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを探し、**Actions** メニューから **Edit** を選択します。

    ![編集と削除のオプションを含むカスタムロール行の Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-custom-role-row-with-edit-and-delete-options.png "編集と削除のオプションを含むカスタムロール行の Actions メニュー")

1. ロールの詳細または権限を更新し、**Save** をクリックします。

    ![Save ボタンがあるカスタムプロジェクトロールの編集画面](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-screen-of-a-custom-project-role-with-a-save-button.png "Save ボタンがあるカスタムプロジェクトロールの編集画面")

</Procedures>

#### カスタムプロジェクトロールの削除\{#delete-a-custom-project-role}

<NextChannel action="exclude">

<Admonition type="info" title="Note">

ユーザー、グループ、またはサービスプリンシパルに割り当てられているプロジェクトロールは削除できません。ロールを削除する前に、既存の割り当てを解除してください。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Note">

ユーザー、グループ、またはサービスアカウントに割り当てられているプロジェクトロールは削除できません。ロールを削除する前に、既存の割り当てを解除してください。

</Admonition>

</NextChannel>

![プロジェクトロールの削除確認ダイアログ（確認のため role-01 を入力）](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-project-role-confirmation-dialog-type-role-01-to-confirm.png "プロジェクトロールの削除確認ダイアログ（確認のため role-01 を入力）")

<Procedures>

1. 対象のプロジェクトを開きます。

1. **Access Control** に移動します。

1. **Project Roles** タブを開きます。

1. 対象のカスタムロールを探し、**Actions** メニューから **Delete** を選択します。

1. 削除を確認します。

</Procedures>
