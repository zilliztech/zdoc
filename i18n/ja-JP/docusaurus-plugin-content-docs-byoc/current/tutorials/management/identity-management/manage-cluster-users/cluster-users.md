---
title: "クラスターユーザーの管理（コンソール） | BYOC"
slug: /cluster-users
sidebar_label: "クラスターユーザーの管理（コンソール）"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud では、クラスターユーザーを作成し、クラスターロールを割り当てて権限を定義することで、データのセキュリティを確保できます。 | BYOC"
type: origin
token: CWT2wh5YriZfPZkGlgCcWxVnnAf
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# クラスターユーザーの管理（コンソール）

Zilliz Cloud では、クラスターユーザーを作成し、クラスターロールを割り当てて権限を定義することで、データのセキュリティを確保できます。

クラスターの作成時に、`db_admin` という名前のデフォルトユーザーが自動的に生成されます。このユーザーは削除できません。デフォルトユーザーに加えて、他のクラスターユーザーを作成することで、よりきめ細かなアクセス制御が可能です。

クラスターユーザーを管理するには、**Organization Owner** または **Project Admin** であるか、**Cluster_Admin** 権限を持つロールが必要です。

## クラスターユーザーの作成\{#create-a-cluster-user}

![ユーザー、ロール、パスワードのフィールドがある Create クラスター User ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/create-cluster-user-dialog-with-user-role-and-password-fields.png "ユーザー、ロール、パスワードのフィールドがある Create クラスター User ダイアログ")

<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. **+ User** をクリックします。

1. ユーザー設定を構成します。

    - ユーザー名を入力します。

    - （任意）ユーザーの説明を入力します。

    - 組み込みのクラスターロール、または[カスタムクラスターロール](./cluster-roles)のいずれかを付与します。

    - クラスターユーザーのパスワードを設定します。このパスワードは[認証](./cluster-credentials)に使用されます。

1. **Create** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

各クラスターには最大 500 のクラスターユーザーを作成できます。

</Admonition>

## クラスターユーザーのロールまたは説明の編集\{#edit-the-role-or-desrciption-of-a-cluster-user}

![ドロップダウンに組み込みロールと role_01 がある Edit User Role ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-user-role-dialog-with-built-in-roles-and-role01-in-the-dropdown.png "ドロップダウンに組み込みロールと role_01 がある Edit User Role ダイアログ")

<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. 対象ユーザーの横にある **Edit** ボタンをクリックします。

1. ユーザー設定を編集します。

    - （任意）ユーザーの説明を入力します。

    - 組み込みのクラスターロール、または[カスタムクラスターロール](./cluster-roles)のいずれかを付与します。

1. **Confirm** をクリックします。

</Procedures>

## クラスターユーザーの削除\{#drop-a-cluster-user}

<Admonition type="info" title="Notes">

デフォルトユーザー **db_admin** は削除できません。

</Admonition>

![Reset Password と Drop のオプションがある user_01 行の Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-the-user01-row-with-reset-password-and-drop-options.png "Reset Password と Drop のオプションがある user_01 行の Actions メニュー")

<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. **Actions** の下の **...** をクリックします。

1. **Drop** をクリックします。

1. 確認のためにクラスターユーザー名を入力し、**Drop** をクリックします。

    ![user_01 を入力して確認する Remove クラスター User 確認ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/remove-cluster-user-confirmation-dialog-type-user01-to-confirm.png "user_01 を入力して確認する Remove クラスター User 確認ダイアログ")

</Procedures>
