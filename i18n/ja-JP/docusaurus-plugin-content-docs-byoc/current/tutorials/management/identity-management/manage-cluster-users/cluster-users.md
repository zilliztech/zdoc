---
title: "クラスターユーザーの管理（コンソール） | BYOC"
slug: /cluster-users
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、クラスターユーザーを作成してクラスターロールを割り当て、権限を定義することで、データセキュリティを実現できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-cluster-users
sidebar_label: "クラスターユーザーの管理（コンソール）"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cluster-users/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クラスターユーザーの管理（コンソール）

Zilliz Cloud では、クラスターユーザーを作成してクラスターロールを割り当て、権限を定義することでデータセキュリティを確保できます。

クラスター作成時に、`db_admin` という名前のデフォルトユーザーが自動生成されます。このユーザーは削除できません。このデフォルトユーザーに加えて、よりきめ細かいアクセス制御を行うためのクラスターユーザーを追加で作成できます。

クラスターユーザーを管理するには、**Organization Owner** または **Project Admin** であるか、**Cluster_Admin** 権限を持つロールが必要です。


## クラスターユーザーの作成\{#create-a-cluster-user}

![クラスターユーザーの作成ダイアログ（ユーザー、ロール、パスワードの各フィールド）](https://zdoc-images.s3.us-west-2.amazonaws.com/create-cluster-user-dialog-with-user-role-and-password-fields.png "クラスターユーザーの作成ダイアログ（ユーザー、ロール、パスワードの各フィールド）")



<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. **+ User** をクリックします。

1. ユーザー設定を構成します。

    - ユーザー名を入力します。

    - （任意）ユーザーの説明を入力します。

    - このユーザーに、組み込みクラスターロールまたは [カスタムクラスターロール](/docs/byoc/cluster-roles) のいずれかを付与します。

    - このクラスターユーザーのパスワードを設定します。このパスワードは [認証](/docs/byoc/cluster-credentials) に使用されます。

1. **Create** をクリックします。

</Procedures>


<Admonition type="info" title="Notes">

各クラスターには最大 500 人のクラスターユーザーを作成できます。

</Admonition>

## クラスターユーザーのロールまたは説明の編集\{#edit-the-role-or-desrciption-of-a-cluster-user}

![ユーザーロールの編集ダイアログ（ドロップダウンに組み込みロールと role_01 が表示）](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-user-role-dialog-with-built-in-roles-and-role01-in-the-dropdown.png "ユーザーロールの編集ダイアログ（ドロップダウンに組み込みロールと role_01 が表示）")



<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. 対象のユーザーの横にある **Edit** ボタンをクリックします。

1. ユーザー設定を編集します。

    - （任意）ユーザーの説明を入力します。

    - このユーザーに、組み込みクラスターロールまたは [カスタムクラスターロール](/docs/byoc/cluster-roles) のいずれかを付与します。

1. **Confirm** をクリックします。

</Procedures>


## クラスターユーザーの削除\{#drop-a-cluster-user}

<Admonition type="info" title="Notes">

デフォルトユーザー **db_admin** は削除できません。

</Admonition>

![user_01 行の Actions メニュー（Reset Password と Drop のオプション）](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-the-user01-row-with-reset-password-and-drop-options.png "user_01 行の Actions メニュー（Reset Password と Drop のオプション）")

<Procedures>

1. 対象のクラスターに移動します。

1. **Users** タブに切り替えます。

1. **Actions** の下にある **...** をクリックします。

1. **Drop** をクリックします。

1. 確認のためにクラスターユーザー名を入力し、**Drop** をクリックします。

    ![クラスターユーザーの削除確認ダイアログ（確認のため user_01 を入力）](https://zdoc-images.s3.us-west-2.amazonaws.com/remove-cluster-user-confirmation-dialog-type-user01-to-confirm.png "クラスターユーザーの削除確認ダイアログ（確認のため user_01 を入力）")

</Procedures>
