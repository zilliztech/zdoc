---
title: "AWS Marketplace のパブリックオファーをサブスクライブする | BYOC"
slug: /subscribe-on-aws-marketplace
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、サブスクリプションの手順を段階的に説明し、AWS Marketplace における Zilliz Cloud の料金条件を概説します。 | BYOC"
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

# AWS Marketplace のパブリックオファーをサブスクライブする

このガイドでは、サブスクリプションの手順を段階的に説明し、AWS Marketplace における Zilliz Cloud の料金条件について概説します。

<Admonition type="info" title="Note">

サブスクライブ後は、AWS Marketplace を通じて AWS クラスターの使用料を支払うことができます。他のクラウドプロバイダーにクラスターをデプロイしている場合も、AWS Marketplace で支払うことができます。

</Admonition>

## 事前準備\{#before-you-start}

- AWS Marketplace アカウントを持っていること。

- AWS バイヤー ID のデフォルトの支払い方法を Invoicing Plan に設定すること。[デフォルトの支払い方法を変更する方法](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-payment-method.html)を参照してください。

- AWS アカウントが組織に属している場合は、請求管理者から購入権限を付与されていること。

## パブリックオファーをサブスクライブする\{#subscribe-to-a-public-offer}

[AWS Marketplace](https://aws.amazon.com/marketplace) にアクセスし、次の手順で Zilliz Cloud のサブスクリプションを開始します。

<Supademo id="cm9hwfyvq1zgoljv5tu13vdk6" title=""  />

<Procedures>

1. 検索ボックスで **Zilliz Cloud** を検索し、**Milvus Serving クラスター, Zilliz Cloud (Pay-as-you-go)** をクリックします。

    または、[このページ](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio?trk=8d276e92-b310-40ce-908f-23a198ca7ffc&sc_channel=el&source=zilliz)に直接アクセスできます。

    ![UNGcb105Oo319KxghYwciqeCntf](https://zdoc-images.s3.us-west-2.amazonaws.com/ungcb105oo319kxghywciqecntf.png "UNGcb105Oo319KxghYwciqeCntf")

1. **View purchase options** をクリックします。

    ![UQ0Bbe7huojVMUxpjWccXT6enkb](https://zdoc-images.s3.us-west-2.amazonaws.com/uq0bbe7huojvmuxpjwccxt6enkb.png "UQ0Bbe7huojVMUxpjWccXT6enkb")

1. ページを下にスクロールし、**Subscribe** をクリックします。

    ![XAn8bszmeoIRJbxUml1cmXJQned](https://zdoc-images.s3.us-west-2.amazonaws.com/xan8bszmeoirjbxuml1cmxjqned.png "XAn8bszmeoIRJbxUml1cmXJQned")

1. 画面の指示に従って Zilliz Cloud で **Set up your account** を実行します。

    ![アカウントの設定](https://zdoc-images.s3.us-west-2.amazonaws.com/set-up-account.png "set-up-account")

1.  新しいタブで、以下の手順に従ってサブスクリプションを完了します。

    1. Zilliz Cloud アカウントをすでにお持ちの場合は、そのままログインします。お持ちでない場合は、サインアップオプションを選択して手順に従います。AWS の ID 情報を Zilliz Cloud アカウントにリンクするため、URL 内のすべてのクエリ文字列を保持してください。

        <Admonition type="info" title="Notes">

        AWS Marketplace は、URL 内のクエリ文字列を使用して ID 情報を Zilliz Cloud に渡します。サインアップに失敗すると、これらのクエリ文字列が失われる場合があります。その結果、Zilliz Cloud が AWS の ID 情報を当社に登録されているアカウントに関連付けられない可能性があります。この場合は、AWS Marketplace に戻り、<b>Set up your account</b> を再度クリックしてください。

        </Admonition>

    1. サブスクリプションを既存の Zilliz Cloud 組織にリンクします。

        ![AWS Marketplace のダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

    1. 認可を完了します。

1. **Billing** に移動し、AWS Marketplace のサブスクリプションが支払い方法として設定されていることを確認します。

    ![AWS Marketplace のサブスクリプション完了](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-success.png "aws-marketplace-success")

</Procedures>

## サブスクリプションまたは支払い方法を更新する\{#update-subscription-or-payment-method}

Marketplace から正常にサブスクライブした後は、いつでも都合のよいタイミングでサブスクリプションを更新できます。

具体的には、次のいずれかを実行できます。

- サブスクリプションに使用する Marketplace アカウントを別のアカウントに変更できます。

- 支払い方法を Marketplace サブスクリプションからクレジットカードに切り替えることができます。

詳細は、[支払い方法の更新](./update-payment-method)を参照してください。

## プライベートオファーに切り替える\{#switch-to-a-private-offer}

詳細は、[AWS Marketplace のプライベートオファーをサブスクライブする](./subscribe-on-aws-marketplace-private-offer#switch-from-a-public-offer-to-a-private-offer)を参照してください。

## パブリックオファーのサブスクリプションをキャンセルする\{#cancel-public-offer-subscription}

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能にアクセスできなくなります。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. プライベートオファーを受け入れた AWS アカウントにサインインします。

1. AWS Marketplace コンソールを開き、**Manage subscriptions** に移動します。

1. Zilliz Cloud のサブスクリプションを見つけ、契約 ID をクリックします。

1. **Agreement** の下で **Actions** リストを開き、**Cancel subscription** を選択します。

1. **Cancel subscription** ダイアログボックスで **confirm** と入力し、**Yes, cancel subscription** を選択します。

</Procedures>

詳細は、[製品サブスクリプションのキャンセル](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html)を参照してください。

## トラブルシューティング\{#troubleshooting}

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、利用可能な組織がない場合はどうすればよいですか？**

考えられる理由はいくつかあります。

- **権限が不足している場合**

    十分な権限がない場合に発生します。利用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![サブスクリプションの権限不足](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member にすぎない場合は、必要な権限がありません。組織のオーナーに問い合わせて支援を求めてください。

- **すべての組織がすでに Marketplace サブスクリプションに正常にリンクされている場合**

    すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生します。利用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![Marketplace にリンク済みのサブスクリプション](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合は、

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization)できます。

- **一覧に組織がない場合**

    - アカウントが閉鎖されている場合、またはすべての組織から脱退している場合に発生します。UI は次のようになります。

    ![サブスクリプション時の組織なし](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合は、次の操作を実行できます。

    - [新しい組織を作成](./organization-settings#create-an-organization)します。

    - 他のユーザーに依頼して、各自の組織へ[招待](./manage-platform-users#invite-organization-members)してもらい、Organization Owner のロールを付与してもらいます。
