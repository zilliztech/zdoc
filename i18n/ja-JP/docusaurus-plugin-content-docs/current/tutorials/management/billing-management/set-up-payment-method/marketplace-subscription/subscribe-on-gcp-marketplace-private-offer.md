---
title: "Google Cloud Marketplace のプライベートオファーをサブスクライブする | Cloud"
slug: /subscribe-on-gcp-marketplace-private-offer
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Google Cloud Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタム購入オプションです。Google Cloud Marketplace の製品ページに表示される標準の料金と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの料金、カスタム契約条件、特定の契約期間、定義済みの支払いスケジュールを含めることができます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-gcp-marketplace-private-offer
sidebar_label: "Google Cloud Marketplace（プライベートオファー）"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-gcp-marketplace-private-offer/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Google Cloud Marketplace のプライベートオファーをサブスクライブする

Google Cloud Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタム購入オプションです。Google Cloud Marketplace の製品ページに表示される標準の料金と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの料金、カスタム契約条件、特定の契約期間、定義済みの支払いスケジュールを含めることができます。

Zilliz Cloud のプライベートオファーが必要な場合は、[Zilliz アカウントエグゼクティブに問い合わせてください](https://zilliz.com/contact-sales)。オファーを受け取る Google Cloud 請求先アカウント ID とメールアドレス、想定される契約期間、使用量要件、組織で含める必要がある調達または請求に関する要件を提供してください。

このガイドでは、Google Cloud Marketplace で Zilliz Cloud のプライベートオファーを受け入れ、Zilliz Cloud 組織にリンクする方法について説明します。

## 事前準備\{#before-you-start}

プライベートオファーを受け入れる前に、以下を確認してください。

- 有料の Google Cloud 請求先アカウントを所有していること。Google Cloud の無料トライアル請求先アカウントは使用できません。

- Cloud 請求先アカウントで、次のいずれかの必要な権限を持っていること。

    - Billing Account Administrator（`roles/billing.admin`）

    - Billing Account User（`roles/billing.user`）および Consumer Procurement Order Administrator（`roles/consumerprocurement.orderAdmin`）

    必要な権限がない場合は、請求管理者または組織管理者にアクセス権の付与、またはオファーの受け入れを依頼してください。

- Zilliz Cloud の Organization Owner または Organization Billing Admin であること。これらの権限は、Marketplace サブスクリプションを Zilliz Cloud 組織にリンクするために必要です。

## プライベートオファーをサブスクライブする\{#subscribe-to-a-private-offer}

サブスクリプションのプロセスの概要は次のとおりです。

![YSY9wG2TNhNlvMbFCZ9cLrIDnDh](https://zdoc-images.s3.us-west-2.amazonaws.com/YSY9wG2TNhNlvMbFCZ9cLrIDnDh.png)

以下の詳細なステップバイステップガイドに従って、Google Cloud Marketplace のプライベートオファーをサブスクライブできます。

<Procedures>

1. プライベートオファーについて Zilliz アカウントエグゼクティブに問い合わせます。

    [Zilliz アカウントエグゼクティブに問い合わせる](https://zilliz.com/contact-sales)際には、オファー受け取り用の [Google Cloud 請求先アカウント ID](https://docs.cloud.google.com/billing/docs/how-to/find-billing-account-id) とメールアドレスを提供する必要があります。

1. メールの受信トレイを確認します。

    件名が **New Private Offer from Zilliz** の Google Cloud Marketplace からのメールを探します。メール内の **Review Offer** ボタンをクリックします。

    ![Oawqwr3rDheYWibpPwQclqh0n3d](https://zdoc-images.s3.us-west-2.amazonaws.com/Oawqwr3rDheYWibpPwQclqh0n3d.png)

    <Admonition type="info" title="Note">

    オファーの有効期限が切れる前に、オファーを受け入れる必要があります。オファーの有効期限が切れている場合は、アカウントエグゼクティブに問い合わせてください。

    </Admonition>

1. オファーの詳細を確認し、オファーを受け入れます。

    ![NGJ1w2fVKh9ED1bMqK4cuzq2n5w](https://zdoc-images.s3.us-west-2.amazonaws.com/NGJ1w2fVKh9ED1bMqK4cuzq2n5w.png)

1. Zilliz にサインアップします。

    オファーの購入が完了すると、**Accepted! Now sign up with Zilliz** というタイトルのダイアログボックスがページに表示されます。

    **Sign up** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    このステップを完了する必要があります。完了しない場合、プライベートオファーのサブスクリプションはどの Zilliz Cloud 組織にもリンクされません。

    </Admonition>

    ![IOkkwz2A6hexfnbiBBfcGGmNnxc](https://zdoc-images.s3.us-west-2.amazonaws.com/IOkkwz2A6hexfnbiBBfcGGmNnxc.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![WZuibFtHLofsE5xOfTPccb4Xnxe](https://zdoc-images.s3.us-west-2.amazonaws.com/wzuibfthlofse5xoftpccb4xnxe.png "WZuibFtHLofsE5xOfTPccb4Xnxe")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択できる組織がない場合、または質問がある場合は、[Zilliz サポート](http://support.zilliz.com) に問い合わせてください。

        ![EGjCbIHRGoDylPxCNQdc4YT6nTd](https://zdoc-images.s3.us-west-2.amazonaws.com/egjcbihrgodylpxcnqdc4yt6ntd.png "EGjCbIHRGoDylPxCNQdc4YT6nTd")

    1. プロセスが完了すると、次の確認ウィンドウが表示されます。

        ![Hcy6bjddpoGiJfxszMBccAalnoe](https://zdoc-images.s3.us-west-2.amazonaws.com/hcy6bjddpogijfxszmbccaalnoe.png "Hcy6bjddpoGiJfxszMBccAalnoe")

    1. Zilliz Cloud の **Billing** ページで **Payment Method** セクションを確認します。ID アイコンにカーソルを合わせると、サブスクリプションを確認できます。

        ![XoiTbm6HzoZMCMxCttVco12GnAn](https://zdoc-images.s3.us-west-2.amazonaws.com/xoitbm6hzozmcmxcttvco12gnan.png "XoiTbm6HzoZMCMxCttVco12GnAn")

</Procedures>

## プライベートオファーを更新する\{#renew-your-private-offer}

プライベートオファーの有効期限が近づくと、Zilliz から更新用の新しいプライベートオファーのリンクが送信されます。更新プロセスについて質問がある場合は、アカウントエグゼクティブに問い合わせてください。

<Admonition type="info" title="Note">

Google Cloud Marketplace では、更新は既存のプライベートオファーの注文で処理されます。更新が有効になると、現在のプライベートオファーのサブスクリプションから継続されるため、サブスクリプションを Zilliz Cloud 組織に再度リンクする必要はありません。

</Admonition>

更新プロセスの概要は次のとおりです。

![CbdUwGifPh2rvFbk0F4c1OVFnxh](https://zdoc-images.s3.us-west-2.amazonaws.com/CbdUwGifPh2rvFbk0F4c1OVFnxh.png)

以下の詳細なステップバイステップガイドに従って、Google Cloud Marketplace のプライベートオファーをサブスクライブできます。

<Procedures>

1. メールの受信トレイを確認します。

    1. 件名が **New Private Offer from Zilliz** の Google Cloud Marketplace からのメールを探します。メール内の **Review Offer** ボタンをクリックします。

        ![DYogwUgizhEYNnbIks9cqZVcn1f](https://zdoc-images.s3.us-west-2.amazonaws.com/DYogwUgizhEYNnbIks9cqZVcn1f.png)

1. オファーの詳細を確認し、オファーを受け入れます。

    ![Y6cAwGfu0hBF5obUyWScaR63njf](https://zdoc-images.s3.us-west-2.amazonaws.com/Y6cAwGfu0hBF5obUyWScaR63njf.png)

1. オファーが正常に更新されました。

    **Amendment request sent to Zilliz** というタイトルのダイアログボックスが表示されたら、Zilliz Cloud での更新プロセスは完了です。

    ![O7r8wYN4lhED5qbVkrScNkpAned](https://zdoc-images.s3.us-west-2.amazonaws.com/O7r8wYN4lhED5qbVkrScNkpAned.png)

1. 更新を確認します。

    1. [Google Cloud Orders](https://console.cloud.google.com/marketplace/orders) ページに移動できます。請求先アカウントを選択し、注文 ID をクリックして詳細を表示します。

        ![A3piwyJD6hz3qwbzry0cAYSunRc](https://zdoc-images.s3.us-west-2.amazonaws.com/A3piwyJD6hz3qwbzry0cAYSunRc.png)

    1. **Key Events** セクションで、既存の注文が正常に修正され、プライベートオファーが新しい契約終了日で更新されたことを確認できます。

        ![SlGfwioVMhP8uqbFi0ucDEMOnmd](https://zdoc-images.s3.us-west-2.amazonaws.com/SlGfwioVMhP8uqbFi0ucDEMOnmd.png)

</Procedures>

## パブリックオファーからプライベートオファーに切り替える\{#switch-from-a-public-offer-to-a-private-offer}

[プライベートオファーの更新](./subscribe-on-gcp-marketplace-private-offer#renew-your-private-offer)と同様に、パブリックオファーからプライベートオファーに切り替えるには、新しいプライベートオファーを受け入れる必要があります。受け入れると、新しいプライベートオファーが以前のパブリックオファーを自動的に置き換えます。新しいオファーは引き続き Zilliz Cloud 組織に再度リンクする必要があります。

## プライベートオファーのサブスクリプションをキャンセルする\{#cancel-private-offer-subscription}

Google Cloud Marketplace からプライベートオファーのサブスクリプションをキャンセルできます。

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能にアクセスできなくなります。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. [Google Cloud Orders](https://console.cloud.google.com/marketplace/orders) ページに移動します。

1. 該当する **Cloud Billing account** を選択します。

1. プライベートオファーの注文を見つけます。

1. **Actions** で **Contact support** をクリックします。Zilliz Cloud サポートポータルにリダイレクトされます。アクティブなプライベートオファーの注文のキャンセルをリクエストするチケットを作成します。

    アカウントエグゼクティブに問い合わせてキャンセルを依頼することもできます。

1. Zilliz がキャンセルリクエストを処理すると、Cloud Marketplace で注文をキャンセルできるという通知が Google Cloud から届きます。

</Procedures>

詳細については、[受け入れ済みのオファーを管理する](https://docs.cloud.google.com/marketplace/docs/offers/manage-accepted-offer) を参照してください。

## FAQ\{#faq}

**プライベートオファーの有効期限が切れ、更新されなかった場合はどうなりますか？**

プライベートオファーの有効期限が切れ、更新されない場合、Google Cloud Marketplace のサブスクリプションはプライベートオファーの条件を失います。Zilliz Cloud 組織で有効な支払い方法または残りのクレジットがない場合、高度な機能へのアクセスが無効になり、組織は凍結されます。

**プライベートオファーを受け入れたものの、Zilliz Cloud へのサインアップを完了しなかった場合はどうなりますか？**

プライベートオファーを受け入れたものの、**Sign up with Zilliz Cloud** を完了しなかった場合、Marketplace サブスクリプションは作成されますが、どの Zilliz Cloud 組織にもリンクされません。その結果、組織はプライベートオファーを支払い方法として使用できません。

セットアップを完了するには、次の操作を行います。

<Procedures>

1. **Google Cloud Marketplace > Your orders** に移動し、Zilliz Cloud の注文を見つけます。製品名をクリックします。

    ![YgzQwi6xDh8eVFbgOSLcNElVnNh](https://zdoc-images.s3.us-west-2.amazonaws.com/YgzQwi6xDh8eVFbgOSLcNElVnNh.png)

1. **Manage on provider** をクリックします。

    ![GO3bwCnjWhyzT0bZCk3cpyHonPH](https://zdoc-images.s3.us-west-2.amazonaws.com/GO3bwCnjWhyzT0bZCk3cpyHonPH.png)

1. Zilliz Cloud にリダイレクトされます。Zilliz Cloud で操作を完了してください。

    ![RYtsbHgYUoaFBuxOspXcxIlrn5b](https://zdoc-images.s3.us-west-2.amazonaws.com/rytsbhgyuoafbuxospxcxilrn5b.png "RYtsbHgYUoaFBuxOspXcxIlrn5b")

</Procedures>

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、選択可能な組織がない場合はどうすればよいですか？**

考えられる理由はいくつかあります。

- **権限が不足している**

    これは、十分な権限がない場合に発生することがあります。選択できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member にすぎない場合は、必要な権限がありません。組織の所有者に問い合わせて支援を求めてください。

- **すべての組織がすでに Marketplace サブスクリプションに正常にリンクされている**

    これは、すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生することがあります。選択できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合、

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除し、その後で新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成する](./organization-settings#create-an-organization)ことができます。

- **リストに組織がない**

    - これは、アカウントが閉鎖されている場合、またはすべての組織から退出している場合に発生することがあります。UI は次のようになります。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合、次の操作を行えます。

    - [新しい組織を作成する](./organization-settings#create-an-organization)。

    - 他のユーザーに依頼して、[招待](./manage-platform-users#invite-organization-members)してもらい、Organization Owner ロールを付与してもらいます。
