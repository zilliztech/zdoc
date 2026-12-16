---
title: "外部コレクションの管理（コンソール） | Cloud"
slug: /manage-external-collections-console
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Zilliz Cloud Web コンソールを使用して外部コレクションを管理する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-external-collections-console
sidebar_label: "外部コレクションの管理（コンソール）"
sidebar_position: 29
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-external-collections-console/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 外部コレクションの管理（コンソール）

このページでは、Zilliz Cloud Web コンソールを使用して外部コレクションを管理する方法について説明します。

## 外部コレクションを作成する\{#create-an-external-collection}

開始する前に、[外部ボリューム](./external-volume) を作成済みであることを確認してください。

<Supademo id="cmokttyiy05dxpimdm3d8vnxv" title=""  />

<Procedures>

1. 対象のデータベースに移動します。データベースは、Serving クラスター または Lake-Search で選択できます。

1. **...** をクリックし、**Create コレクション** を選択します。

1. 外部コレクションを構成します。

1. **Create** をクリックします。

</Procedures>


<Admonition type="info" title="Notes">

- Lake-Search データベースで作成された外部コレクションでは、インデックスの削除はサポートされていません。

- 外部コレクションは、Lake-Search データベースでのみ作成できます。Serving Dedicated クラスターでの外部コレクションの作成は、近日中にサポートされる予定です。

- 別の Dedicated クラスター上のコレクション（`milvus://` ソース）から外部コレクションを作成する機能は、現在 SDK と RESTful API でのみ利用できます。コンソールでは、このソースタイプはサポートされていません。

</Admonition>



## データを更新する\{#refresh-data}

![ZEAOwzCoThf80KbhYbgcsJgJnhg](https://zdoc-images.s3.us-west-2.amazonaws.com/ZEAOwzCoThf80KbhYbgcsJgJnhg.png)

<Procedures>

1. 対象の外部コレクションに移動します。

1. **Refresh** をクリックします。

1. 情報を確認し、**Refresh** をクリックします。

</Procedures>

## クエリモードを有効にする\{#enable-query-mode}

開始する前に、ベクトルインデックスを削除済みであることを確認してください。

![ZF6gw5l8rh3zT9bsgv8c52Y5nNb](https://zdoc-images.s3.us-west-2.amazonaws.com/ZF6gw5l8rh3zT9bsgv8c52Y5nNb.png)

<Procedures>

1. 対象の外部コレクションに移動します。

1. **Query Mode** の横にあるスイッチをオンにします。

1. **Enable** をクリックします。

</Procedures>

## 外部コレクションを削除する\{#drop-an-external-collection}

外部コレクションを削除すると、Zilliz Cloud 上のスキーマ、マニフェスト、インデックスのみが削除されます。データはオブジェクトストレージ内にそのまま保持されます。

<Supademo id="cmokvd5hr06grpimd8ugly112" title=""  />

<Procedures>

1. 対象の外部コレクションに移動します。

1. **Actions** をクリックし、**Drop** を選択します。

1. コレクション名を入力し、**Drop** をクリックします。

</Procedures>
