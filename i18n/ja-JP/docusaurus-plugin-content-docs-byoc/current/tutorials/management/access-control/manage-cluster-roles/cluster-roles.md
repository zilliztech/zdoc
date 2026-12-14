---
title: "クラスターロールの管理（コンソール） | BYOC"
slug: /cluster-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "クラスターロールは、ユーザーがクラスター内で持つ権限を定義します。より具体的には、クラスターロールは、クラスターユーザーのクラスター、データベース、コレクションレベルでの権限を制御します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-cluster-roles
sidebar_label: "クラスターロールの管理（コンソール）"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cluster-roles/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クラスターロールの管理（コンソール）

クラスターロールは、ユーザーがクラスター内で持つ権限を定義します。より具体的には、クラスターロールは、クラスターユーザーのクラスター、データベース、コレクションレベルでの権限を制御します。

Zilliz Cloud では、組み込みロールとカスタムロールという 2 種類のクラスターロールを提供しています。

クラスターロールを管理するには、**Organization Owner**、**Project Admin** であるか、**Cluster_Admin** 権限を持つロールが必要です。

## 組み込みクラスターロール\{#built-in-cluster-roles}

Zilliz Cloud では、ベクトルデータベースシステムで一般的に必要とされるさまざまな権限を持つ 3 つの組み込みクラスターロールを提供しています。組み込みロールは編集または削除できません。

- **Admin**：クラスター Admin ロールには、クラスターとそのすべてのリソース（データベース、コレクション）を管理するための完全な権限があります。

    次の表に、このロールに対応する UI 権限と API 権限を示します。

    <table>
       <tr>
         <th><p><strong>UI 権限</strong></p></th>
         <th><p><strong>データプレーン RESTful API（V2）権限</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>クラスターのプロパティ（CU サイズ、レプリカ数、オートスケール）の管理</p></li><li><p>コレクションとインデックスの管理</p></li><li><p>クラスターメトリクスの表示</p></li><li><p>クラスターユーザーとロールの管理</p></li><li><p>クラスターバックアップの管理</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">All コレクション operations</a></p></li><li><p><a href="/reference/restful/index-operations-v2">All インデックス operations</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">All partition operations</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">All ベクトル operations</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">All alias operations</a></p></li><li><p><a href="/reference/restful/cluster-role-operations-v2">All role operations</a></p></li><li><p><a href="/reference/restful/cluster-user-operations-v2">All user operations</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Write**：クラスター Read-Write ロールには、クラスターを表示し、そのすべてのリソース（データベース、コレクション）を管理する権限があります。

    次の表に、このロールに対応する UI 権限と API 権限を示します。

    <table>
       <tr>
         <th><p><strong>UI 権限</strong></p></th>
         <th><p><strong>データプレーン RESTful API（V2）権限</strong></p></th>
       </tr>
       <tr>
         <td><ul><li><p>コレクションとインデックスの管理</p></li><li><p>クラスターメトリクスの表示</p></li><li><p>クラスターユーザーとロールの表示</p></li><li><p>クラスターバックアップの表示</p></li></ul></td>
         <td><ul><li><p><a href="/reference/restful/collection-operations-v2">All コレクション operations</a></p></li><li><p><a href="/reference/restful/index-operations-v2">All インデックス operations</a></p></li><li><p><a href="/reference/restful/partition-operations-v2">All partition operations</a></p></li><li><p><a href="/reference/restful/vector-operations-v2">All ベクトル operations</a></p></li><li><p><a href="/reference/restful/alias-operations-v2">All alias operations</a></p></li></ul></td>
       </tr>
    </table>

- **Read-Only**：クラスター Read-Only ロールには、クラスターとそのリソース（データベース、コレクション）を表示する権限があります。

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

この機能は、Dedicated クラスターでのみ利用できます。

現在、Zilliz Cloud の Web コンソールでは、組み込み権限グループを使用したカスタムロールの作成のみをサポートしています。特定の権限またはカスタム権限グループを使用してカスタムロールを作成する必要がある場合は、この機能を有効にするため、まず[サポートチケットを作成する](http://support.zilliz.com) ようお願いします。機能が有効になると、SDK を使用して[カスタム権限グループを作成する](./cluster-privileges#custom-privilege-groups) ことができます。

</Admonition>

## カスタムクラスターロールを作成する\{#create-a-custom-cluster-role}

<Procedures>

1. 対象クラスターの **Roles** タブに移動します。**+ クラスター Role** をクリックします。

    ![add-クラスター-role](https://zdoc-images.s3.us-west-2.amazonaws.com/add-cluster-role.png "add-クラスター-role")

1. ロール名と説明（任意）を入力します。

1. コレクション、データベース、クラスターレベルで権限を構成します。組み込み権限グループを選択してから、対象リソースを選択します。

    Zilliz Cloud では、合計9つの組み込み権限グループを提供しています。

    - コレクション権限グループ：Admin（`COLL_ADMIN`）、Read-Write（`COLL_RW`）、Read-Only（`COLL_RO`）

    - データベース権限グループ：Admin（`DB_Admin`）、Read-Write（`DB_RW`）、Read-Only（`DB_RO`）

    - クラスター権限グループ：Admin（`Cluster_Admin`）、Read-Write（`Cluster_RW`）、Read-Only（`Cluster_RO`）

    <Admonition type="info" title="Notes">

    3つのレベルの組み込み権限グループの間にはカスケード関係はありません。インスタンスレベルで組み込み権限グループを設定しても、そのインスタンス配下のすべてのデータベースとコレクションに権限が自動的に設定されるわけではありません。データベースレベルとコレクションレベルの権限は手動で設定する必要があります。

    </Admonition>

    各組み込み権限グループの具体的な権限の詳細については、[Privileges & Privilege Groups](./cluster-privileges#built-in-privilege-groups) を参照してください。

    ![CWALbSrKOo56DPxID45c7Jjgn9c](https://zdoc-images.s3.us-west-2.amazonaws.com/cwalbsrkoo56dpxid45c7jjgn9c.png "CWALbSrKOo56DPxID45c7Jjgn9c")

1. **Create** をクリックします。各クラスターには最大 500 個のカスタムクラスターロールを作成できます。

</Procedures>

## ユーザーにロールを付与する\{#grant-a-role-to-a-user}

クラスターロールを作成したら、ユーザーに付与できます。**Users** タブに移動し、[新しいクラスターユーザーを作成する](./cluster-users#create-a-cluster-user) とき、または[既存のクラスターユーザーのロールを編集する](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user) ときに、ロールを付与します。

![grant-role-to-user](https://zdoc-images.s3.us-west-2.amazonaws.com/grant-role-to-user.png "grant-role-to-user")

## ユーザーからロールを取り消す\{#revoke-a-role-from-a-user}

クラスターロールがユーザーに適さなくなった場合は、そのロールを取り消すことができます。**Users** タブに移動し、対象ユーザーを見つけて、[ロールを編集する](./cluster-users#edit-the-role-or-desrciption-of-a-cluster-user) をクリックします。ダイアログボックスで別のロールを選択します。

![revoke-role-from-user](https://zdoc-images.s3.us-west-2.amazonaws.com/revoke-role-from-user.png "revoke-role-from-user")

## カスタムクラスターロールを編集する\{#edit-a-custom-cluster-role}

カスタムクラスターロールの権限を調整できます。調整内容は、このロールが付与されているすべてのユーザーに適用されます。

![edit-custom-role](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-custom-role.png "edit-custom-role")

<Procedures>

1. 対象のクラスターに移動します。

1. **Roles** タブに切り替えます。

1. **Actions** の **...** をクリックします。

1. **Edit** をクリックします。

1. ロールの権限を調整し、**Save** をクリックします。

</Procedures>

## カスタムクラスターロールを削除する\{#delete-a-custom-cluster-role}

ロールが不要になった場合は、カスタムクラスターロールを削除できます。

ユーザーに付与されているロールは削除できません。まず対象のロールが付与されているユーザーを特定し、そのユーザーに別のロールを割り当てる必要があります。

![delete-クラスター-role](https://zdoc-images.s3.us-west-2.amazonaws.com/delete-cluster-role.png "delete-クラスター-role")

<Procedures>

1. 対象のクラスターに移動します。

1. **Roles** タブに切り替えます。

1. **Actions** の **...** をクリックします。

1. **Delete** をクリックします。

1. ロール名を入力し、**Delete** をクリックします。

</Procedures>
