---
title: "Google Cloud Marketplace でパブリックオファーをサブスクライブする | Cloud"
slug: /subscribe-on-gcp-marketplace
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、サブスクリプションのプロセスを順を追って説明し、GCP Marketplace での Zilliz Cloud の料金条件の概要を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-gcp-marketplace
sidebar_label: "Google Cloud Marketplace（パブリックオファー）"
sidebar_position: 95
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-gcp-marketplace/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Google Cloud Marketplace でパブリックオファーをサブスクライブする

このガイドでは、サブスクリプションのプロセスを順を追って説明し、GCP Marketplace での Zilliz Cloud の料金条件の概要を説明します。

<Admonition type="info" title="Note">

サブスクライブすると、Google Cloud Marketplace 経由で Google Cloud クラスターの使用量を支払うことができます。他のクラウドプロバイダーにクラスターをデプロイしている場合も、Google Cloud Marketplace を使用して支払うことができます。

</Admonition>

## 事前準備\{#before-you-start}

- [GCP アカウント](https://cloud.google.com/apigee/docs/hybrid/v1.1/precog-gcpaccount)を持っていること。

- サブスクリプションに使用する GCP プロジェクトの請求先アカウントを設定していること。

- GCP Marketplace アカウントが組織に属している場合は、請求管理者から購入権限を付与されていること。

## GCP Marketplace でサブスクライブする\{#subscribe-on-gcp-marketplace}

[GCP](https://console.cloud.google.com/marketplace)[ Marketplace](https://console.cloud.google.com/marketplace) にアクセスし、次の手順で Zilliz Cloud のサブスクリプションを開始します：

<Procedures>

1. 検索ボックスで **Zilliz Cloud** を検索するか、[GCP Marketplace に移動](https://console.cloud.google.com/marketplace/product/zilliz-public/zilliz-cloud?project=zilliz-public&pli=1)して Zilliz Cloud のポータルページを表示します。

    ![search_for_zilliz_on_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/searchforzillizongcp.png "search_for_zilliz_on_gcp")

1. **Zilliz Cloud** をクリックします。

    サービスと料金を確認してください。

1. サブスクリプションに使用するプロジェクトを選択し、**Subscribe** をクリックします。

    ![click_subscribe_on_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/clicksubscribeongcp.png "click_subscribe_on_gcp")

1. **New Zilliz Cloud subscription** ページで、次の手順を実行します：

    1. **Purchase details** セクションのドロップダウンから請求先アカウントを選択します。

    1. **Terms** を確認して同意します。

    1. **Subscribe** をクリックします。

    ![new_zilliz_cloud_subscription_on_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/newzillizcloudsubscriptionongcp.png "new_zilliz_cloud_subscription_on_gcp")

1. ポップアップウィンドウで **SIGN UP WITH ZILLIZ** をクリックします。

    <Admonition type="info" title="Notes">

    サインアッププロセスを完了できない場合は、GCP Marketplace の **[Your Orders](https://console.cloud.google.com/marketplace/orders)** ページに移動して再試行できます。

    </Admonition>

    ![gcp_flash_message](https://zdoc-images.s3.us-west-2.amazonaws.com/gcpflashmessage.png "gcp_flash_message")

1. 新しいタブで、次の手順に従ってサブスクリプションを完了します。

    1. Zilliz Cloud アカウントをすでにお持ちの場合は、そのままログインします。お持ちでない場合は、サインアップオプションを選択し、そのプロセスに従います。

    1. サブスクリプションを既存の Zilliz Cloud 組織にリンクします。

    1. 認可を完了します。

    ![aws-marketplace-dialog](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

1. **Billing** に移動し、GCP Marketplace のサブスクリプションが支払い方法として設定されていることを確認します。

    ![gcp-marketplace-success](https://zdoc-images.s3.us-west-2.amazonaws.com/gcp-marketplace-success.png "gcp-marketplace-success")

</Procedures>

## サブスクリプションまたは支払い方法を更新する\{#update-subscription-or-payment-method}

Marketplace で正常にサブスクライブした後は、必要に応じていつでもサブスクリプションを更新できます。

具体的には、次のいずれかを実行できます：

- サブスクリプションに使用している Marketplace アカウントを別のアカウントに変更する

- 支払い方法を Marketplace サブスクリプションからクレジットカードに切り替える。

詳細は、[支払い方法を更新する](./update-payment-method) を参照してください。

## GCP Marketplace のサブスクリプションをキャンセルする\{#cancel-gcp-marketplace-subscription}

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は高度な Zilliz Cloud 機能にアクセスできなくなります。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合は、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. [Google Cloud Orders](https://console.cloud.google.com/marketplace/orders) ページに移動します。

1. キャンセルするプランのあるプロダクトを選択します。

1. **Actions available to manage your orders** をクリックします。

1. **Cancel purchase** または **Cancel subscription** を選択します。

</Procedures>

詳細は、[プランのキャンセル](https://docs.cloud.google.com/marketplace/docs/manage-billing#saas-products) を参照してください。

## トラブルシューティング\{#troubleshooting}

**Zilliz Cloud に Marketplace サブスクリプションをリンクするときに、利用可能な組織がない場合はどうすればよいですか？**

考えられる理由はいくつかあります。

- **権限が不足している場合**

    権限が不足している場合に発生することがあります。使用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    Marketplace サブスクリプションを組織にリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、**Organization Member** のみの場合は、必要な権限がありません。組織のオーナーに連絡して支援を求めてください。

- **すべての組織に Marketplace サブスクリプションがすでにリンクされている場合**

    すべての組織に Marketplace サブスクリプションがすでにリンクされている場合に発生することがあります。使用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合、次のように対応します。

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプションのために複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization) できます。

- **一覧に組織がない場合**

    - アカウントが閉鎖されている場合、またはすべての組織から退出している場合に発生することがあります。UI は次のようになります。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合、次の操作を実行できます：

    - [新しい組織を作成](./organization-settings#create-an-organization) します。

    - 他のユーザーに、そのユーザーの組織へ[招待](./manage-platform-users#invite-organization-members)してもらい、**Organization Owner** ロールを付与するよう依頼します。
