---
title: "クレジット | Cloud"
slug: /credits
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "クレジットは、Zilliz Cloud の利用料金に充当できます。仕事用メールアドレスで Zilliz Cloud に登録する場合、対象となる Zilliz Cloud のプログラムやイベントに参加する場合、または概念実証（PoC）のために Zilliz からクレジットを受け取る場合に、クレジットを受け取ることがあります。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-credits
sidebar_label: "クレジット"
sidebar_position: 33
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/credits/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クレジット

クレジットは、Zilliz Cloud の利用料金に充当できます。仕事用メールアドレスで Zilliz Cloud に登録する場合、対象となる Zilliz Cloud のプログラムやイベントに参加する場合、または概念実証（PoC）のために Zilliz からクレジットを受け取る場合に、クレジットを受け取ることがあります。


クレジットは、長期的な支払い方法を設定する前に、Zilliz Cloud を試したり、評価ワークロードを実行したりするのに役立ちます。


<Admonition type="info" title="Note">

クレジットと支払い方法を管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## クレジットの仕組み\{#how-credits-work}

クレジットは、ほかの [支払い方法](./payment-billing#payment-methods) より先に、利用料金へ自動的に適用されます。

複数の支払い方法または残高が利用可能な場合、Zilliz Cloud は次の順序で適用します：

1. クレジット

1. Advance Pay 残高

1. クレジットカードまたは Marketplace サブスクリプション

## クレジットの有効期間\{#credit-validity}

クレジットには有効期限があります。有効期限が切れたクレジットは、将来の利用料金に充当できません。

利用可能なクレジットを失わないように、次のことを行ってください：

- 残りのクレジット残高を定期的に確認してください。

- クレジットの有効期限までの日数を確認してください。

- 有効期限が切れる前にクレジットを使用してください。

- クレジットの有効期間を 30 日から 1 年に延長するには、有効な支払い方法を追加してください。

- クレジットの有効期間について不明な点がある場合は、[Zilliz サポート](http://support.zilliz.com) またはアカウントエグゼクティブにお問い合わせください。

## クレジットと支払い方法\{#credits-and-payment-methods}


クレジットは、クレジットカード、Advance Pay 残高、または Marketplace サブスクリプションのいずれかと併用できます。



ただし、クレジットは長期的な支払い方法の代わりにはなりません。クレジットがなくなるか有効期限が切れ、他に有効な支払い方法がない場合、組織は高度な機能へのアクセスを失い、凍結されます。

クレジットを使い切った後も Zilliz Cloud の使用を続けるには、次のいずれかの支払い方法を設定してください：

- [クレジットカード](./subscribe-by-adding-credit-card)

- [Advance Pay](./advance-pay)

- [AWS Marketplace サブスクリプション](./subscribe-on-aws-marketplace)

- [Google Cloud Marketplace サブスクリプション](./subscribe-on-gcp-marketplace)

- [Microsoft Marketplace サブスクリプション](./subscribe-on-azure-marketplace)

## クレジットを申請する\{#apply-for-credits}

PoC のためにさらにクレジットが必要な場合は、[営業担当者](http://zilliz.com/contact-sales) またはアカウントエグゼクティブにお問い合わせください。

## クレジット残高を表示する\{#view-credit-balance}

![残りの残高が表示された Credits カードがある Billing Overview ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/billing-overview-page-with-the-credits-card-showing-the-remaining-balance.png "残りの残高が表示された Credits カードがある Billing Overview ページ")

クレジット残高を表示するには、次の手順を実行します：

<Procedures>

1. Zilliz Cloud で組織に移動します。

1. **Billing** に移動します。

1. **Credits** セクションで残りの残高を確認します。

</Procedures>

## クレジットアラートを監視する\{#monitor-credit-alerts}

Zilliz Cloud は、クレジットと支払いの状態を監視するのに役立つ請求アラートを提供します。

| **メトリクス** | **説明** | **推奨される対応** |
| --- | --- | --- |
| クレジットの有効期間（日） | 無料クレジットの有効期限が切れるまでの日数です。 | 有効期限が切れる前に利用可能なクレジットを使用するか、PoC を完全に完了するためにクレジットの有効期限を延長する必要がある場合は、[Zilliz 営業担当者](http://zilliz.com/contact-sales) にお問い合わせください。 |
| 残りのクレジット（&#36;） | 残りのクレジット残高です。 | クレジットがなくなる前に、別の支払い方法を追加または設定してください。PoC 用のクレジットをさらに受け取るには、[Zilliz 営業担当者](http://zilliz.com/contact-sales) にお問い合わせいただけます。 |
