---
title: "AWS Marketplace で Zilliz Cloud の請求を分離する | Cloud"
slug: /separate-zilliz-cloud-billing-on-aws-marketplace
sidebar_label: "AWS Marketplace"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ビジネスユニット、チーム、ユースケース、アプリケーション、またはコストセンターごとに AWS Marketplace で Zilliz Cloud の請求を分離する必要がある場合、推奨されるパターンは、ビジネスユニットごとに AWS メンバーアカウント 1 つ、AWS Marketplace サブスクリプション 1 つ、Zilliz Cloud 組織 1 つを使用することです。 | Cloud"
type: origin
token: V7nZwzmpFiOokGksfTqcAcjcnXh
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# AWS Marketplace で Zilliz Cloud の請求を分離する

ビジネスユニット、チーム、ユースケース、アプリケーション、またはコストセンターごとに AWS Marketplace で Zilliz Cloud の請求を分離する必要がある場合、推奨されるパターンは、ビジネスユニットごとに AWS の[メンバーアカウント](https://docs.aws.amazon.com/organizations/latest/userguide/orgs-manage_accounts_members.html) 1 つ、AWS Marketplace サブスクリプション 1 つ、Zilliz Cloud 組織 1 つを使用することです。

AWS は請求ビューを提供します。Zilliz Cloud は[使用状況](./analyze-cost)ビューを提供します。AWS 側の請求分離には、ビジネスユニットごとに Zilliz Cloud 組織を 1 つ使用し、対応する AWS メンバーアカウントから購入した Marketplace サブスクリプションにバインドします。

## 概要\{#overview}

AWS Marketplace で Zilliz Cloud の請求を分離するには、各請求単位を、AWS メンバーアカウント 1 つ、Zilliz Cloud の AWS Marketplace サブスクリプション 1 つ、および Zilliz Cloud 組織 1 つにマッピングする必要があります。

この設定では、[AWS Billing and Cost Management](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/billing-what-is.html) は、選択した AWS メンバーアカウントの Marketplace 料金を表示します。一括請求では、組織は**管理アカウント**を通じて支払う**1 つの請求書**を受け取りますが、使用状況とコストは**メンバーアカウント**ごとに引き続き追跡できます。

![GvudwMSj7hDpbQbdIrqcGBbrn7e](https://zdoc-images.s3.us-west-2.amazonaws.com/GvudwMSj7hDpbQbdIrqcGBbrn7e.png)

この設定では、次のようになります。

- [AWS Organizations の管理アカウント](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html#account)が[一括請求書](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/consolidated-billing.html)を受け取り、支払います。

- 各 AWS メンバーアカウントは、コストの追跡とコスト配分のために引き続き表示されます。

- [AWS Marketplace サブスクリプション](https://docs.aws.amazon.com/marketplace/latest/buyerguide/buyer-managing-subscriptions.html)は、購入または承諾した AWS メンバーアカウントに属します。

- [プライベートオファー](https://docs.aws.amazon.com/marketplace/latest/buyerguide/private-offers-page.html)を使用する場合は、オファーがサブスクライブする AWS アカウントに延長されていることを確認してください。AWS Organizations と一括請求を使用する購入者は、オファーの延長および管理方法に応じて、管理アカウントまたはメンバーアカウントのいずれかからプライベートオファーを承諾できます。

- [Private Marketplace](https://docs.aws.amazon.com/marketplace/latest/buyerguide/buyer-private-marketplace.html)が有効な場合、メンバーアカウントがサブスクライブする前に、関連するアカウント、OU、または組織に対して製品を承認する必要がある場合があります。

次に、3つの異なるチームの請求を分離する例を示します。

```plaintext
AWS Organizations management account / consolidated bill
+-- AWS member account: team-a
|   +-- AWS Marketplace SaaS subscription: Zilliz Cloud - team-a
|       +-- Zilliz organization: org-team-a
|           +-- Project: project-team-a
|               +-- Cluster(s)
|
+-- AWS member account: team-b
|   +-- AWS Marketplace SaaS subscription: Zilliz Cloud - team-b
|       +-- Zilliz organization: org-team-b
|           +-- Project: project-team-b
|               +-- Cluster(s)
|
+-- AWS member account: team-c
    +-- AWS Marketplace SaaS subscription: Zilliz Cloud - team-c
        +-- Zilliz organization: org-team-c
            +-- Project: project-team-c
                +-- Cluster(s)
```

<Admonition type="info" title="Note">

社内での使用状況の分離のみが必要な場合は、複数のプロジェクトを持つ 1 つの組織を使用する方が簡単です。このモデルでは、Azure Marketplace の料金は 1 つのサブスクリプションの下にまとめられたままで、使用状況の内訳は Zilliz Cloud の使用状況分析でのみ確認できます。

</Admonition>

### 比較\{#comparison}

| モデル | AWS Marketplace の料金を分離 | プロジェクトまたはチームごとに Zilliz の使用状況を分離 | 最適な用途 |
| --- | --- | --- | --- |
| ビジネスユニットごとに 1 つの組織 | はい | はい | メンバーアカウントごとに AWS 側のコスト分離が必要なチーム。 |
| 複数のプロジェクトを持つ 1 つの組織 | いいえ | はい | 社内の使用状況の内訳のみ |

## 複数組織の設定\{#multi-organization-setup}

各ビジネスユニットで AWS Marketplace の請求を個別に分離する必要がある場合は、このモデルを使用します。

### 複数の組織を準備する\{#prepare-multiple-organizations}

新しい Zilliz Cloud アカウントを登録すると、デフォルトの組織が 1 つ自動的に作成されます。

複数の組織を準備するには、次の手順を実行します。

<Procedures>

1. [サポートチケットを送信](http://support.zilliz.com)して、複数組織機能を有効にできるように依頼します。

1. 機能が有効になったら、手動で[新しい組織を作成](./organization-settings#create-an-organization)できます。

</Procedures>

各組織には、次のものが個別にあります。

- 請求と支払い方法

- ユーザーと RBAC

- プロジェクト

- クラスター

- 使用状況分析データ

### 各組織に Marketplace サブスクリプションを 1 つバインドする\{#bind-one-marketplace-subscription-to-each-organization}

各ビジネスユニットについて、次の手順を実行します。

<Procedures>

1. 対象の請求単位の AWS メンバーアカウントを使用して [AWS Marketplace](https://aws.amazon.com/marketplace) にサインインします。

1. Zilliz Cloud で、対象の請求単位に対応する Zilliz Cloud 組織に移動します。

1. Zilliz Cloud の Billing ページで **+ Add Payment Method** をクリックし、**Marketplace** を選択します。**Subscribe Now** をクリックします。

    ![支払い方法がバインドされていない場合、Billing ページに Add Payment Method カードが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-billing-page-shows-an-add-payment-method-card-when-no-payment-method-is-bound.png "支払い方法がバインドされていない場合、Billing ページに Add Payment Method カードが表示されます。")

    ![支払い方法ダイアログには 3 つの Marketplace チャネルが表示され、各組織が独自のサブスクリプションをバインドできます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-payment-method-dialog-exposes-the-three-marketplace-channels-so-each-organization-can-bind-its-own-subscription.png "支払い方法ダイアログには 3 つの Marketplace チャネルが表示され、各組織が独自のサブスクリプションをバインドできます。")

1. AWS Marketplace にリダイレクトされます。そこで購入を完了します。

    詳細については、[AWS Marketplace でのサブスクライブ](./subscribe-on-aws-marketplace)を参照してください。

1. AWS Marketplace で **Set up your account** をクリックした後、一致する Zilliz Cloud 組織を選択します。

1. 必要に応じて組織 ID を確認します。

1. 認証を完了します。

</Procedures>

<Admonition type="info" title="Note">

- 各 Marketplace サブスクリプションは、1 つの Zilliz Cloud 組織にのみリンクできます。

- Marketplace サブスクリプションを Zilliz Cloud 組織にバインドするには、その組織の Organization Owner または Organization Billing Admin である必要があります。

- 購入を完了する AWS ユーザーまたはロールには、AWS Marketplace 製品をサブスクライブする権限が必要です。AWS は、[`AWSMarketplaceManageSubscriptions`](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSMarketplaceManageSubscriptions.html) や [`AWSMarketplaceFullAccess`](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSMarketplaceFullAccess.html) などの Marketplace 管理ポリシーを提供します。

</Admonition>

### AWS の請求書を受け取り、料金を個別に確認する\{#receive-aws-invoices-and-view-charges-separately}

- 請求書は Zilliz Cloud ではなく AWS を通じて発行されます。

- [AWS Billing and Cost Management](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/billing-what-is.html)は、各 AWS メンバーアカウントの Marketplace 料金を表示します。

- メンバーアカウントが AWS Organizations にある場合、管理アカウントは[一括請求書](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/consolidated-billing.html)を受け取り、メンバーアカウント全体の料金を追跡できます。

- 各ビジネスユニットの Zilliz Cloud の支出は、それぞれの AWS Marketplace サブスクリプションの下に表示されます。

- AWS Marketplace の[サブスクリプションの詳細](https://docs.aws.amazon.com/marketplace/latest/buyerguide/buyer-managing-subscriptions.html)には、製品、ベンダー、契約 ID、契約ステータス、料金の概要、および該当する場合は発注書の詳細が含まれます。

- AWS 側のコスト配分は、AWS アカウント構造、[コスト配分タグ](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-alloc-tags.html)、[コストカテゴリ](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-cost-categories.html)、および[発注書](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-purchase-orders.html)モデルに従うことができます。

- 請求書の表示形式は、AWS アカウント、AWS Organizations、請求、および Marketplace 契約の構成によって異なります。

### 各組織で使用状況を個別に確認する\{#check-usage-separately-in-each-organization}

各 Zilliz Cloud 組織内で、Zilliz Cloud の[使用状況](./analyze-cost)分析を使用して、次の項目ごとに詳細を絞り込みます。

- プロジェクト

- クラスター

- 期間

- コストタイプ

- リージョン

これにより、AWS の請求では表示されない詳細な使用状況ビューが得られます。

<Admonition type="info" title="Note">

- 請求済みの Marketplace 料金と請求書には、AWS Billing and Cost Management を使用します。

- 各組織内のプロジェクトレベルおよびクラスターレベルの使用状況には、Zilliz Cloud の Usage ページを使用します。

</Admonition>

### AWS の請求と Zilliz Cloud の使用状況を突き合わせる\{#reconcile-aws-billing-and-zilliz-cloud-usage}

AWS の請求ビューと Zilliz Cloud の使用状況ビューを突き合わせるには、次のコンポーネントを使用します。

- AWS Organizations の管理アカウント ID

- AWS メンバーアカウント ID

- AWS Marketplace サブスクリプションまたは契約 ID

- Zilliz Cloud 組織名と組織 ID

- Zilliz Cloud プロジェクト名とプロジェクト ID

- Zilliz Cloud クラスター名とクラスター ID

## 考慮事項\{#considerations}

- AWS 側の Marketplace 支出をチームごとに分離する必要がある場合は、ビジネスユニットごとに AWS メンバーアカウント 1 つ、AWS Marketplace サブスクリプション 1 つ、Zilliz Cloud 組織 1 つを使用します。

- 社内の使用状況の分離のみが必要な場合は、複数のプロジェクトを持つ Zilliz Cloud 組織 1 つの方が簡単ですが、AWS Marketplace の料金は分離されません。

- AWS 請求書 PDF を分離できるかどうかは、AWS アカウント構造、AWS Organizations の設定、請求構成、および Marketplace 契約条件によって異なります。Zilliz Cloud のアーキテクチャだけでは保証されません。

- コミット済み支出、プライベートオファー、発注書、複数の Marketplace サブスクリプションにまたがる共有コミットメントなどの商取引条件は、AWS Sales または Marketplace Operations に確認してください。
