---
title: "クラスターロールの管理（コンソール） | Cloud"
slug: /cluster-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "クラスターロールは、ユーザーがクラスター内で持つ権限を定義します。より具体的には、クラスターロールは、クラスターユーザーのクラスター、データベース、コレクションレベルの権限を制御します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cluster-roles
sidebar_label: "クラスターロールの管理（コンソール）"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cluster-roles/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クラスターロールの管理（コンソール）

クラスターロールは、ユーザーがクラスター内で持つ権限を定義します。より具体的には、クラスターロールは、クラスターユーザーのクラスター、データベース、コレクションレベルの権限を制御します。

Zilliz Cloud では、組み込みロールとカスタムロールの 2 種類のクラスターロールを提供しています。

クラスターロールを管理するには、**Organization Owner** または **Project Admin** であるか、**Cluster_Admin** 権限を持つロールが必要です。

## 組み込みクラスターロール\{#built-in-cluster-roles}

Zilliz Cloud では、ベクトルデータベースシステムで一般的に必要となるさまざまな権限を備えた 3 つの組み込みクラスターロールを提供しています。組み込みロールは編集も削除もできません。

- **Admin**: **Admin** クラスターロールには、クラスターとそのすべてのリソース（データベース、コレクション）を管理するための完全な権限があります。

    次の表に、このロールに対応する UI 権限と API 権限を示します。

    <table>
       <tr>
         <th><p><strong>UI 権限</strong></p></th>
         <th><p><strong>データプレーン RESTful API（V2）権限</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>クラスタープロパティ（CU サイズ、レプリカ数、オートスケール）の管理</p></li><li><p>コレクションとインデックスの管理</p></li><li><p>クラスターメトリクスの表示</p></li><li><p>クラスターユーザーとロールの管理</p></li><li><p>クラスターバックアップの管理</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">すべてのコレクション操作</a></p></li><li><p><a href="/reference/restful/index-operations-v2">すべてのインデックス操作</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">すべてのパーティション操作</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">すべてのベクトル操作</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">すべてのエイリアス操作</a></p></li><li><p><a href="/reference/restful/cluster-role-operations-v2">すべてのロール操作</a></p></li><li><p><a href="/reference/restful/cluster-user-operations-v2">すべてのユーザー操作</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Write**: **Read-Write** クラスターロールには、クラスターを表示し、そのすべてのリソース（データベース、コレクション）を管理する権限があります。

    次の表に、このロールに対応する UI 権限と API 権限を示します。

    <table>
       <tr>
         <th><p><strong>UI 権限</strong></p></th>
         <th><p><strong>データプレーン RESTful API（V2）権限</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>コレクションとインデックスの管理</p></li><li><p>クラスターメトリクスの表示</p></li><li><p>クラスターユーザーとロールの表示</p></li><li><p>クラスターバックアップの表示</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">すべてのコレクション操作</a></p></li><li><p><a href="/reference/restful/index-operations-v2">すべてのインデックス操作</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">すべてのパーティション操作</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">すべてのベクトル操作</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">すべてのエイリアス操作</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Only**: **Read-Only** クラスターロールには、クラスターとそのリソース（データベース、コレクション）を表示する権限があります。

    次の表に、このロールに対応する UI 権限と API 権限を示します。

    <table>
       <tr>
         <th><p><strong>UI 権限</strong></p></th>
         <th><p><strong>データプレーン RESTful API（V2）権限</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>コレクションとインデックスの表示</p></li><li><p>クラスターメトリクスの表示</p></li><li><p>クラスターユーザーとロールの表示</p></li><li><p>クラスターバックアップの表示</p></li></ul></td>
         <td><ul><li><p>コレクション操作の一部</p><ul><li><p><a href="/reference/restful/describe-collection-v2">Describe コレクション</a></p></li><li><p><a href="/reference/restful/get-collection-load-state-v2">Get コレクション Load State</a></p></li><li><p><a href="/reference/restful/get-collection-stats-v2">Get コレクション Stats</a></p></li><li><p><a href="/reference/restful/has-collection-v2">Has コレクション</a></p></li><li><p><a href="/reference/restful/list-collections-v2">List コレクション</a></p></li></ul></li><li><p>インデックス操作の一部</p><ul><li><p><a href="/reference/restful/describe-index-v2">Describe インデックス</a></p></li><li><p><a href="/reference/restful/list-indexes-v2">List インデックス</a></p></li></ul></li><li><p>パーティション操作の一部</p><ul><li><p><a href="/reference/restful/get-partition-statistics-v2">Get Partition Statistics</a></p></li><li><p><a href="/reference/restful/has-partition-v2">Has Partition</a></p></li><li><p><a href="/reference/restful/list-partitions-v2">List Partitions</a></p></li></ul></li><li><p>エイリアス操作の一部</p><ul><li><p><a href="/reference/restful/describe-alias-v2">Describe Alias</a></p></li><li><p><a href="/reference/restful/list-aliases-v2">List Aliases</a></p></li></ul></li></ul></td>
       </tr>
    </table>

## カスタムクラスターロール\{#custom-cluster-roles}

カスタムロールは、事前定義されたアクセスを提供する組み込みロールとは異なり、クラスター、データベース、コレクションレベルでカスタマイズした権限を付与する柔軟性を提供します。

コレクションレベルのアクセス制御には、カスタムロールを作成することを推奨します。

<Admonition type="info" title="Notes">

この機能は Dedicated クラスターでのみ利用できます。

現在、Zilliz Cloud の Web コンソールでは、組み込み権限グループを使用したカスタムロールの作成のみをサポートしています。特定の権限またはカスタム権限グループを使用するカスタムロールを作成する必要がある場合は、まず[サポートチケットを作成](http://support.zilliz.com)して、この機能を有効化できるようお問い合わせください。機能が有効になったら、SDK を使用して[カスタム権限グループを作成](./cluster-privileges#custom-privilege-groups)できます。

</Admonition>

## カスタムクラスターロールを作成する\{#create-a-custom-cluster-role}

<Procedures>

1. 対象クラスターの **Roles** タブに移動します。**+ クラスター Role** をクリックします。

    ![Roles タブには、組み込みクラスターロールとカスタムロールが、それぞれ付与されたユーザー数とともに一覧表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/5c2c5cdbf39f761740b5108208a43993c8a3ec9fceff5f6028164cf8670ce75e.png "Roles タブには、組み込みクラスターロールとカスタムロールが、それぞれ付与されたユーザー数とともに一覧表示されます。")

1. ロール名と説明（任意）を入力します。

1. コレクション、データベース、クラスターレベルの権限を構成します。組み込み権限グループを選択してから、対象リソースを選択します。

    Zilliz Cloud では、合計9つの組み込み権限グループを提供しています。

    - コレクション権限グループ：Admin（`COLL_ADMIN`）、Read-Write（`COLL_RW`）、Read-Only（`COLL_RO`）

    - データベース権限グループ：Admin（`DB_Admin`）、Read-Write（`DB_RW`）、Read-Only（`DB_RO`）

    - クラスター権限グループ：Admin（`Cluster_Admin`）、Read-Write（`Cluster_RW`）、Read-Only（`Cluster_RO`）

    <Admonition type="info" title="Notes">

    これら3つのレベルの組み込み権限グループにはカスケード関係がありません。インスタンスレベルで組み込み権限グループを設定しても、そのインスタンス配下のすべてのデータベースとコレクションに権限が自動設定されるわけではありません。データベースレベルとコレクションレベルの権限は手動で設定する必要があります。

    </Admonition>

    各組み込み権限グループの具体的な権限については、[Privileges & Privilege Groups](./cluster-privileges#built-in-privilege-groups) を参照してください。

    ![Create クラスター Role ダイアログでは、組み込み権限グループとコレクションなどの対象リソースを組み合わせます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/caf71af7b630cba1f43ee3dba649f9957ebed85bc66d9d84e59b93a47dcb4b26.png "Create クラスター Role ダイアログでは、組み込み権限グループとコレクションなどの対象リソースを組み合わせます。")

1. **Create** をクリックします。各クラスターには最大 500 個のカスタムクラスターロールを作成できます。

</Procedures>

## ユーザーにロールを付与する\{#grant-a-role-to-a-user}

クラスターロールを作成したら、ユーザーに付与できます。**Users** タブに移動し、[新しいクラスターユーザーの作成](./cluster-users#create-a-cluster-user) 時または [既存のクラスターユーザーのロールの編集](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user) 時にロールを付与します。

![Create クラスター User ダイアログの User Role フィールドでは、組み込みロールとカスタムクラスターロールを選択できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/50a050ef4b38e1cead8f3de5fc765054728d018077e5f2ef91ee1159ac381869.png "Create クラスター User ダイアログの User Role フィールドでは、組み込みロールとカスタムクラスターロールを選択できます。")

![既存のクラスターユーザーを編集する場合も、同じ User Role フィールドが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/791a0a2470cfbc3e706c069b0433c145f91a07232fda7332ab160d0f387a4e61.png "既存のクラスターユーザーを編集する場合も、同じ User Role フィールドが表示されます。")

## ユーザーからロールを取り消す\{#revoke-a-role-from-a-user}

クラスターロールがユーザーに適さなくなった場合は、そのロールを取り消すことができます。**Users** タブに移動して対象ユーザーを探し、[ロールの編集](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user) をクリックします。ダイアログボックスで別のロールを選択します。

![Edit User Role ダイアログで別のロールを選択すると、そのクラスターユーザーが実行できる操作が変わります。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/791a0a2470cfbc3e706c069b0433c145f91a07232fda7332ab160d0f387a4e61.png "Edit User Role ダイアログで別のロールを選択すると、そのクラスターユーザーが実行できる操作が変わります。")

## カスタムクラスターロールを編集する\{#edit-a-custom-cluster-role}

カスタムクラスターロールの権限を調整できます。調整内容は、このロールが付与されているすべてのユーザーに適用されます。

![カスタムロールの行メニューでは Edit を選択できますが、そのロールが付与されている間は Delete が無効のままです。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/f654f10646980b343efa7f914b30fe466e61fea4a2cbb6ce6e64cde00cc4b5e4.png "A custom role's row menu offers Edit; Delete stays disabled while the role is still granted.")

<Procedures>

1. 対象クラスターに移動します。

1. **Roles** タブに切り替えます。

1. **Actions** の下にある **...** をクリックします。

1. **Edit** をクリックします。

1. ロールの権限を調整し、**Save** をクリックします。

</Procedures>

## カスタムクラスターロールを削除する\{#delete-a-custom-cluster-role}

ロールが不要になったら、カスタムクラスターロールを削除できます。

ユーザーに付与されているロールは削除できません。まず対象ロールが付与されているユーザーを特定し、別のロールを割り当てる必要があります。

![カスタムロールの行メニューの Delete アクションは、そのロールが付与されているユーザーがいない場合にのみ使用できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/cc462dff6562f38e4ac97c61cd2c6874a77de1e022cc21d7a70b26675baddc0f.png "The Delete action in a custom role's row menu is available only when no user holds the role.")

![Delete クラスター Role ダイアログでは、確認する前にロール名を入力するよう求められます。](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/70b73b790f0d2a20c9d3d6a0834e46df6462fa6f3ed6ce349261b8a06d9b8ec7.png "Delete クラスター Role ダイアログでは、確認する前にロール名を入力するよう求められます。")

<Procedures>

1. 対象クラスターに移動します。

1. **Roles** タブに切り替えます。

1. **Actions** の下にある **...** をクリックします。

1. **Delete** をクリックします。

1. ロール名を入力し、**Delete** をクリックします。

</Procedures>
