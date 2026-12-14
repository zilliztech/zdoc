---
title: "Microsoft Marketplace でパブリックオファーをサブスクライブする | Cloud"
slug: /subscribe-on-azure-marketplace
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、サブスクリプションの手順をステップごとに説明し、Azure Marketplace での Zilliz Cloud の料金条件を概説します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-azure-marketplace
sidebar_label: "Microsoft Marketplace（パブリックオファー）"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-azure-marketplace/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';
import Grid from '@site/src/components/Grid';

# Microsoft Marketplace でパブリックオファーをサブスクライブする

このガイドでは、サブスクリプションの手順をステップごとに説明し、Azure Marketplace での Zilliz Cloud の料金条件を概説します。


<Admonition type="info" title="Note">

- サブスクライブすると、Azure Marketplace を通じて Azure クラスターの利用料金を支払うことができます。他のクラウドプロバイダーにクラスターをデプロイしている場合も、Azure Marketplace を支払いに利用できます。

- Azure Marketplace の請求をチームやビジネスユニットごとに分ける必要がある場合は、[Azure Marketplace での Zilliz Cloud の請求の分離](./separate-zilliz-cloud-billing-on-azure-marketplace) を参照してください。

</Admonition>


## 事前準備\{#before-you-start}

Azure Marketplace でサブスクリプションを利用するには、[Azure Marketplace](https://learn.microsoft.com/en-us/marketplace/azure-marketplace-overview) のアカウントと Azure の[請求アカウント](https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/view-all-accounts) が必要です。

また、請求先の国または地域がサポート対象市場のリストに含まれていることを確認してください。税務およびコンプライアンス上の理由により、Zilliz Cloud は Azure Marketplace の一部の市場をサポートしていません。サポートされていない市場からサブスクライブしようとすると、`"No plans are available for market '<market_code>'."` というエラー メッセージが表示される場合があります。このエラーが発生した場合は、[サポートにお問い合わせ](http://support.zilliz.com/) のうえ、エラー メッセージのスクリーンショットと市場コードを提供してください。可能な解決策についてご相談します。

![YaPcbHnQXovDLIxks0xcItOJnpf](https://zdoc-images.s3.us-west-2.amazonaws.com/yapcbhnqxovdlixks0xcitojnpf.png "YaPcbHnQXovDLIxks0xcItOJnpf")

<details>

<summary>サポートされている市場</summary>

<Grid columnSize="4" widthRatios="25,25,25,25">

    <div>

        - アルメニア

        - オーストラリア

        - オーストリア

        - バーレーン

        - バルバドス

        - ベラルーシ

        - ベルギー

        - ブラジル

        - ブルガリア

        - カナダ

        - チリ

        - コロンビア

        - クロアチア

        - キプロス

        - チェコ

        - デンマーク

        - エジプト

        - エストニア

        - フィンランド

    </div>

    <div>

        - フランス

        - ジョージア

        - ドイツ

        - ギリシャ

        - 香港特別行政区

        - ハンガリー

        - アイスランド

        - インド

        - インドネシア

        - アイルランド

        - イタリア

        - 日本

        - ケニア

        - ラトビア

        - リヒテンシュタイン

        - リトアニア

        - ルクセンブルク

        - マレーシア

    </div>

    <div>

        - マルタ

        - モルドバ

        - モナコ

        - オランダ

        - ニュージーランド

        - ナイジェリア

        - ノルウェー

        - オマーン

        - フィリピン

        - ポーランド

        - ポルトガル

        - プエルトリコ

        - カタール

        - ルーマニア

        - ロシア

        - サウジアラビア

        - セルビア

        - シンガポール

        - スロバキア

    </div>

    <div>

        - スロベニア

        - 南アフリカ

        - 韓国

        - スペイン

        - スウェーデン

        - スイス

        - 台湾

        - タジキスタン

        - タイ

        - トルコ

        - ウガンダ

        - ウクライナ

        - アラブ首長国連邦

        - 英国

        - 米国

        - ウズベキスタン

        - ベトナム

    </div>

</Grid>

</details>

## Azure Marketplace でサブスクライブする\{#subscribe-on-azure-marketplace}

[Azure Marketplace](https://azuremarketplace.microsoft.com/en-us) にアクセスし、次の手順で Zilliz Cloud のサブスクリプションを開始します。

<Supademo id="cm9jmpiac3eq2ljv5itt1tn7s" title="Zilliz Cloud - Azure Marketplace Subscription Demo" />

<Procedures>

1. 検索ボックスで **Zilliz Cloud** を検索するか、[Azure Marketplace にアクセス](https://azuremarketplace.microsoft.com/en-us/marketplace/apps/zillizinc1703056661329.zilliz_cloud?tab=Overview) して Zilliz Cloud のポータルページを表示します。

    ![search_for_zilliz_on_azure](https://zdoc-images.s3.us-west-2.amazonaws.com/searchforzillizonazure.png "search_for_zilliz_on_azure")

1. **Zilliz Cloud** をクリックします。

    サービスと料金について確認してください。

1. **Plans + Pricing** タブに切り替えます。**Get it now** をクリックします。

    ![get_it_now_on_azure](https://zdoc-images.s3.us-west-2.amazonaws.com/getitnowonazure.png "get_it_now_on_azure")

1. ポップアップウィンドウで、Zilliz Cloud に必要な基本情報を入力します。

    ![enter_basic_information_azure](https://zdoc-images.s3.us-west-2.amazonaws.com/enterbasicinformationazure.png "enter_basic_information_azure")

1. **Subscribe to Zilliz Cloud** ページで、次の手順を実行します。

    1. 適切な **Subscription** と **Resource group** を選択して、**Project Details** を構成します。**Resource group** がない場合は、作成してください。サブスクリプションとリソース グループの詳細については、Azure の [The SaaS Purchase Experience](https://learn.microsoft.com/en-us/marketplace/purchase-saas-offer-in-azure-portal#the-saas-purchase-experience) を参照してください。

    1. **SaaS Details** を構成します。

        1. 後で識別しやすいように、サブスクリプションに名前を付けます。

        1. 契約期間として 1 か月または 1 年を選択します。

        1. **Auto-renew** 設定を構成します。

            <Admonition type="info" title="Note">

            自動更新がオンの場合、契約期間の終了時に Azure 上の Zilliz Cloud サブスクリプションが自動的に開始されます。自動更新がオフの場合、サブスクリプションは契約期間の終了時に終了し、Zilliz Cloud の組織とアカウントはこの Azure Marketplace サブスクリプションから自動的にリンク解除されます。

            </Admonition>

    1. サブスクリプションの詳細を確認し、**Review+Subscribe** をクリックします。

    ![configure_subscription_on_azure](https://zdoc-images.s3.us-west-2.amazonaws.com/configuresubscriptiononazure.png "configure_subscription_on_azure")

1. 次のページで、**Configure account now** をクリックして、Azure Marketplace サブスクリプションを Zilliz Cloud にリンクします。

    ![configure_account_azure](https://zdoc-images.s3.us-west-2.amazonaws.com/configureaccountazure.png "configure_account_azure")

1. 新しいタブで、以下の手順に従ってサブスクリプションを完了します。

    1. すでに Zilliz Cloud アカウントをお持ちの場合は、ログインするだけで済みます。お持ちでない場合は、サインアップオプションを選択し、そのプロセスに従います。

    1. サブスクリプションを既存の Zilliz Cloud 組織にリンクします。

    1. 認可を完了します。

        ![aws-marketplace-dialog](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

1. Zilliz Cloud の **Billing** に移動し、Azure Marketplace サブスクリプションが支払い方法として設定されていることを確認します。

    ![azure-marketplace-success](https://zdoc-images.s3.us-west-2.amazonaws.com/azure-marketplace-success.png "azure-marketplace-success")

</Procedures>

## サブスクリプションまたは支払い方法を更新する\{#update-subscription-or-payment-method}

Marketplace から正常にサブスクライブした後は、いつでも任意のタイミングでサブスクリプションを更新できます。

具体的には、次のいずれかを実行できます。

- サブスクリプションに使用する Marketplace アカウントを別のアカウントに変更します。

- 支払い方法を Marketplace サブスクリプションからクレジットカードに切り替えます。

詳細は、[Update Payment Method](./update-payment-method) を参照してください。

## Azure Marketplace サブスクリプションをキャンセルする\{#cancel-azure-marketplace-subscription}

<Procedures>

1. Azure Marketplace のホームページを開きます。

1. **All resources** をクリックするか、**Resources/Recent** タブでサブスクリプションを探します。

    ![azure_all_resources](https://zdoc-images.s3.us-west-2.amazonaws.com/azureallresources.png "azure_all_resources")

1. キャンセルするサブスクリプションに移動します。**Cancel subscription** をクリックします。Azure Marketplace が処理を完了するまで数分待ちます。

    ![cancel_azure_subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/cancelazuresubscription.png "cancel_azure_subscription")

</Procedures>

Azure Marketplace でサブスクリプションをキャンセルする方法の詳細については、[こちら](https://learn.microsoft.com/en-us/marketplace/saas-subscription-lifecycle-management#cancel-subscription) を参照してください。

## トラブルシューティング\{#troubleshooting}

**Azure Marketplace 経由でサブスクライブすると、“No plans are available for market '&lt;country_code&gt;'” と表示されるのはなぜですか？**

このメッセージは、請求先の国または地域で Azure Marketplace において Zilliz Cloud がまだ利用できない場合に表示されます。詳細は、[サポートされている市場](./subscribe-on-azure-marketplace#before-you-start) を参照してください。[サポートにお問い合わせ](http://support.zilliz.com) のうえ、エラー メッセージのスクリーンショットと市場コードを提供してください。代替の解決策を提供できる場合や、利用可能状況を更新できる場合があります。

**Marketplace サブスクリプションを Zilliz Cloud にリンクするときに、利用可能な組織がない場合はどうすればよいですか？**

いくつかの理由が考えられます。

- **権限が不足している**

    必要な権限がない場合に発生します。利用できない組織の横に **"Insufficient Permissions"** タグが表示されます。

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    組織を Marketplace サブスクリプションにリンクするには、**Organization Owner** または **Organization Billing Admin** である必要があります。ただし、Organization Member のみの場合は、必要な権限がありません。組織のオーナーにサポートを依頼してください。

- **すべての組織がすでに Marketplace サブスクリプションに正常にリンクされている**

    すべての組織がすでに Marketplace サブスクリプションにリンクされている場合に発生します。利用できない組織の横に **"Marketplace Linked"** タグが表示されます。

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    この場合は、次のいずれかを行います。

    - 既存の Marketplace サブスクリプションを更新する必要がある場合は、まず組織の現在のサブスクリプションのリンクを解除してから、新しいサブスクリプションを設定してください。

    - 異なる Marketplace サブスクリプションに複数の組織が必要な場合は、[組織を作成](./organization-settings#create-an-organization) できます。

- **リストに組織がない**

    - アカウントが閉鎖されている場合や、すべての組織から退出している場合に発生します。UI は次のようになります。

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    この場合は、次の操作を実行できます。

    - [新しい組織を作成](./organization-settings#create-an-organization)します。

    - 他のユーザーに依頼して、そのユーザーの組織に[招待](./manage-platform-users#invite-organization-members)してもらい、Organization Owner のロールを付与してもらいます。
