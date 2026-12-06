---
title: "Microsoft Marketplace での Zilliz Cloud 課金の分離 | Cloud"
slug: /separate-zilliz-cloud-billing-on-azure-marketplace
sidebar_label: "Microsoft Marketplace"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ビジネスユニット、チーム、ユースケース、アプリケーション、コストセンターごとに Microsoft Marketplace で Zilliz Cloud の課金を分離する必要がある場合、推奨されるパターンは、ビジネスユニットごとに 1 つの Azure サブスクリプション、1 つの Microsoft Marketplace サブスクリプション、1 つの Zilliz Cloud 組織を使用することです。 | Cloud"
type: origin
token: RLu1wO0FpiisJxkkViQcq039nff
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Microsoft Marketplace での Zilliz Cloud 課金の分離

ビジネスユニット、チーム、ユースケース、アプリケーション、コストセンターごとに [Microsoft Marketplace](https://marketplace.microsoft.com/en-us/) で Zilliz Cloud の課金を分離する必要がある場合、推奨されるパターンは、ビジネスユニットごとに 1 つの Azure サブスクリプション、1 つの Microsoft Marketplace サブスクリプション、1 つの Zilliz Cloud 組織を使用することです。

課金ビューは Microsoft が提供し、[使用量](./analyze-cost) ビューは Zilliz Cloud が提供します。Microsoft 側で課金を分離するには、ビジネスユニットごとに 1 つの組織を使用します。

## 概要\{#overview}

Microsoft Marketplace で Zilliz Cloud の課金を分離するには、各課金単位を 1 つの Microsoft サブスクリプション、Zilliz Cloud 用の 1 つの Microsoft Marketplace サブスクリプション、および 1 つの Zilliz Cloud 組織にマッピングする必要があります。

![AaIlw5K0ThgXP7bBjGvczyIZnpg](https://zdoc-images.s3.us-west-2.amazonaws.com/AaIlw5K0ThgXP7bBjGvczyIZnpg.png)

この設定では、次のようになります。

- [Microsoft Cost Management](https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/overview-cost-management) は、選択した Microsoft サブスクリプションの Marketplace 料金を表示します。

- 各 Microsoft Marketplace サブスクリプションは、1 つの Zilliz Cloud 組織にマッピングされます。

- Zilliz Cloud は、その組織内でプロジェクトレベルおよびクラスターレベルの使用量のドリルダウンを提供します。

以下は、3 つの異なるチームの課金を分離する例です。

```plaintext
  Microsoft billing account
  +-- Microsoft subscription: team-a
  |   +-- Microsoft Marketplace SaaS subscription: Zilliz Cloud - team-a
  |       +-- Zilliz organization: org-team-a
  |           +-- Project: project-team-a
  |               +-- Cluster(s)
  +-- Microsoft subscription: team-b
  |   +-- Microsoft Marketplace SaaS subscription: Zilliz Cloud - team-b
  |       +-- Zilliz organization: org-team-b
  |           +-- Project: project-team-b
  |               +-- Cluster(s)
  +-- Microsoft subscription: team-c
      +-- Microsoft Marketplace SaaS subscription: Zilliz Cloud - team-c
          +-- Zilliz organization: org-team-c
              +-- Project: project-team-c
                  +-- Cluster(s)
```

<Admonition type="info" title="Note">

内部使用量の分離のみが必要な場合は、1 つの組織に複数のプロジェクトを設定する方が簡単です。このモデルでは、Microsoft Marketplace の料金は 1 つのサブスクリプションの下でまとめられたままで、使用量の内訳は Zilliz Cloud の使用量分析でのみ確認できます。

</Admonition>

### 比較\{#comparison}

| モデル | Microsoft Marketplace の料金を分離する | プロジェクトまたはチームごとに Zilliz の使用量を分離する | 最適な用途 |
| --- | --- | --- | --- |
| ビジネスユニットごとに 1 つの組織 | はい | はい | 個別の Azure 課金が必要なチームまたはコストセンター |
| 1 つの組織に複数のプロジェクト | いいえ | はい | 内部使用量のみを分離する場合 |

## 複数組織の設定\{#multi-organization-setup}

各ビジネスユニットで Microsoft Marketplace の課金を分離する必要がある場合は、このモデルを使用します。

### 複数の組織を準備する\{#prepare-multiple-organizations}

新しい Zilliz Cloud アカウントを登録すると、既定の組織が 1 つ自動的に作成されます。

複数の組織を準備するには、次の手順を実行します。

<Procedures>

1. 複数組織機能を有効にできるよう、[サポートチケットを送信](http://support.zilliz.com) します。

1. 機能が有効になったら、手動で [新しい組織を作成](./organization-settings#create-an-organization) できます。

</Procedures>

各組織には、次のものがあります。

- 課金と支払い方法

- ユーザーと RBAC

- プロジェクト

- クラスター

- 使用量分析データ

### 各組織に 1 つの Marketplace サブスクリプションをバインドする\{#bind-one-marketplace-subscription-to-each-organization}

ビジネスユニットごとに、次の手順を実行します。

<Procedures>

1. Zilliz Cloud で、対象の課金単位に対応する Zilliz Cloud 組織に移動します。

1. Zilliz Cloud の課金ページで **+ Add Payment Method** をクリックし、**Marketplace** を選択します。**Subscribe Now** をクリックします。

    ![支払い方法が紐付けられていない場合、Billing ページに Add Payment Method カードが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-billing-page-shows-an-add-payment-method-card-when-no-payment-method-is-bound.png "支払い方法が紐付けられていない場合、Billing ページに Add Payment Method カードが表示されます。")

    ![支払い方法ダイアログには 3 つの Marketplace チャネルが表示され、各組織が独自のサブスクリプションをバインドできます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-payment-method-dialog-exposes-the-three-marketplace-channels-so-each-organization-can-bind-its-own-subscription.png "支払い方法ダイアログには 3 つの Marketplace チャネルが表示され、各組織が独自のサブスクリプションをバインドできます。")

1. Microsoft Marketplace にリダイレクトされます。そこで購入を完了します。

    詳細は、[Azure Marketplace でサブスクリプションを登録する](./subscribe-on-azure-marketplace#subscribe-on-azure-marketplace) を参照してください。

1. **Configure account now** をクリックした後、一致する Zilliz Cloud 組織を選択します。

1. 必要に応じて、組織 ID を確認します。

1. 認証を完了します。

</Procedures>

<Admonition type="info" title="Note">

- 各 Marketplace サブスクリプションは、1 つの Zilliz Cloud 組織にのみリンクできます。

- Marketplace サブスクリプションを Zilliz Cloud 組織にバインドするには、その組織の **Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

### Microsoft の請求書を受け取り、料金を個別に確認する\{#receive-microsoft-invoices-and-view-charges-separately}

- 請求書は、Zilliz Cloud ではなく Microsoft を通じて発行されます。

- [Microsoft Cost Management](https://portal.azure.com/#view/Microsoft_Azure_CostManagement/Menu) には、各 Microsoft サブスクリプションの Marketplace 料金が表示されます。

- 各ビジネスユニットの Zilliz Cloud の支出は、それぞれの Microsoft Marketplace サブスクリプションの下に表示されます。

- Microsoft 側の[コスト配分](https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/cost-allocation-introduction) は、Microsoft サブスクリプション、リソースグループ、タグのモデルに従うことができます。

- [請求書](https://learn.microsoft.com/en-us/azure/cost-management-billing/understand/download-azure-invoice) の表示形式は、引き続き Microsoft の課金アカウントの構成によって異なります。

### 各組織で使用量を個別に確認する\{#check-usage-separately-in-each-organization}

各 Zilliz Cloud 組織内で、Zilliz Cloud の[使用量](./analyze-cost) 分析を使用して、次の項目でドリルダウンします。

- プロジェクト

- クラスター

- 期間

- コストタイプ

- リージョン

これにより、Microsoft の課金では表示されない詳細な使用量ビューを確認できます。

<Admonition type="info" title="Note">

- 請求済みの Marketplace 料金と請求書の確認には、Microsoft Cost Management を使用します。

- 各組織内のプロジェクトレベルおよびクラスターレベルの使用量の確認には、Zilliz Cloud Usage ページを使用します。

</Admonition>

### Microsoft の課金と Zilliz Cloud の使用量を照合する\{#reconcile-microsoft-billing-and-zilliz-cloud-usage}

Microsoft の課金ビューと Zilliz Cloud の使用量ビューを照合するには、次のコンポーネントを使用します。

- [Microsoft サブスクリプション](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/resource-org-subscriptions)

- Microsoft Marketplace サブスクリプション

- Zilliz Cloud の組織名と組織 ID

- Zilliz Cloud のプロジェクト名とプロジェクト ID

- Zilliz Cloud のクラスター名とクラスター ID

## 考慮事項\{#considerations}

- Microsoft 側の Marketplace の支出をチームごとに分離する必要がある場合は、ビジネスユニットごとに 1 つの Microsoft Marketplace サブスクリプションと 1 つの Zilliz Cloud 組織を使用します。

- 内部使用量の分離のみが必要な場合は、1 つの組織に複数のプロジェクトを設定する方が簡単ですが、Microsoft Marketplace の料金は分離されません。

- Microsoft の請求書 PDF を分離できるかどうかは Microsoft の課金アカウントの種類によって異なり、Zilliz Cloud のアーキテクチャだけでは保証されません。

- コミット済み支出、プライベートオファー、複数の Marketplace サブスクリプション間で共有されるコミットメントなどの商業条件は、Microsoft Sales または Marketplace Operations に確認する必要があります。
