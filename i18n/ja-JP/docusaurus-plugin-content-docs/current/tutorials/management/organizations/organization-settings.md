---
title: "組織設定を管理する | Cloud"
slug: /organization-settings
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Organization Owner の場合は、組織設定を管理する権限があります。 | Cloud"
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

# 組織設定を管理する

Organization Owner の場合は、組織設定を管理する権限があります。

このガイドでは、組織設定を管理する手順を説明します。

## 組織の表示\{#view-organizations}

Zilliz Cloud にサインアップすると、デフォルトの組織が作成されます。新しい組織は作成できませんが、招待によって他のユーザーの組織に参加できます。

[Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインすると、所属している組織の一覧ページが表示されます。各組織の内容を確認して、組織に移動できます。

所属しているすべての組織をすばやく確認するには、左上隅にある **All Organizations** をクリックします。

![**All Organizations** には、所属しているすべての組織と、各組織でのロールが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/all-organizations-lists-every-organization-you-belong-to-with-your-role-in-each-one.png "**All Organizations** には、所属しているすべての組織と、各組織でのロールが表示されます。")

## 組織を作成する\{#create-an-organization}

複数の組織が必要な場合は、マルチ組織機能を有効にできるよう、[サポートチケットを送信](http://support.zilliz.com) してください。機能を有効にすると、新しい組織を自分で作成できるようになります。

![**All Organizations** ページには、新しく作成した組織を含め、所属しているすべての組織が表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-all-organizations-page-lists-every-organization-you-belong-to-including-newly-created-ones.png "**All Organizations** ページには、新しく作成した組織を含め、所属しているすべての組織が表示されます。")

<Procedures>

1. 組織一覧に移動します。

1. **+ Organization** をクリックします。

1. 組織名を入力し、**Create** をクリックします。

    ![**Create Organization** ダイアログでは表示名を入力でき、新しい組織が一覧に追加されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-create-organization-dialog-takes-a-display-name-and-adds-the-new-organization-to-your-list.png "**Create Organization** ダイアログでは表示名を入力でき、新しい組織が一覧に追加されます。")

</Procedures>

## 組織の名前を変更する\{#rename-an-organization}

組織の名前を変更するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。


組織の名前は、次のいずれかの方法で変更できます。

- 組織一覧ページで組織の名前を変更する場合：

    ![組織カードのメニューでは、組織一覧から直接 Rename と Leave を選択できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/an-organization-card-menu-offers-rename-and-leave-directly-from-the-organization-list.png "組織カードのメニューでは、組織一覧から直接 Rename と Leave を選択できます。")

    <Procedures>

    1. 組織一覧ページに移動します。

    1. 対象の組織の **...** ボタンをクリックします。

    1. **Rename** をクリックします。

    </Procedures>

- 組織に入り、**System Settings** ページで名前を変更する場合：

    ![Settings ページの Organization Information カード](https://zdoc-images.s3.us-west-2.amazonaws.com/organization-information-card-on-the-settings-page.png "Settings ページの Organization Information カード")

    <Procedures>

    1. **Organization Settings** ページに移動します。

    1. **Organization Information** エリアで **Edit** をクリックします。

    1. 組織の名前を変更し、**Save** をクリックします。

        ![組織名を指定する Rename Organization ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/rename-organization-dialog-with-the-organization-name.png "組織名を指定する Rename Organization ダイアログ")

    </Procedures>



## タイムゾーンを管理する\{#manage-timezone}

システムのタイムゾーンは、最初にログインした場所に設定され、Zilliz Cloud に表示されるすべての時刻文字列に適用されます。

現在のタイムゾーンを表示するには、Organization Owner または Organization Member である必要があります。組織内のロールの詳細については、[プラットフォームロールの管理](./manage-platform-roles) を参照してください。


![現在のタイムゾーンが表示された System Time Zone カード](https://zdoc-images.s3.us-west-2.amazonaws.com/system-time-zone-card-with-the-current-time-zone.png "現在のタイムゾーンが表示された System Time Zone カード")

<Procedures>

1. **Organizations Settings** ページに移動します。

1. **System Time Zone** エリアで **Edit** をクリックします。

1. 希望するシステムタイムゾーンを選択し、**Save** をクリックします。

    ![タイムゾーンセレクターが表示された Edit System Time Zone ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-system-time-zone-dialog-with-the-time-zone-selector.png "タイムゾーンセレクターが表示された Edit System Time Zone ダイアログ")

</Procedures>



システムタイムゾーンを変更するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。**Edit** をクリックして **Time Zone Settings** ダイアログボックスを開き、ドロップダウンリストからタイムゾーンを選択します。タイムゾーン名を入力して、目的のタイムゾーンをすばやく絞り込むこともできます。

## 希望するメンテナンスウィンドウを設定する\{#set-up-preferred-maintenance-window}

希望するメンテナンスウィンドウとは、Zilliz Cloud が Dedicated クラスターの Milvus バージョンのアップグレードなど、定期的なメンテナンスを自動的に実行する **4 時間**の期間です。

希望するウィンドウを設定すると、トラフィックがピークとなる時間帯を避けてメンテナンスをスケジュールし、ワークロードへの影響を最小限に抑えられます。

デフォルトでは、ウィンドウは **2:00 AM–6:00 AM** に設定されています。必要に応じて更新できます。

次のデモでは、希望するメンテナンスウィンドウを編集する方法を説明します。

<Supademo id="cmn4bhv4l0ps5z3qmdcrmuij7" title=""  />

<Procedures>

1. **Organizations Settings** ページに移動します。

1. **Preferred Maintenance Window** エリアで **Edit** をクリックします。

1. 希望するメンテナンスウィンドウを選択し、**Save** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

メンテナンスが希望するウィンドウを超えて実行された場合でも、完了するまで継続されます。

</Admonition>

定期メンテナンスの 7 日前になると、Web コンソールの **クラスター Overview** ページに通知が表示されます。

![クラスターの Overview にある定期メンテナンスのバナーでは、今すぐアップグレードするか、7 日間延期するか、何もしないかを選択できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/a-scheduled-maintenance-banner-on-the-cluster-overview-offers-upgrade-now-defer-seven-days-or-no-action.png "クラスターの Overview にある定期メンテナンスのバナーでは、今すぐアップグレードするか、7 日間延期するか、何もしないかを選択できます。")

- **Organization Owners** と **Project Admins** の場合は、次のいずれかを選択できます。

    - クラスターを最新の Milvus バージョンにすぐにアップグレードします。

    - メンテナンスを 7 日間延期します。延期できるのは 1 回だけです。

    - 何もせず、予定どおりメンテナンスを実行させます。

- **Organization Members** の場合は、[SDK の互換性](./install-sdks#sdk-compatibility) を確認してください。

## 組織を削除する\{#delete-organization}

組織を削除する前に、以下の条件を満たしていることを確認してください。

- 現在の組織内のすべてのクラスターが[削除](./manage-cluster)されていること。


- 現在の組織内のすべてのボリュームが[削除](./managed-volume)されていること。

- 組織のすべての[請求額](./payment-billing)が支払われていること。


- 対象の組織で [Organization Owner](./manage-platform-roles#predefined-organization-roles) ロールが付与されていること。

- 残っている前払い金をすべて返金すること。


- [AWS Marketplace](./subscribe-on-aws-marketplace)、[GCP Marketplace](./subscribe-on-gcp-marketplace)、[Azure Marketplace](./subscribe-on-azure-marketplace) などのサードパーティマーケットプレイスのサブスクリプションが解約されていること。


組織を削除するには、次の手順に従います。

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 削除する組織に入ります。

1. 左側のナビゲーションペインで **Settings** をクリックします。

1. **System Settings** ページで **Delete Organization** エリアを見つけ、ボタンをクリックします。

    ![組織を削除するには、確認ダイアログに正確な組織名を入力する必要があります。](https://zdoc-images.s3.us-west-2.amazonaws.com/deleting-an-organization-requires-typing-its-exact-name-in-the-confirmation-dialog.png "組織を削除するには、確認ダイアログに正確な組織名を入力する必要があります。")

1. ポップアップウィンドウの指示に従い、ボタンをクリックして組織の削除を完了します。

</Procedures>

<Admonition type="danger" title="Danger">

組織の削除操作は取り消せません。この操作には十分注意してください。

</Admonition>


![Delete Organization セクションでは、すべての前提条件を満たした後に組織を削除できます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-delete-organization-section-removes-an-organization-after-all-prerequisites-are-met.png "Delete Organization セクションでは、すべての前提条件を満たした後に組織を削除できます。")



<Procedures>

1. **Organization Settings** ページに移動します。

1. **Delete Organization** をクリックします。

</Procedures>
