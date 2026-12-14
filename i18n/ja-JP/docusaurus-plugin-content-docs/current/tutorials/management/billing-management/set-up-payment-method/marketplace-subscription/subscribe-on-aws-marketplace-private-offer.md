---
title: "AWS Marketplace でプライベートオファーに登録する | Cloud"
slug: /subscribe-on-aws-marketplace-private-offer
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "AWS Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタム購入オプションです。AWS Marketplace の商品ページに表示される標準の価格と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの価格、カスタム契約条件、特定の契約期間、および定義済みの支払いスケジュールを含めることができます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-aws-marketplace-private-offer
sidebar_label: "AWS Marketplace（プライベートオファー）"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-aws-marketplace-private-offer/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# AWS Marketplace でプライベートオファーに登録する

AWS Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタム購入オプションです。AWS Marketplace の商品ページに表示される標準の価格と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの価格、カスタム契約条件、特定の契約期間、および定義済みの支払いスケジュールを含めることができます。

割引価格、コミット済み支出、エンタープライズ向けの調達条件、特定の AWS アカウントに紐づく契約など、組織としてカスタムの商用条件が必要な場合は、プライベートオファーを使用します。プライベートオファーは、Zilliz がオファーに含めた AWS アカウント ID にのみ表示されます。

Zilliz Cloud のプライベートオファーが必要な場合は、[Zilliz のアカウントエグゼクティブにお問い合わせください](https://zilliz.com/contact-sales)。その際、オファーを受け取る AWS アカウント ID、予定している契約期間、使用要件、および組織で含める必要がある調達または請求要件をお知らせください。

## 事前準備\{#before-you-start}

AWS Marketplace でプライベートオファーに登録する前に、以下の条件を満たしていることを確認してください。

- Zilliz Cloud アカウントと[組織](./organization-settings)があること。

- プライベートオファーを受け取って承諾するための [AWS アカウント ID](https://docs.aws.amazon.com/IAM/latest/UserGuide/console-account-id.html) があること。

- `AWSMarketplaceManageSubscriptions` マネージドポリシーなど、AWS Marketplace 製品を登録するための権限があること。

- Zilliz Cloud で Organization Owner または Organization Billing Admin であること。Marketplace サブスクリプションを Zilliz Cloud 組織にリンクするには、これらの権限が必要です。

## プライベートオファーに登録する\{#subscribe-to-a-private-offer}

登録プロセスの概要は以下のとおりです。

![I0BNwWPPnhoWZrbMZWnccBE1nYe](https://zdoc-images.s3.us-west-2.amazonaws.com/I0BNwWPPnhoWZrbMZWnccBE1nYe.png)

AWS Marketplace でプライベートオファーに登録するには、以下の詳細な手順に従ってください。

<Procedures>

1.  プライベートオファーについて、Zilliz のアカウントエグゼクティブに問い合わせます。

    [Zilliz のアカウントエグゼクティブに問い合わせる](https://zilliz.com/contact-sales)際は、プライベートオファーを受け取るための AWS アカウント ID をお知らせください。

1. メールの受信トレイを確認します。

    1. 件名が **You have a new Private Offer** の AWS Marketplace からのメールを探します。このメールには、オファーにアクセスできる AWS アカウント ID が記載されています。

    1. メール内の **AWS Marketplace console private offers page** リンクをクリックします。サインインを求められたら、メールに記載されているものと同じアカウント ID で AWS にサインインします。そうしないと、プライベートオファーを表示できない場合があります。

        ![AAEEwdD8zhamcKbFjB8cr1j7nFc](https://zdoc-images.s3.us-west-2.amazonaws.com/AAEEwdD8zhamcKbFjB8cr1j7nFc.png)

        <Admonition type="info" title="Note">

        オファーは有効期限までに承諾する必要があります。有効期限が切れている場合は、アカウントエグゼクティブにお問い合わせください。

        </Admonition>

1. オファーの詳細を確認し、オファーを承諾します。

    請求書に発注書（PO）番号を含めるには、**Add a purchase order** を選択し、必要な情報を入力します。発注書が不要な場合は、**No purchase order** を選択します。

    **Accept offer** をクリックします。

    ![Xn6qwEcmihhj0LbwOXicnRgMnCh](https://zdoc-images.s3.us-west-2.amazonaws.com/Xn6qwEcmihhj0LbwOXicnRgMnCh.png)

1. リクエストが完了するまで待ちます。

    AWS Marketplace に「Y*our request is in progress, this will take a few minutes. Don't refresh or close this page. Meanwhile, you can set up your account on the vendor's website.*」というメッセージが表示されます。

    ![TrnVwl8sHhW8yLbHI0bcVMO7ntf](https://zdoc-images.s3.us-west-2.amazonaws.com/TrnVwl8sHhW8yLbHI0bcVMO7ntf.png)

1. アカウントをセットアップします。

    リクエストが完了すると、AWS Marketplace ページの上部に緑色の確認バナーが表示されます。

    **Set up your account** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    この手順は必須です。完了しないと、プライベートオファーのサブスクリプションが Zilliz Cloud 組織にリンクされません。

    </Admonition>

    ![PJGGwBu6nh8lSQbZK1ac2wfhn0d](https://zdoc-images.s3.us-west-2.amazonaws.com/PJGGwBu6nh8lSQbZK1ac2wfhn0d.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![Q6PDbtOwioM06kxe46ecIAKCnMh](https://zdoc-images.s3.us-west-2.amazonaws.com/q6pdbtowiom06kxe46eciakcnmh.png "Q6PDbtOwioM06kxe46ecIAKCnMh")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択できる組織がない場合やご不明な点がある場合は、[Zilliz サポート](http://support.zilliz.com) にお問い合わせください。

        ![HvVkbNvp9oe5wIxkdWvcDMWJnNc](https://zdoc-images.s3.us-west-2.amazonaws.com/hvvkbnvp9oe5wixkdwvcdmwjnnc.png "HvVkbNvp9oe5wIxkdWvcDMWJnNc")

    1. 処理が完了すると、以下の確認ウィンドウが表示されます。

        ![REvibD9Nvog0X9xsNGMcwrvynTg](https://zdoc-images.s3.us-west-2.amazonaws.com/revibd9nvog0x9xsngmcwrvyntg.png "REvibD9Nvog0X9xsNGMcwrvynTg")

    1. Zilliz Cloud の **Billing** ページで **Payment Method** セクションを見つけます。ID アイコンにカーソルを合わせると、サブスクリプションを確認できます。

        ![NjQObiKEco940qxMYSpc8g0mnHb](https://zdoc-images.s3.us-west-2.amazonaws.com/njqobikeco940qxmyspc8g0mnhb.png "NjQObiKEco940qxMYSpc8g0mnHb")

</Procedures>

## プライベートオファーを更新する\{#renew-your-private-offer}

プライベートオファーの有効期限が近づくと、Zilliz から更新用の新しいプライベートオファーリンクが送信されます。更新プロセスについてご不明な点がある場合は、アカウントエグゼクティブにお問い合わせください。

<Admonition type="info" title="Note">

AWS Marketplace では、更新は新しいプライベートオファーを承諾することで行います。承諾すると、新しいオファーが自動的に以前のオファーを置き換えます。なお、新しいオファーを Zilliz Cloud 組織に再度リンクする必要があります。

</Admonition>

更新プロセスの概要は以下のとおりです。

![GKcDwCIv4hVc12bEFPvcXshQniR](https://zdoc-images.s3.us-west-2.amazonaws.com/GKcDwCIv4hVc12bEFPvcXshQniR.png)

AWS Marketplace でプライベートオファーを更新するには、以下の詳細な手順に従ってください。

<Procedures>

1. メールの受信トレイを確認します。

    1. 件名が **You have a new Private Offer** の AWS Marketplace からのメールを探します。このメールには、オファーにアクセスできる AWS アカウント ID が記載されています。

    1. メール内の **AWS Marketplace console private offers page** リンクをクリックします。サインインを求められたら、メールに記載されているものと同じアカウント ID で AWS にサインインします。

        ![GvHEwgn55hnE1fbRg1Mcg8UEnOc](https://zdoc-images.s3.us-west-2.amazonaws.com/GvHEwgn55hnE1fbRg1Mcg8UEnOc.png)

1. AWS Marketplace ページの **Your offers** セクションに移動し、正しいオファーが選択されていることを確認します。**Offer ID** がメールに記載されている ID と一致している必要があります。

    「**Accepting this offer replaces your current agreement**」というメッセージが表示されます。

    ![NLAjwwr9ahgutebTFJKcVyntnxb](https://zdoc-images.s3.us-west-2.amazonaws.com/NLAjwwr9ahgutebTFJKcVyntnxb.png)

1. オファーの詳細を確認し、オファーを承諾します。

    請求書に発注書（PO）番号を含めるには、**Add a purchase order** を選択し、必要な情報を入力します。発注書が不要な場合は、**No purchase order** を選択します。

    **Accept offer** をクリックします。

    ![YHQxwYXemhfrvubRftzcjBSPn7e](https://zdoc-images.s3.us-west-2.amazonaws.com/YHQxwYXemhfrvubRftzcjBSPn7e.png)

1. リクエストが完了するまで待ちます。

    AWS Marketplace に「*Your request is in progress, this will take a few minutes. Don't refresh or close this page. Meanwhile, you can set up your account on the vendor's website.*」というメッセージが表示されます。

    <Admonition type="info" title="Note">

    この時点では **Set up your account** をクリック**しないでください**。リクエストが完了するまでお待ちください。

    リクエストの完了前にクリックすると、オファーを Zilliz Cloud 組織にリンクする際に「No organization available」と表示される場合があります。これは、以前のプライベートオファーのリンク解除がまだ完了していないためです。

    </Admonition>

1. アカウントをセットアップします。

    リクエストが完了すると、AWS Marketplace ページの上部に緑色の確認バナーが表示されます。

    **Set up your account** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    この手順は必須です。完了しないと、プライベートオファーのサブスクリプションが Zilliz Cloud 組織にリンクされません。

    </Admonition>

    ![SEMzwPBZNh5ejWbOOdAcmPJunRf](https://zdoc-images.s3.us-west-2.amazonaws.com/SEMzwPBZNh5ejWbOOdAcmPJunRf.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![U3fHb1ZF1o9AWnxYyztcTcpBnXe](https://zdoc-images.s3.us-west-2.amazonaws.com/u3fhb1zf1o9awnxyyztctcpbnxe.png "U3fHb1ZF1o9AWnxYyztcTcpBnXe")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択できる組織がない場合やご不明な点がある場合は、[Zilliz サポート](http://support.zilliz.com) にお問い合わせください。

        ![KgGJbyKCsoT15cxTzgDcsadWnHc](https://zdoc-images.s3.us-west-2.amazonaws.com/kggjbykcsot15cxtzgdcsadwnhc.png "KgGJbyKCsoT15cxTzgDcsadWnHc")

    1. 処理が完了すると、以下の確認ウィンドウが表示されます。

        ![Rbp1bcYjJoFfyjxf2s7cLO8KnQh](https://zdoc-images.s3.us-west-2.amazonaws.com/rbp1bcyjjoffyjxf2s7clo8knqh.png "Rbp1bcYjJoFfyjxf2s7cLO8KnQh")

    1. Zilliz Cloud の **Billing** ページで **Payment Method** セクションを見つけます。ID アイコンにカーソルを合わせると、サブスクリプションを確認できます。

        ![G15cbgalfoDgRExOSBWcfbzlnxd](https://zdoc-images.s3.us-west-2.amazonaws.com/g15cbgalfodgrexosbwcfbzlnxd.png "G15cbgalfoDgRExOSBWcfbzlnxd")

</Procedures>

## パブリックオファーからプライベートオファーに切り替える\{#switch-from-a-public-offer-to-a-private-offer}

[プライベートオファーの更新](./subscribe-on-aws-marketplace-private-offer#renew-your-private-offer)と同様に、パブリックオファーからプライベートオファーに切り替えるには、新しいプライベートオファーを承諾する必要があります。承諾すると、新しいプライベートオファーが以前のパブリックオファーを自動的に置き換えます。なお、新しいオファーを Zilliz Cloud 組織に再度リンクする必要があります。

## プライベートオファーのサブスクリプションをキャンセルする\{#cancel-private-offer-subscription}

プライベートオファーのサブスクリプションは、AWS Marketplace からキャンセルできます。

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能へのアクセスを失います。組織に残りのクレジットがない場合、またはすべてのクレジットが期限切れになっている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. プライベートオファーを承諾した AWS アカウントにサインインします。

1. AWS Marketplace コンソールを開き、**Manage subscriptions** に移動します。

1. Zilliz Cloud のサブスクリプションを見つけ、契約 ID をクリックします。

1. **Agreement** の下で **Actions** リストを開き、**Cancel subscription** を選択します。

1. **Cancel subscription** ダイアログボックスで **confirm** と入力し、**Yes, cancel subscription** を選択します。

</Procedures>

詳細については、[製品サブスクリプションのキャンセル](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html) を参照してください。

## FAQ\{#faq}

**プライベートオファーの有効期限が切れ、更新されなかった場合はどうなりますか？**

プライベートオファーの有効期限が切れ、更新されなかった場合、AWS Marketplace のサブスクリプションはプライベートオファーの条件を失います。Zilliz Cloud 組織に有効な支払い方法または残りのクレジットがない場合、高度な機能へのアクセスが無効になり、組織は凍結されます。

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、利用可能な組織がない場合はどうすればよいですか？**

いくつかの理由が考えられます。

- **権限が不足している場合**

    十分な権限がない場合にこの問題が発生することがあります。利用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![権限が不足している](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみの場合は必要な権限がないため、組織のオーナーにお問い合わせください。

- **すべての組織がすでに Marketplace サブスクリプションにリンクされている場合**

    すべての組織がすでに Marketplace サブスクリプションにリンクされている場合にこの問題が発生することがあります。利用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![Marketplace にリンク済み](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合は、以下の対応を行ってください。

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization)できます。

- **一覧に組織がない場合**

    - アカウントが閉鎖された場合や、すべての組織から退出した場合にこの問題が発生することがあります。UI は次のようになります。

    ![組織が見つからない](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合は、以下のいずれかの操作を行えます。

    - [新しい組織を作成](./organization-settings#create-an-organization)します。

    - 他のユーザーに、そのユーザーの組織への[招待](./manage-platform-users#invite-organization-members)を依頼し、**Organization Owner** のロールを付与してもらいます。
