---
title: "AWS Marketplace で無料トライアルをサブスクライブする | Cloud"
slug: /subscribe-on-aws-marketplace-free-trial
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、サブスクリプションのプロセスをステップごとに説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-aws-marketplace-free-trial
sidebar_label: "AWS Marketplace（無料トライアル）"
sidebar_position: 13
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-aws-marketplace-free-trial/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# AWS Marketplace で無料トライアルをサブスクライブする

このガイドでは、サブスクリプションのプロセスをステップごとに説明します。

## 事前準備\{#before-you-start}

- トライアルではなくフルバージョンが必要な場合は、[パブリックオファー](./subscribe-on-aws-marketplace) または [プライベートオファー](./subscribe-on-aws-marketplace-private-offer) を通じて再度サブスクライブすること。

- AWS Marketplace アカウントを持っていること。

- AWS バイヤー ID のデフォルトの支払い方法を Invoicing Plan に設定しておくこと。[デフォルトの支払い方法の変更方法](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-payment-method.html) を参照してください。

- AWS アカウントが組織に属している場合は、購入を行うために `AWSMarketplaceManageSubscriptions` マネージドポリシーなどの権限を持っていること。

## 無料トライアルをサブスクライブする\{#subscribe-to-a-free-trial}

[AWS Marketplace](https://aws.amazon.com/marketplace) にアクセスし、次の手順で Zilliz Cloud のサブスクライブを開始します：

<Supademo id="cmpf98x1j009u0l0jk5t2s6j3" title=""  />

<Procedures>

1. 検索ボックスで **Zilliz Cloud** を検索し、**Milvus Serving クラスター, Zilliz Cloud (Pay-as-you-go)** をクリックします。

    または、[このページ](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio?trk=8d276e92-b310-40ce-908f-23a198ca7ffc&sc_channel=el&source=zilliz) に直接アクセスできます。

    ![CGffbQ9Jro826Rxupwvc42Vmn1c](https://zdoc-images.s3.us-west-2.amazonaws.com/cgffbq9jro826rxupwvc42vmn1c.png "CGffbQ9Jro826Rxupwvc42Vmn1c")

1. **Try for free** をクリックします。

    このオプションは、AWS が提供する 30 日間の無料トライアルです。無料トライアルが終了した後も Zilliz Cloud を引き続き使用するには、[サブスクリプションをアップグレード](./subscribe-on-aws-marketplace)する必要があります。

    ![KCGqbey5monHEdxTouNcJkIVneg](https://zdoc-images.s3.us-west-2.amazonaws.com/kcgqbey5monhedxtouncjkivneg.png "KCGqbey5monHEdxTouNcJkIVneg")

1. ページを下にスクロールし、**Subscribe** をクリックします。

    ![PllVbyXrMo9ydWxOG2DcjHkZnGf](https://zdoc-images.s3.us-west-2.amazonaws.com/pllvbyxrmo9ydwxog2dcjhkzngf.png "PllVbyXrMo9ydWxOG2DcjHkZnGf")

1. プロンプトに従って、Zilliz Cloud で **Set up your account** をクリックします。

    ![アカウントの設定](https://zdoc-images.s3.us-west-2.amazonaws.com/set-up-account.png "set-up-account")

1.  新しいタブで、以下の手順に従ってサブスクリプションを完了します。

    1. すでに Zilliz Cloud アカウントをお持ちの場合は、そのままログインします。お持ちでない場合は、サインアップオプションを選択してプロセスに従います。AWS アイデンティティを Zilliz Cloud アカウントにリンクするため、URL 内のすべてのクエリ文字列が保持されていることを確認してください。

        <Admonition type="info" title="Notes">

        AWS Marketplace は、URL 内のクエリ文字列を使用して ID 情報を Zilliz Cloud に渡します。サインアップに失敗すると、これらのクエリ文字列が失われる可能性があります。その結果、Zilliz Cloud が AWS アイデンティティを当社に登録されたアカウントに関連付けられない場合があります。このような場合は、AWS Marketplace に戻り、<b>Set up your account</b> をもう一度クリックしてください。

        </Admonition>

    1. サブスクリプションを既存の Zilliz Cloud 組織にリンクします。

        ![AWS Marketplace のダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

    1. 認可を完了します。

1. **Billing** に移動し、AWS Marketplace のサブスクリプションが支払い方法として設定されていることを確認します。

    ![AWS Marketplace の設定完了](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-success.png "aws-marketplace-success")

</Procedures>

## 有料サブスクリプションにアップグレードする\{#upgrade-to-paid-subscription}

AWS Marketplace で Zilliz Cloud の無料トライアルを開始すると、通常の Zilliz Cloud 無料トライアルと同じ機能を利用できます。詳細は、[クレジット](./credits) を参照してください。

無料トライアル期間中は、**Billing Overview** ページの AWS Marketplace Subscription の横に `Free Trial` タグが表示されます。

また、上部のバナーでトライアルの詳細も確認できます。

![OJtZbGmhAoKOC7xlpQsceYtDn0c](https://zdoc-images.s3.us-west-2.amazonaws.com/ojtzbgmhaokoc7xlpqsceytdn0c.png "OJtZbGmhAoKOC7xlpQsceYtDn0c")

より高度な機能が必要な場合は、いつでも有料の AWS サブスクリプションにアップグレードできます。アップグレードするには、[パブリックオファーをサブスクライブ](./subscribe-on-aws-marketplace)するだけです。新しいパブリックオファーのサブスクリプションは、以前の無料トライアルサブスクリプションを自動的に置き換えます。

<Procedures>

1. AWS Marketplace の [Zilliz Cloud ページ](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio?sr=0-1&ref_=beagle&applicationId=AWSMPContessa) に移動します。

1. **View purchase options** をクリックします。

1. ページを下にスクロールし、**Subscribe** をクリックします。

1. プロンプトで **Set up your account** をクリックします。

1. Zilliz Cloud アカウントにログインし、AWS Marketplace のサブスクリプションを Zilliz Cloud 組織にリンクします。

</Procedures>

詳細なステップごとのガイドについては、[AWS Marketplace でパブリックオファーをサブスクライブ](./subscribe-on-aws-marketplace) を参照してください。

**Billing Overview** ページの **Payment Method** カードに移動すると、アップグレードが成功したかどうかを確認できます。AWS Marketplace Subscription の横にある `Free Trial` タグが消えていれば、アップグレードは成功しています。

## 無料トライアルのサブスクリプションをキャンセルする\{#cancel-free-trial-subscription}

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能にアクセスできなくなります。組織に残っているクレジットがない場合、またはすべてのクレジットが期限切れになっている場合は、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. プライベートオファーを承諾した AWS アカウントにサインインします。

1. AWS Marketplace コンソールを開き、**Manage subscriptions** に移動します。

1. Zilliz Cloud のサブスクリプションを見つけ、契約 ID をクリックします。

1. **Agreement** で、**Actions** リストを開き、**Cancel subscription** を選択します。

1. **Cancel subscription** ダイアログボックスで **confirm** と入力し、**Yes, cancel subscription** を選択します。

</Procedures>

詳細は、[製品サブスクリプションのキャンセル](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html) を参照してください。

## よくある質問\{#faq}

**AWS Marketplace の無料トライアルは、期限が切れると自動的にアップグレードされますか？**

いいえ。AWS Marketplace の無料トライアルが終了した後も Zilliz Cloud を引き続き使用するには、有料サブスクリプションに手動でアップグレードする必要があります。

**AWS Marketplace の無料トライアルの期限が近づくと通知を受け取りますか？**

はい。AWS Marketplace は、無料トライアルが期限切れになる前にメール通知を送信します。通知は、トライアルを開始した AWS アカウントに関連付けられたメールアドレスに送信されます。

**マーケットプレイスのサブスクリプションを Zilliz Cloud にリンクするときに、使用可能な組織がない場合はどうすればよいですか？**

いくつかの理由が考えられます。

- **権限が不足している**

    十分な権限がない場合に発生する可能性があります。使用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![サブスクリプションの権限不足](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    マーケットプレイスのサブスクリプションを組織にリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみの場合は、必要な権限がありません。支援が必要な場合は、組織のオーナーにお問い合わせください。

- **すべての組織がすでにマーケットプレイスのサブスクリプションに正常にリンクされている**

    すべての組織がすでにマーケットプレイスのサブスクリプションにリンクされている場合に発生する可能性があります。使用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![Marketplace にリンク済みのサブスクリプション](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合、

    - 既存のマーケットプレイスのサブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なるマーケットプレイスのサブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization)できます。

- **リストに組織がない**

    - アカウントがクローズされた場合、またはすべての組織から退出した場合に発生する可能性があります。UI は以下のようになります。

    ![サブスクリプション中の組織なし](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合、次のことができます：

    - [新しい組織を作成](./organization-settings#create-an-organization)します。

    - 他のユーザーに、そのユーザーの組織へ[招待](./manage-platform-users#invite-organization-members)してもらい、Organization Owner のロールを付与してもらいます。
