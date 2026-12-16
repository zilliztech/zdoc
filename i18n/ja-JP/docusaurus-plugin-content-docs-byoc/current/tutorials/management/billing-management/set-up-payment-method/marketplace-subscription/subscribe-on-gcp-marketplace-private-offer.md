---
title: "Google Cloud Marketplace でプライベートオファーをサブスクライブする | BYOC"
slug: /subscribe-on-gcp-marketplace-private-offer
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Google Cloud Marketplace のプライベートオファーは、Zilliz がお客様の組織向けに作成するカスタム購入オプションです。パブリックオファーは Google Cloud Marketplace の商品ページに表示される標準の料金と条件を使用しますが、プライベートオファーには、交渉済みの料金、カスタム契約条件、特定の契約期間、定められた支払いスケジュールを含めることができます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-gcp-marketplace-private-offer
sidebar_label: "Google Cloud Marketplace（プライベートオファー）"
sidebar_position: 108
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-gcp-marketplace-private-offer/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Google Cloud Marketplace でプライベートオファーをサブスクライブする

Google Cloud Marketplace のプライベートオファーは、Zilliz がお客様の組織向けに作成するカスタム購入オプションです。パブリックオファーは Google Cloud Marketplace の商品ページに表示される標準の料金と条件を使用しますが、プライベートオファーには、交渉済みの料金、カスタム契約条件、特定の契約期間、定められた支払いスケジュールを含めることができます。

Zilliz Cloud のプライベートオファーが必要な場合は、[Zilliz のアカウントエグゼクティブに問い合わせてください](https://zilliz.com/contact-sales)。問い合わせの際には、オファーの受信に使用する Google Cloud Billing アカウント ID とメールアドレス、想定される契約期間、利用要件、組織で必要な調達や請求に関する要件を提供してください。

このガイドでは、Google Cloud Marketplace で Zilliz Cloud のプライベートオファーを承諾し、Zilliz Cloud 組織にリンクする方法について説明します。

## 事前準備\{#before-you-start}

プライベートオファーを承諾する前に、次の点を確認してください。

- 有料の Google Cloud Billing アカウントを保有していること。Free Trial の Google Cloud Billing アカウントは使用できません。

- Cloud Billing アカウントに対する、次のいずれかの必要な権限を保有していること。

    - Billing Account Administrator（`roles/billing.admin`）

    - Billing Account User（`roles/billing.user`）と Consumer Procurement Order Administrator（`roles/consumerprocurement.orderAdmin`）

    必要な権限がない場合は、Billing Administrator または Organization Administrator に、アクセス権を付与するか、オファーを代理で承諾するよう依頼してください。

- Zilliz Cloud の Organization Owner または Organization Billing Admin であること。Marketplace サブスクリプションを Zilliz Cloud 組織にリンクするには、これらの権限が必要です。

## プライベートオファーをサブスクライブする\{#subscribe-to-a-private-offer}

サブスクリプションプロセスの概要は次のとおりです。

![YSY9wG2TNhNlvMbFCZ9cLrIDnDh](https://zdoc-images.s3.us-west-2.amazonaws.com/YSY9wG2TNhNlvMbFCZ9cLrIDnDh.png)

以下の詳細な手順に従って、Google Cloud Marketplace のプライベートオファーをサブスクライブできます。

<Procedures>

1. プライベートオファーについて Zilliz のアカウントエグゼクティブに問い合わせます。

    [Zilliz のアカウントエグゼクティブに問い合わせる](https://zilliz.com/contact-sales)際には、[Google Cloud Billing アカウント ID](https://docs.cloud.google.com/billing/docs/how-to/find-billing-account-id) と、プライベートオファーを受け取るメールアドレスを提供する必要があります。

1. メールの受信トレイを確認します。

    Google Cloud Marketplace から届いた、件名が **New Private Offer from Zilliz** のメールを探します。メール内の **Review Offer** ボタンをクリックします。

    ![Oawqwr3rDheYWibpPwQclqh0n3d](https://zdoc-images.s3.us-west-2.amazonaws.com/Oawqwr3rDheYWibpPwQclqh0n3d.png)

    <Admonition type="info" title="Note">

    オファーは有効期限が切れる前に承諾する必要があります。オファーが期限切れになった場合は、アカウントエグゼクティブに問い合わせてください。

    </Admonition>

1. オファーの詳細を確認し、承諾します。

    ![NGJ1w2fVKh9ED1bMqK4cuzq2n5w](https://zdoc-images.s3.us-west-2.amazonaws.com/NGJ1w2fVKh9ED1bMqK4cuzq2n5w.png)

1. Zilliz にサインアップします。

    オファーの購入が完了すると、**Accepted! Now sign up with Zilliz** というタイトルのダイアログボックスがページに表示されます。

    **Sign up** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    この手順を完了する必要があります。完了しない場合、プライベートオファーのサブスクリプションはどの Zilliz Cloud 組織にもリンクされません。

    </Admonition>

    ![IOkkwz2A6hexfnbiBBfcGGmNnxc](https://zdoc-images.s3.us-west-2.amazonaws.com/IOkkwz2A6hexfnbiBBfcGGmNnxc.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![WZuibFtHLofsE5xOfTPccb4Xnxe](https://zdoc-images.s3.us-west-2.amazonaws.com/wzuibfthlofse5xoftpccb4xnxe.png "WZuibFtHLofsE5xOfTPccb4Xnxe")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択できる組織がない場合、または不明な点がある場合は、[Zilliz Support](http://support.zilliz.com) に問い合わせてください。

        ![EGjCbIHRGoDylPxCNQdc4YT6nTd](https://zdoc-images.s3.us-west-2.amazonaws.com/egjcbihrgodylpxcnqdc4yt6ntd.png "EGjCbIHRGoDylPxCNQdc4YT6nTd")

    1. プロセスが完了すると、次の確認ウィンドウが表示されます。

        ![Hcy6bjddpoGiJfxszMBccAalnoe](https://zdoc-images.s3.us-west-2.amazonaws.com/hcy6bjddpogijfxszmbccaalnoe.png "Hcy6bjddpoGiJfxszMBccAalnoe")

    1. Zilliz Cloud の **Billing** ページで、**Payment Method** セクションを確認します。ID アイコンにマウスを合わせると、サブスクリプションを確認できます。

        ![XoiTbm6HzoZMCMxCttVco12GnAn](https://zdoc-images.s3.us-west-2.amazonaws.com/xoitbm6hzozmcmxcttvco12gnan.png "XoiTbm6HzoZMCMxCttVco12GnAn")

</Procedures>

## プライベートオファーを更新する\{#renew-your-private-offer}

プライベートオファーの有効期限が近づくと、Zilliz から更新用の新しいプライベートオファーのリンクが送信されます。更新プロセスについて不明な点がある場合は、アカウントエグゼクティブに問い合わせてください。

<Admonition type="info" title="Note">

Google Cloud Marketplace では、更新は既存のプライベートオファー注文で処理されます。更新が有効になると、現在のプライベートオファーのサブスクリプションから継続されるため、サブスクリプションを Zilliz Cloud 組織に再度リンクする必要はありません。

</Admonition>

更新プロセスの概要は次のとおりです。

![CbdUwGifPh2rvFbk0F4c1OVFnxh](https://zdoc-images.s3.us-west-2.amazonaws.com/CbdUwGifPh2rvFbk0F4c1OVFnxh.png)

以下の詳細な手順に従って、Google Cloud Marketplace のプライベートオファーをサブスクライブできます。

<Procedures>

1. メールの受信トレイを確認します。

    1. Google Cloud Marketplace から届いた、件名が **New Private Offer from Zilliz** のメールを探します。メール内の **Review Offer** ボタンをクリックします。

        ![DYogwUgizhEYNnbIks9cqZVcn1f](https://zdoc-images.s3.us-west-2.amazonaws.com/DYogwUgizhEYNnbIks9cqZVcn1f.png)

1. オファーの詳細を確認し、承諾します。

    ![Y6cAwGfu0hBF5obUyWScaR63njf](https://zdoc-images.s3.us-west-2.amazonaws.com/Y6cAwGfu0hBF5obUyWScaR63njf.png)

1. オファーが正常に更新されます。

    **Amendment request sent to Zilliz** というタイトルのダイアログボックスが表示されると、Zilliz Cloud での更新プロセスは完了します。

    ![O7r8wYN4lhED5qbVkrScNkpAned](https://zdoc-images.s3.us-west-2.amazonaws.com/O7r8wYN4lhED5qbVkrScNkpAned.png)

1. 更新を確認します。

    1. [Google Cloud Orders](https://console.cloud.google.com/marketplace/orders) ページに移動できます。請求アカウントを選択し、注文 ID をクリックすると詳細を表示できます。

        ![A3piwyJD6hz3qwbzry0cAYSunRc](https://zdoc-images.s3.us-west-2.amazonaws.com/A3piwyJD6hz3qwbzry0cAYSunRc.png)

    1. **Key Events** セクションで、既存の注文が正常に変更され、新しい契約終了日でプライベートオファーが更新されたことを確認できます。

        ![SlGfwioVMhP8uqbFi0ucDEMOnmd](https://zdoc-images.s3.us-west-2.amazonaws.com/SlGfwioVMhP8uqbFi0ucDEMOnmd.png)

</Procedures>

## パブリックオファーからプライベートオファーに切り替える\{#switch-from-a-public-offer-to-a-private-offer}

[プライベートオファーの更新](./subscribe-on-gcp-marketplace-private-offer#renew-your-private-offer)と同様に、パブリックオファーからプライベートオファーに切り替えるには、新しいプライベートオファーを承諾する必要があります。承諾すると、新しいプライベートオファーが以前のパブリックオファーを自動的に置き換えます。新しいオファーを Zilliz Cloud 組織に再度リンクする必要があります。

## プライベートオファーのサブスクリプションをキャンセルする\{#cancel-private-offer-subscription}

Google Cloud Marketplace からプライベートオファーのサブスクリプションをキャンセルできます。

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能へのアクセスを失います。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. [Google Cloud Orders](https://console.cloud.google.com/marketplace/orders) ページに移動します。

1. 該当する **Cloud Billing account** を選択します。

1. プライベートオファーの注文を検索します。

1. **Actions** で **Contact support** をクリックします。Zilliz Cloud Support ポータルにリダイレクトされます。チケットを作成して、有効なプライベートオファー注文のキャンセルをリクエストします。

    キャンセルを依頼する場合は、アカウントエグゼクティブに問い合わせることもできます。

1. Zilliz がキャンセルリクエストを処理すると、Google Cloud から、Cloud Marketplace で注文をキャンセルできるという通知を受け取ります。

</Procedures>

詳細については、[Manage your accepted offers](https://docs.cloud.google.com/marketplace/docs/offers/manage-accepted-offer) を参照してください。

## FAQ\{#faq}

**プライベートオファーの有効期限が切れ、更新されない場合はどうなりますか？**

プライベートオファーの有効期限が切れ、更新されない場合、Google Cloud Marketplace のサブスクリプションはプライベートオファーの条件を失います。Zilliz Cloud 組織に有効な支払い方法も残りのクレジットもない場合、高度な機能へのアクセスが無効になり、組織が凍結されます。

**プライベートオファーを承諾したが、Sign up with Zilliz Cloud を完了しない場合はどうなりますか？**

プライベートオファーを承諾しても **Sign up with Zilliz Cloud** を完了しない場合、Marketplace サブスクリプションは作成されますが、どの Zilliz Cloud 組織にもリンクされません。その結果、組織はプライベートオファーを支払い方法として使用できません。

設定を完了するには、次の手順を実行します。

<Procedures>

1. **Google Cloud Marketplace > Your orders** に移動し、Zilliz Cloud の注文を検索します。商品名をクリックします。

    ![YgzQwi6xDh8eVFbgOSLcNElVnNh](https://zdoc-images.s3.us-west-2.amazonaws.com/YgzQwi6xDh8eVFbgOSLcNElVnNh.png)

1. **Manage on provider** をクリックします。

    ![GO3bwCnjWhyzT0bZCk3cpyHonPH](https://zdoc-images.s3.us-west-2.amazonaws.com/GO3bwCnjWhyzT0bZCk3cpyHonPH.png)

1. Zilliz Cloud にリダイレクトされます。Zilliz Cloud で操作を完了してください。

    ![RYtsbHgYUoaFBuxOspXcxIlrn5b](https://zdoc-images.s3.us-west-2.amazonaws.com/rytsbhgyuoafbuxospxcxilrn5b.png "RYtsbHgYUoaFBuxOspXcxIlrn5b")

</Procedures>

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、選択できる組織がない場合はどうすればよいですか？**

原因として、いくつかの可能性があります。

- **権限が不足している**

    十分な権限がない場合に発生します。使用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみの場合は必要な権限がありません。組織のオーナーに問い合わせてください。

- **すべての組織が Marketplace サブスクリプションに正常にリンクされている**

    すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生します。使用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合は、次のとおりです。

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization)できます。

- **一覧に組織がない**

    - アカウントが閉鎖されている場合、またはすべての組織から退出している場合に発生します。UI は次のように表示されます。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合は、次の操作を実行できます。

    - [新しい組織を作成](./organization-settings#create-an-organization)します。

    - 他のユーザーに、それぞれの組織への [招待](./manage-platform-users#invite-organization-members) と Organization Owner ロールの付与を依頼します。
