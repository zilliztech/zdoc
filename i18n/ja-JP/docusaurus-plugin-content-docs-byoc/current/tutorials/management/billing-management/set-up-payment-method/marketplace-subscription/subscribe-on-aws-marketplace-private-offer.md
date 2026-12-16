---
title: "AWS Marketplace でプライベートオファーをサブスクライブする | BYOC"
slug: /subscribe-on-aws-marketplace-private-offer
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "AWS Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタムの購入オプションです。AWS Marketplace の製品ページに表示される標準の価格と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの価格、カスタムの契約条件、特定の契約期間、定義済みの支払いスケジュールを含めることができます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-aws-marketplace-private-offer
sidebar_label: "AWS Marketplace（プライベートオファー）"
sidebar_position: 84
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-aws-marketplace-private-offer/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# AWS Marketplace でプライベートオファーをサブスクライブする

AWS Marketplace のプライベートオファーは、Zilliz が組織向けに作成するカスタムの購入オプションです。AWS Marketplace の製品ページに表示される標準の価格と条件を使用するパブリックオファーとは異なり、プライベートオファーには、交渉済みの価格、カスタムの契約条件、特定の契約期間、定義済みの支払いスケジュールを含めることができます。

組織で、割引価格、コミット支出、エンタープライズ調達条件、特定の AWS アカウントに紐づく契約など、カスタムの商業条件が必要な場合は、プライベートオファーを使用します。プライベートオファーは、Zilliz がオファーに含める AWS アカウント ID にのみ表示されます。

Zilliz Cloud のプライベートオファーが必要な場合は、[Zilliz アカウントエグゼクティブに問い合わせてください](https://zilliz.com/contact-sales)。オファーを受け取る AWS アカウント ID、想定契約期間、使用要件、および組織で含める必要がある調達または請求の要件を提供してください。

## 事前準備\{#before-you-start}

AWS Marketplace でプライベートオファーをサブスクライブする前に、以下を確認してください。

- Zilliz Cloud アカウントと[組織](./organization-settings)があること。

- プライベートオファーを受け取って承諾する [AWS アカウント ID](https://docs.aws.amazon.com/IAM/latest/UserGuide/console-account-id.html) があること。

- `AWSMarketplaceManageSubscriptions` 管理ポリシーなど、AWS Marketplace 製品をサブスクライブする権限があること。

- Zilliz Cloud の Organization Owner または Organization Billing Admin であること。これらの権限は、Marketplace サブスクリプションを Zilliz Cloud 組織にリンクするために必要です。

## プライベートオファーをサブスクライブする\{#subscribe-to-a-private-offer}

サブスクリプション手順の概要を以下に示します。

![I0BNwWPPnhoWZrbMZWnccBE1nYe](https://zdoc-images.s3.us-west-2.amazonaws.com/I0BNwWPPnhoWZrbMZWnccBE1nYe.png)

以下の詳細なステップバイステップガイドに従って、AWS Marketplace でプライベートオファーをサブスクライブできます。

<Procedures>

1.  プライベートオファーについて、Zilliz アカウントエグゼクティブに連絡します。

    AWS Marketplace のプライベートオファーについて[Zilliz アカウントエグゼクティブに問い合わせる](https://zilliz.com/contact-sales)際には、プライベートオファーを受け取るために AWS アカウント ID を提供する必要があります。

1. メールの受信トレイを確認します。

    1. 件名が **You have a new Private Offer** の AWS Marketplace からのメールを探します。このメールには、オファーにアクセスできる AWS アカウント ID が記載されています。

    1. メール内の **AWS Marketplace console private offers page** リンクをクリックします。プロンプトが表示されたら、メールに記載されているものと同じアカウント ID で AWS にサインインします。そうしないと、プライベートオファーを表示できない場合があります。

        ![AAEEwdD8zhamcKbFjB8cr1j7nFc](https://zdoc-images.s3.us-west-2.amazonaws.com/AAEEwdD8zhamcKbFjB8cr1j7nFc.png)

        <Admonition type="info" title="Note">

        プライベートオファーは有効期限までに承諾する必要があります。オファーの有効期限が切れている場合は、アカウントエグゼクティブに連絡してください。

        </Admonition>

1. オファーの詳細を確認し、オファーを承諾します。

    請求書に発注書（PO）番号を含めるには、**Add a purchase order** を選択し、必要な情報を入力します。発注書が不要な場合は、**No purchase order** を選択します。

    **Accept offer** をクリックします。

    ![Xn6qwEcmihhj0LbwOXicnRgMnCh](https://zdoc-images.s3.us-west-2.amazonaws.com/Xn6qwEcmihhj0LbwOXicnRgMnCh.png)

1. リクエストが完了するまで待ちます。

    AWS Marketplace に「*リクエストは進行中です。数分かかります。このページを更新または閉じないでください。その間、ベンダーの Web サイトでアカウントを設定できます。*」というメッセージが表示されます。

    ![TrnVwl8sHhW8yLbHI0bcVMO7ntf](https://zdoc-images.s3.us-west-2.amazonaws.com/TrnVwl8sHhW8yLbHI0bcVMO7ntf.png)

1. アカウントを設定します。

    リクエストが完了すると、AWS Marketplace ページの上部に緑色の確認バナーが表示されます。

    **Set up your account** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    このステップを完了する必要があります。完了しない場合、プライベートオファーのサブスクリプションはどの Zilliz Cloud 組織にもリンクされません。

    </Admonition>

    ![PJGGwBu6nh8lSQbZK1ac2wfhn0d](https://zdoc-images.s3.us-west-2.amazonaws.com/PJGGwBu6nh8lSQbZK1ac2wfhn0d.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![Q6PDbtOwioM06kxe46ecIAKCnMh](https://zdoc-images.s3.us-west-2.amazonaws.com/q6pdbtowiom06kxe46eciakcnmh.png "Q6PDbtOwioM06kxe46ecIAKCnMh")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択可能な組織がない場合、または質問がある場合は、[Zilliz サポート](http://support.zilliz.com) に問い合わせてください。

        ![HvVkbNvp9oe5wIxkdWvcDMWJnNc](https://zdoc-images.s3.us-west-2.amazonaws.com/hvvkbnvp9oe5wixkdwvcdmwjnnc.png "HvVkbNvp9oe5wIxkdWvcDMWJnNc")

    1. プロセスが完了すると、次の確認ウィンドウが表示されます。

        ![REvibD9Nvog0X9xsNGMcwrvynTg](https://zdoc-images.s3.us-west-2.amazonaws.com/revibd9nvog0x9xsngmcwrvyntg.png "REvibD9Nvog0X9xsNGMcwrvynTg")

    1. Zilliz Cloud の **Billing** ページで **Payment Method** セクションを見つけます。ID アイコンにカーソルを合わせると、サブスクリプションを確認できます。

        ![NjQObiKEco940qxMYSpc8g0mnHb](https://zdoc-images.s3.us-west-2.amazonaws.com/njqobikeco940qxmyspc8g0mnhb.png "NjQObiKEco940qxMYSpc8g0mnHb")

</Procedures>

## プライベートオファーを更新する\{#renew-your-private-offer}

プライベートオファーの有効期限が近づくと、Zilliz から更新用の新しいプライベートオファーのリンクが送信されます。更新プロセスについて質問がある場合は、アカウントエグゼクティブに連絡してください。

<Admonition type="info" title="Note">

AWS Marketplace では、更新は新しいプライベートオファーを承諾することとして機能します。承諾すると、新しいオファーが自動的に前のオファーを置き換えます。新しいオファーを Zilliz Cloud 組織に再度リンクする必要があります。

</Admonition>

更新プロセスの概要を以下に示します。

![GKcDwCIv4hVc12bEFPvcXshQniR](https://zdoc-images.s3.us-west-2.amazonaws.com/GKcDwCIv4hVc12bEFPvcXshQniR.png)

以下の詳細なステップバイステップガイドに従って、AWS Marketplace でプライベートオファーをサブスクライブできます。

<Procedures>

1. メールの受信トレイを確認します。

    1. 件名が **You have a new Private Offer** の AWS Marketplace からのメールを探します。このメールには、オファーにアクセスできる AWS アカウント ID が記載されています。

    1. メール内の **AWS Marketplace console private offers page** リンクをクリックします。プロンプトが表示されたら、メールに記載されているものと同じアカウント ID で AWS にサインインします。

        ![GvHEwgn55hnE1fbRg1Mcg8UEnOc](https://zdoc-images.s3.us-west-2.amazonaws.com/GvHEwgn55hnE1fbRg1Mcg8UEnOc.png)

1. AWS Marketplace ページで **Your offers** セクションに移動し、正しいオファーが選択されていることを確認します。**Offer ID** は、メールに記載されている ID と一致する必要があります。

    **Accepting this offer replaces your current agreement** というプロンプトが表示されます。

    ![NLAjwwr9ahgutebTFJKcVyntnxb](https://zdoc-images.s3.us-west-2.amazonaws.com/NLAjwwr9ahgutebTFJKcVyntnxb.png)

1. オファーの詳細を確認し、オファーを承諾します。

    請求書に発注書（PO）番号を含めるには、**Add a purchase order** を選択し、必要な情報を入力します。発注書が不要な場合は、**No purchase order** を選択します。

    **Accept offer** をクリックします。

    ![YHQxwYXemhfrvubRftzcjBSPn7e](https://zdoc-images.s3.us-west-2.amazonaws.com/YHQxwYXemhfrvubRftzcjBSPn7e.png)

1. リクエストが完了するまで待ちます。

    AWS Marketplace に「*リクエストは進行中です。数分かかります。このページを更新または閉じないでください。その間、ベンダーの Web サイトでアカウントを設定できます。*」というメッセージが表示されます。

    <Admonition type="info" title="Note">

    この時点では **Set up your account** をクリックしないでください。リクエストが完了するまで待ってください。

    リクエストが完了する前にクリックすると、オファーを Zilliz Cloud 組織にリンクする際に「No organization available」と表示される場合があります。これは、前のプライベートオファーがまだリンク解除されていないためです。

    </Admonition>

1. アカウントを設定します。

    リクエストが完了すると、AWS Marketplace ページの上部に緑色の確認バナーが表示されます。

    **Set up your account** をクリックします。Zilliz Cloud にリダイレクトされます。

    <Admonition type="info" title="Note">

    このステップを完了する必要があります。完了しない場合、プライベートオファーのサブスクリプションはどの Zilliz Cloud 組織にもリンクされません。

    </Admonition>

    ![SEMzwPBZNh5ejWbOOdAcmPJunRf](https://zdoc-images.s3.us-west-2.amazonaws.com/SEMzwPBZNh5ejWbOOdAcmPJunRf.png)

1. Marketplace サブスクリプションを Zilliz Cloud 組織にリンクします。

    1. Zilliz Cloud アカウントにログインします。

        ![U3fHb1ZF1o9AWnxYyztcTcpBnXe](https://zdoc-images.s3.us-west-2.amazonaws.com/u3fhb1zf1o9awnxyyztctcpbnxe.png "U3fHb1ZF1o9AWnxYyztcTcpBnXe")

    1. Marketplace サブスクリプションにリンクする Zilliz Cloud 組織を選択します。

        選択可能な組織がない場合、または質問がある場合は、[Zilliz サポート](http://support.zilliz.com) に問い合わせてください。

        ![KgGJbyKCsoT15cxTzgDcsadWnHc](https://zdoc-images.s3.us-west-2.amazonaws.com/kggjbykcsot15cxtzgdcsadwnhc.png "KgGJbyKCsoT15cxTzgDcsadWnHc")

    1. プロセスが完了すると、次の確認ウィンドウが表示されます。

        ![Rbp1bcYjJoFfyjxf2s7cLO8KnQh](https://zdoc-images.s3.us-west-2.amazonaws.com/rbp1bcyjjoffyjxf2s7clo8knqh.png "Rbp1bcYjJoFfyjxf2s7cLO8KnQh")

    1. Zilliz Cloud の **Billing** ページで **Payment Method** セクションを見つけます。ID アイコンにカーソルを合わせると、サブスクリプションを確認できます。

        ![G15cbgalfoDgRExOSBWcfbzlnxd](https://zdoc-images.s3.us-west-2.amazonaws.com/g15cbgalfodgrexosbwcfbzlnxd.png "G15cbgalfoDgRExOSBWcfbzlnxd")

</Procedures>

## パブリックオファーからプライベートオファーに切り替える\{#switch-from-a-public-offer-to-a-private-offer}

[プライベートオファーの更新](./subscribe-on-aws-marketplace-private-offer#renew-your-private-offer)と同様に、パブリックオファーからプライベートオファーに切り替えるには、新しいプライベートオファーを承諾する必要があります。承諾すると、新しいプライベートオファーが自動的に前のパブリックオファーを置き換えます。新しいオファーを Zilliz Cloud 組織に再度リンクする必要があります。

## プライベートオファーのサブスクリプションをキャンセルする\{#cancel-private-offer-subscription}

AWS Marketplace からプライベートオファーのサブスクリプションをキャンセルできます。

<Admonition type="info" title="Note">

サブスクリプションをキャンセルすると、組織は Zilliz Cloud の高度な機能にアクセスできなくなります。組織に残りのクレジットがない場合、またはすべてのクレジットの有効期限が切れている場合、組織は直ちに凍結されます。

</Admonition>

<Procedures>

1. プライベートオファーを承諾した AWS アカウントにサインインします。

1. AWS Marketplace コンソールを開き、**Manage subscriptions** に移動します。

1. Zilliz Cloud サブスクリプションを見つけ、契約 ID をクリックします。

1. **Agreement** で **Actions** リストを開き、**Cancel subscription** を選択します。

1. **Cancel subscription** ダイアログボックスで **confirm** と入力し、**Yes, cancel subscription** を選択します。

</Procedures>

詳細については、[Canceling product subscriptions](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html) を参照してください。

## FAQ\{#faq}

**プライベートオファーの有効期限が切れ、更新されなかった場合はどうなりますか？**

プライベートオファーの有効期限が切れ、更新されなかった場合、AWS Marketplace サブスクリプションはプライベートオファーの条件を失います。Zilliz Cloud 組織で有効な支払い方法または残りのクレジットがない場合、高度な機能へのアクセスが無効になり、組織は凍結されます。

**Marketplace サブスクリプションを Zilliz Cloud にリンクする際に、選択可能な組織がない場合はどうすればよいですか？**

いくつかの理由が考えられます。

- **権限が不足している**

    十分な権限がない場合に発生することがあります。使用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    Marketplace サブスクリプションに組織をリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみである場合、必要な権限がありません。支援が必要な場合は、組織のオーナーに問い合わせてください。

- **すべての組織がすでに Marketplace サブスクリプションにリンクされている**

    すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生することがあります。使用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合、

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションをリンク解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプション用に複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization)できます。

- **リストに組織がない**

    - アカウントが閉鎖されている場合、またはすべての組織から退出している場合に発生することがあります。UI は次のようになります。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合、次の操作を行うことができます。

    - [新しい組織を作成します](./organization-settings#create-an-organization)。

    - 他のユーザーに、そのユーザーの組織へ[招待](./manage-platform-users#invite-organization-members)してもらい、Organization Owner のロールを付与してもらいます。
