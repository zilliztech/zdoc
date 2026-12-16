---
title: "SCIM 同期グループを表示する | Cloud"
slug: /view-scim-synced-groups
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "SCIM プロビジョニングを構成すると、ID プロバイダー（IdP）からプロビジョニングされたグループが同期済みグループとして Zilliz Cloud に表示されます。これらのグループは Access Control で確認できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-view-scim-synced-groups
sidebar_label: "SCIM 同期グループを表示する"
sidebar_position: 88
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-scim-synced-groups/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# SCIM 同期グループを表示する

SCIM プロビジョニングを構成すると、ID プロバイダー（IdP）からプロビジョニングされたグループが同期済みグループとして Zilliz Cloud に表示されます。これらのグループは Access Control で確認できます。

SCIM 同期グループは、Zilliz Cloud では読み取り専用です。Zilliz Cloud で SCIM 同期グループを直接作成したり、そのグループにユーザーを追加または招待したり、メンバーシップを変更したりすることはできません。グループ名、メンバーシップ、ライフサイクルは IdP で管理します。その後、IdP は SCIM を通じてこれらの変更を Zilliz Cloud に同期します。

## 事前準備\{#before-you-start}

- [SCIM プロビジョニングの概要](./scim-provisioning-overview) を確認し、Zilliz Cloud 組織の SCIM プロビジョニングを構成していること。

- IdP が少なくとも1つのグループを Zilliz Cloud にプロビジョニングしていること。

## 同期済みグループを表示する\{#view-synced-groups}

次のインタラクティブデモでは、Zilliz Cloud で SCIM 同期グループの一覧を開く方法を示します。

<Supademo id="cmseasko70twvqm25bstzowox" title=""  />

<Procedures>

1. 左側のナビゲーションペインで **Access Control** をクリックします。

1. **Groups** タブを開きます。

1. IdP からプロビジョニングされたグループがグループ一覧に表示されていることを確認します。

</Procedures>
