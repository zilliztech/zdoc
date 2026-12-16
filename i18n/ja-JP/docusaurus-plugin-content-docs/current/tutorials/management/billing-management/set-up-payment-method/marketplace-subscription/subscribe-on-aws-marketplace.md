---
title: "AWS Marketplace のパブリックオファーをサブスクライブする | Cloud"
slug: /subscribe-on-aws-marketplace
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、サブスクリプションの手順を順を追って説明し、AWS Marketplace における Zilliz Cloud の料金条件について概説します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-aws-marketplace
sidebar_label: "AWS Marketplace（パブリックオファー）"
sidebar_position: 53
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-aws-marketplace/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# AWS Marketplace でパブリックオファーをサブスクライブする

このガイドでは、サブスクリプションの手順を順を追って説明し、AWS Marketplace における Zilliz Cloud の料金条件について概説します。

<Admonition type="info" title="Note">

サブスクライブすると、AWS Marketplace 経由で AWS クラスターの使用量を支払うことができます。他のクラウドプロバイダーにクラスターをデプロイしている場合も、AWS Marketplace を使用して支払うことができます。

</Admonition>

## 事前準備\{#before-you-start}

- AWS Marketplace アカウントを持っていること。

- AWS Buyer ID のデフォルトの支払い方法を Invoicing Plan に設定していること。[デフォルトの支払い方法を変更する方法](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-payment-method.html) を参照してください。

- AWS アカウントが組織に属している場合は、請求管理者から購入を承認されていること。

## パブリックオファーをサブスクライブする\{#subscribe-to-a-public-offer}

[AWS Marketplace](https://aws.amazon.com/marketplace) にアクセスし、次の手順で Zilliz Cloud のサブスクリプションを開始します。

<Supademo id="cm9hwfyvq1zgoljv5tu13vdk6" title=""  />

<Procedures>

1. 検索ボックスで **Zilliz Cloud** を検索し、**Milvus Serving クラスター, Zilliz Cloud (Pay-as-you-go)** をクリックします。

    または、[このページ](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio?trk=8d276e92-b310-40ce-908f-23a198ca7ffc&sc_channel=el&source=zilliz) に直接アクセスすることもできます。

    ![UNGcb105Oo319KxghYwciqeCntf](https://zdoc-images.s3.us-west-2.amazonaws.com/ungcb105oo319kxghywciqecntf.png "UNGcb105Oo319KxghYwciqeCntf")

1. **View purchase options** をクリックします。

    ![UQ0Bbe7huojVMUxpjWccXT6enkb](https://zdoc-images.s3.us-west-2.amazonaws.com/uq0bbe7huojvmuxpjwccxt6enkb.png "UQ0Bbe7huojVMUxpjWccXT6enkb")

1. ページを下にスクロールし、**Subscribe** をクリックします。

    ![XAn8bszmeoIRJbxUml1cmXJQned](https://zdoc-images.s3.us-west-2.amazonaws.com/xan8bszmeoirjbxuml1cmxjqned.png "XAn8bszmeoIRJbxUml1cmXJQned")

1. プロンプトに従って、Zilliz Cloud で **Set up your account** を設定します。

    ![set-up-account](https://zdoc-images.s3.us-west-2.amazonaws.com/set-up-account.png "set-up-account")

1. 新しいタブで、以下の手順に従ってサブスクリプションを完了します。

    1. すでに Zilliz Cloud アカウントをお持ちの場合は、そのままログインします。お持ちでない場合は、サインアップ方法を選択し、そのプロセスに従います。AWS の ID を Zilliz Cloud アカウントに関連付けるため、URL 内のすべてのクエリ文字列が保持されていることを確認してください。

        <Admonition type="info" title="Notes">

        AWS Marketplace は、URL 内のクエリ文字列を使用して、ID 情報を Zilliz Cloud に渡します。サインアップに失敗すると、これらのクエリ文字列が失われる可能性があります。その結果、Zilliz Cloud が AWS の ID を当社に登録されたアカウントに関連付けられない可能性があります。このような場合は、AWS Marketplace に戻り、<b>Set up your account</b> を再度クリックしてください。

        </Admonition>

    1. サブスクリプションを既存の Zilliz Cloud 組織にリンクします。

        ![aws-marketplace-dialog](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

    1. 認証を完了します。

1. **Billing** に移動し、AWS Marketplace サブスクリプションが支払い方法として設定されていることを確認します。

    ![aws-marketplace-success](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-success.png "aws-marketplace-success")

</Procedures>

## サブスクリプションまたは支払い方法を更新する\{#update-subscription-or-payment-method}

Marketplace から正常にサブスクライブした後は、いつでも都合の良いタイミングでサブスクリプションを更新できます。

具体的には、次のいずれかを実行できます。

- サブスクリプションに使用する Marketplace アカウントを別のアカウントに変更できます。

- 支払い方法を Marketplace サブスクリプションからクレジットカードに切り替えることができます。

詳細は、[支払い方法の更新](./update-payment-method) を参照してください。

## プライベートオファーに切り替える\{#switch-to-a-private-offer}

詳細は、[AWS Marketplace のプライベートオファーをサブスクライブする](./subscribe-on-aws-marketplace-private-offer#switch-from-a-public-offer-to-a-private-offer) を参照してください。

## パブリックオファーのサブスクリプションをキャンセルする\{#cancel-public-offer-subscription}

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能にアクセスできなくなります。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. プライベートオファーを承諾した AWS アカウントにサインインします。

1. AWS Marketplace コンソールを開き、**Manage subscriptions** に移動します。

1. Zilliz Cloud サブスクリプションを見つけ、契約 ID をクリックします。

1. **Agreement** で、**Actions** リストを開き、**Cancel subscription** を選択します。

1. **Cancel subscription** ダイアログボックスに **confirm** と入力し、**Yes, cancel subscription** を選択します。

</Procedures>

詳細は、[製品サブスクリプションのキャンセル](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html) を参照してください。

## トラブルシューティング\{#troubleshooting}

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、利用可能な組織がない場合はどうすればよいですか？**

いくつかの理由が考えられます。

- **権限が不足している**

    これは、十分な権限がない場合に発生する可能性があります。利用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみの場合は、必要な権限がありません。サポートが必要な場合は、組織のオーナーにお問い合わせください。

- **すべての組織がすでに Marketplace サブスクリプションに正常にリンクされている**

    これは、すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生する可能性があります。利用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合、次の操作を実行できます。

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization) できます。

- **リストに組織がない**

    - アカウントが閉鎖されている場合、またはすべての組織から退出している場合に発生する可能性があります。UI は次のようになります。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合、次の操作を実行できます。

    - [新しい組織を作成](./organization-settings#create-an-organization) します。

    - 他のユーザーに、そのユーザーが所属する組織へ [招待](./manage-platform-users#invite-organization-members) してもらい、Organization Owner のロールを付与してもらいます。
