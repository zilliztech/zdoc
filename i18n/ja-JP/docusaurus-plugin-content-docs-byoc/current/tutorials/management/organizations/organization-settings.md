---
title: "組織設定の管理 | BYOC"
slug: /organization-settings
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Organization Owner の場合は、組織設定を管理する権限があります。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-organization-settings
sidebar_label: "組織設定"
sidebar_position: 10
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/organization-settings/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 組織設定の管理

Organization Owner の場合は、組織設定を管理する権限があります。

このガイドでは、組織設定を管理する手順について説明します。

## 組織を表示する\{#view-organizations}

Zilliz Cloud にサインアップすると、デフォルトの組織が作成されます。新しい組織は作成できませんが、招待を受けることで他のユーザーの組織に参加できます。

[Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインすると、所属している組織が一覧表示されるページが開きます。これらの組織を確認し、入ることができます。

参加しているすべての組織を簡単に確認するには、左上隅の **All Organizations** をクリックします。

![All Organizations には、所属するすべての組織と各組織でのロールが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/all-organizations-lists-every-organization-you-belong-to-with-your-role-in-each-one.png "All Organizations には、所属するすべての組織と各組織でのロールが表示されます。")

## 組織を作成する\{#create-an-organization}

複数の組織が必要な場合は、複数組織機能を有効にできるよう、[サポートチケットを送信](http://support.zilliz.com) してください。機能が有効になると、新しい組織を自分で作成できます。

![All Organizations ページには、新しく作成した組織を含め、所属するすべての組織が一覧表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-all-organizations-page-lists-every-organization-you-belong-to-including-newly-created-ones.png "All Organizations ページには、新しく作成した組織を含め、所属するすべての組織が一覧表示されます。")

<Procedures>

1. 組織一覧に移動します。

1. **+ Organization** をクリックします。

1. 組織名を入力し、**Create** をクリックします。

    ![Create Organization ダイアログで表示名を入力すると、新しい組織がリストに追加されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-create-organization-dialog-takes-a-display-name-and-adds-the-new-organization-to-your-list.png "Create Organization ダイアログで表示名を入力すると、新しい組織がリストに追加されます。")

</Procedures>

## 組織の名前を変更する\{#rename-an-organization}

組織の名前を変更するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。



    ![edit-organization-name-byoc](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-organization-name-byoc.png "edit-organization-name-byoc")

    <Procedures>

    1. **Organization Settings** ページに移動します。

    1. **Organization Information** エリアで **Edit** をクリックします。

    1. 組織の名前を変更し、**Confirm** をクリックします。

    </Procedures>


## タイムゾーンを管理する\{#manage-timezone}

システムのタイムゾーンは初回ログインした場所に設定され、Zilliz Cloud に表示されるすべての時刻文字列に適用されます。

現在のタイムゾーンを表示するには、Organization Owner または Organization Member である必要があります。組織内のロールの詳細については、[プラットフォームロールの管理](./manage-platform-roles) を参照してください。



![byoc-timezone-settings](https://zdoc-images.s3.us-west-2.amazonaws.com/byoc-timezone-settings.png "byoc-timezone-settings")

<Procedures>

1. **Organizations Settings** ページに移動します。

1. **Time Zone** エリアで **Edit** をクリックします。

1. 希望するシステムタイムゾーンを選択し、**Save** をクリックします。

</Procedures>


システムのタイムゾーンを変更するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。**Edit** をクリックして **Time Zone Settings** ダイアログボックスを開き、ドロップダウンリストからタイムゾーンを選択します。タイムゾーン名を入力して、目的のタイムゾーンをすばやく絞り込むこともできます。

## 優先メンテナンスウィンドウを設定する\{#set-up-preferred-maintenance-window}

優先メンテナンスウィンドウは、Zilliz Cloud が Dedicated クラスターの Milvus バージョンのアップグレードなど、スケジュールされたメンテナンスを自動的に実行する **4 時間** の期間です。

優先ウィンドウを設定すると、ピークトラフィック時間外にメンテナンスをスケジュールし、ワークロードへの影響を最小限に抑えることができます。

デフォルトでは、ウィンドウは **午前 2:00～午前 6:00** に設定されています。必要に応じて変更できます。

次のデモでは、優先メンテナンスウィンドウを編集する方法を説明します。

<Supademo id="cmn4bhv4l0ps5z3qmdcrmuij7" title=""  />

<Procedures>

1. **Organizations Settings** ページに移動します。

1. **Preferred Maintenance Window** エリアで **Edit** をクリックします。

1. 希望するメンテナンスウィンドウを選択し、**Save** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

メンテナンスが優先ウィンドウの時間を超えた場合でも、完了するまで継続されます。

</Admonition>

スケジュールされたメンテナンスの 7 日前に、Web コンソールの **クラスター Overview** ページに通知が表示されます。

![クラスターの Overview に表示されるスケジュール済みメンテナンスのバナーでは、今すぐアップグレードするか、7 日間延期するか、何も操作しないかを選択できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/a-scheduled-maintenance-banner-on-the-cluster-overview-offers-upgrade-now-defer-seven-days-or-no-action.png "クラスターの Overview に表示されるスケジュール済みメンテナンスのバナーでは、今すぐアップグレードするか、7 日間延期するか、何も操作しないかを選択できます。")

- **Organization Owners** および **Project Admins** は、次のいずれかを選択できます。

    - クラスターを最新の Milvus バージョンにすぐにアップグレードします。

    - メンテナンスを 7 日間延期します。延期できるのは 1 回だけです。

    - 何も操作せず、メンテナンスを予定どおりに実行します。

- **Organization Members** の場合は、[SDK 互換性](./install-sdks#sdk-compatibility) を確認してください。

## 組織を削除する\{#delete-organization}

削除を開始する前に、以下の条件を満たしていることを確認してください。

- 現在の組織内のすべてのクラスターが [削除済み](./manage-cluster) であること。


- 対象の組織で [Organization Owner](./manage-platform-roles#predefined-organization-roles) のロールが付与されていること。

- 残っている前払い資金をすべて返金する必要があること。


組織を削除するには、次の手順に従います。

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 削除する組織を開きます。

1. 左側のナビゲーションペインで **Settings** をクリックします。

1. **System Settings** ページで **Delete Organization** エリアを見つけ、ボタンをクリックします。

    ![組織を削除するには、確認ダイアログに組織の正確な名前を入力する必要があります。](https://zdoc-images.s3.us-west-2.amazonaws.com/deleting-an-organization-requires-typing-its-exact-name-in-the-confirmation-dialog.png "組織を削除するには、確認ダイアログに組織の正確な名前を入力する必要があります。")

1. ポップアップウィンドウの指示に従い、ボタンをクリックして組織の削除を完了します。

</Procedures>

<Admonition type="danger" title="Danger">

組織の削除操作は元に戻せません。この操作には十分注意してください。

</Admonition>



![byoc-delete-organization](https://zdoc-images.s3.us-west-2.amazonaws.com/byoc-delete-organization.png "byoc-delete-organization")


<Procedures>

1. **Organization Settings** ページに移動します。

1. **Delete Organization** をクリックします。

</Procedures>
