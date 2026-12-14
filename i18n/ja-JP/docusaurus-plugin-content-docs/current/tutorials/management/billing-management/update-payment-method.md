---
title: "支払い方法を更新する | Cloud"
slug: /update-payment-method
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "組織で期限切れのカードを交換する必要がある場合、請求先をクラウドマーケットプレイスに移行する場合、マーケットプレイスアカウントを切り替える場合、またはマーケットプレイスでの請求からクレジットカードでの請求に戻す場合に、支払い方法を更新できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-update-payment-method
sidebar_label: "支払い方法の更新"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/update-payment-method/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# 支払い方法を更新する

組織で期限切れのカードを交換する必要がある場合、請求先をクラウドマーケットプレイスに移行する場合、マーケットプレイスアカウントを切り替える場合、またはマーケットプレイスでの請求からクレジットカードでの請求に戻す場合に、支払い方法を更新できます。

<Admonition type="info" title="Note">

支払い方法を管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## サポートされている支払い方法の変更\{#supported-payment-method-changes}

Zilliz Cloud では、以下の支払い方法の変更をサポートしています。

| **変更元** | **変更先** | **更新方法** |
| --- | --- | --- |
| クレジットカード | クレジットカード | Zilliz Cloud コンソールで、追加済みのクレジットカードを交換します。 |
| クレジットカード | マーケットプレイスサブスクリプション | 対象のマーケットプレイスを通じて Zilliz Cloud のサブスクリプションを申し込み、そのサブスクリプションを Zilliz Cloud 組織にリンクします。<br/>サブスクリプションがリンクされると、支払い方法が自動的に更新されます。マーケットプレイスサブスクリプションは、クレジットカード情報を自動的に置き換えます。 |
| マーケットプレイスサブスクリプション | クレジットカード | 現在のマーケットプレイスサブスクリプションをキャンセルし、Zilliz Cloud コンソールでクレジットカードを追加します。 |
| マーケットプレイスサブスクリプション | マーケットプレイスサブスクリプション | 現在のマーケットプレイスサブスクリプションをキャンセルし、新しいマーケットプレイスアカウントを通じてサブスクリプションを申し込み、新しいサブスクリプションを Zilliz Cloud 組織にリンクします。 |

## クレジットカードを交換する\{#replace-a-credit-card}

詳細な手順については、[クレジットカード](./subscribe-by-adding-credit-card#replace-a-credit-card) を参照してください。

## クレジットカードからマーケットプレイスサブスクリプションに切り替える\{#switch-from-credit-card-to-marketplace-subscription}

クレジットカードでの請求からマーケットプレイスでの請求に切り替えるには、以下の手順に従ってください。

<Procedures>

1. クラウドマーケットプレイスを通じて Zilliz Cloud のサブスクリプションを申し込みます。

    - [AWS Marketplace](./subscribe-on-aws-marketplace)

    - [Google Cloud Marketplace](./subscribe-on-gcp-marketplace)

    - [Microsoft Marketplace](./subscribe-on-azure-marketplace)

1. 更新を確認します。

    マーケットプレイスサブスクリプションが成功すると、支払い方法が自動的に更新されます。クレジットカードを手動で削除する必要はありません。

    **Billing** ページで更新を確認できます。

</Procedures>

## マーケットプレイスサブスクリプションからクレジットカードに切り替える\{#switch-from-marketplace-subscription-to-credit-card}

マーケットプレイスでの請求からクレジットカードでの請求に切り替えるには、以下の手順に従ってください。

<Procedures>

1. サブスクリプションを申し込んだクラウドマーケットプレイスで、現在のサブスクリプションをキャンセルします。

1. Zilliz Cloud コンソールで、**Billing** に移動します。

1. **Payment Method** セクションで[クレジットカードの追加](./subscribe-by-adding-credit-card#add-a-credit-card) を行います。

</Procedures>

クレジットカードが正常に追加されると、組織の支払い方法としてクレジットカードが使用されます。

## マーケットプレイスサブスクリプション間で切り替える\{#switch-between-marketplace-subscriptions}

請求に使用するマーケットプレイスアカウントを変更する場合、AWS Marketplace の無料トライアルをアップグレードする場合、または公開オファーからプライベートオファーに移行する場合に、マーケットプレイスサブスクリプション間で切り替えることができます。

必要な手順は、変更の種類によって異なります。

| **シナリオ** | **実施内容** |
| --- | --- |
| 請求に使用するマーケットプレイスアカウントを変更する | 現在のマーケットプレイスサブスクリプションをキャンセルし、新しいマーケットプレイスアカウントで再度サブスクリプションを申し込み、新しいサブスクリプションを Zilliz Cloud 組織にリンクします。 |
| AWS Marketplace の無料トライアルをアップグレードする | AWS Marketplace のオファーページからアップグレードまたはサブスクリプションの申し込みを行い、有料サブスクリプションを Zilliz Cloud 組織にリンクします。 |
| 公開オファーからプライベートオファーに切り替える | プライベートオファーを承諾します。プライベートオファーは以前の公開オファーを置き換えます。新しいオファーを Zilliz Cloud 組織にリンクする必要があります。 |

### マーケットプレイスアカウントを変更する\{#change-marketplace-account}

次の例では、請求に使用する AWS Marketplace アカウントを変更する方法を示します。同じプロセスは Google Cloud Marketplace および Microsoft Marketplace にも適用されます。

<Admonition type="info" title="Note">

サービス中断を避けるため、操作を 1 時間以内に完了することをお勧めします。

</Admonition>

<Procedures>

1. サブスクリプションに使用した元の AWS アカウントで AWS Marketplace にサインインします。

1. Zilliz Cloud サブスクリプションをキャンセルします。詳細については、[製品サブスクリプションのキャンセル](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html#cancel-saas-subscription) を参照してください。

    <Admonition type="info" title="Note">

    サブスクリプションをキャンセルしても Zilliz Cloud のデータは削除されませんので、ご安心ください。

    </Admonition>

    AWS Marketplace でキャンセル処理が完了するまで数分かかります。

1. 元の AWS アカウントからサインアウトします。

1. サブスクリプションに使用する別の AWS アカウントで AWS Marketplace にサインインします。

1. 新しいアカウントで Zilliz Cloud のサブスクリプションを完了するには、[AWS Marketplace でのサブスクリプション](./subscribe-on-aws-marketplace#subscribe-to-a-public-offer) セクションの手順に従ってください。

    <Admonition type="info" title="Note">

    AWS Marketplace サブスクリプションを更新する場合、新しいサブスクリプションを Zilliz Cloud 組織にリンクするために、**Set up your account** ボタンをクリックする必要があります。

    </Admonition>

1. **Billing Overview** ページの **Payment Method** セクションで更新を確認します。Subscription ID をクリックし、サブスクリプションの **Account ID** が新しいマーケットプレイスアカウントに更新されているかどうかを確認します。

    ![AWS サブスクリプション ID の表示](https://zdoc-images.s3.us-west-2.amazonaws.com/view-aws-subscription-id.png "view-aws-subscription-id")

</Procedures>


### AWS Marketplace の無料トライアルをアップグレードする\{#upgrade-aws-marketplace-free-trial}

AWS Marketplace の無料トライアルを使用している場合は、有料の AWS Marketplace サブスクリプションにアップグレードできます。詳細については、[有料サブスクリプションへのアップグレード](./subscribe-on-aws-marketplace-free-trial#upgrade-to-paid-subscription) を参照してください。

アップグレードが完了したら、Zilliz Cloud で更新を確認します。**Billing Overview** ページに移動し、**Payment Method** セクションを確認します。


### 公開オファーからプライベートオファーに切り替える\{#switch-from-public-offer-to-private-offer}

マーケットプレイスの公開オファーからプライベートオファーに切り替えるには、Zilliz が提供するプライベートオファーを承諾します。

承諾すると、新しいプライベートオファーが以前の公開オファーを自動的に置き換えます。新しいオファーを Zilliz Cloud 組織にリンクする必要があります。

詳細については、[公開オファーからプライベートオファーへの切り替え](./subscribe-on-aws-marketplace-private-offer#switch-from-a-public-offer-to-a-private-offer) を参照してください。
