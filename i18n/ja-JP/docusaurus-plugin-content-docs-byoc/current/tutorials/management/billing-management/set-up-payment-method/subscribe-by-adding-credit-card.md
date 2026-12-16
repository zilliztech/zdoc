---
title: "クレジットカード | BYOC"
slug: /subscribe-by-adding-credit-card
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud の組織に支払い用クレジットカードを追加する方法について詳しく説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-subscribe-by-adding-credit-card
sidebar_label: "クレジットカード"
sidebar_position: 36
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-by-adding-credit-card/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# クレジットカード

このガイドでは、Zilliz Cloud の組織に支払い用クレジットカードを追加する方法について詳しく説明します。

<Admonition type="info" title="Note">

- **課税：** 請求書の税金は、指定した請求先住所に基づいて計算されます。VAT または GST ID の入力を必要とする企業は、[お問い合わせください](http://support.zilliz.com)。

- **アクセス制御：** 支払い方法を管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## クレジットカードを追加する\{#add-a-credit-card}

<Supademo id="cmpf2ubt32ddyqm8qp3nfrb56" title=""  />

<Procedures>

1. **Billing** に移動します。

1. **+ Add Payment Method** をクリックします。

1. **Credit Card** を選択します。

1. カード情報と請求情報を入力します。

    - クレジットカード情報：

        - **Card number**

        - **Expiration**

        - **CVC**

    - 請求情報：

        - **First Name**

        - **Last Name**

        - **Company Name**

        - **Email**

        - **Street Address**

            会社の住所を使用することをお勧めします。この住所は税金の計算に使用され、発行されるすべての請求書に表示されます。

        - **Country / Region**

        - **State / Province**

        - **City**

        - **ZIP/Postal Code**

1. **Add** をクリックします。

</Procedures>

## クレジットカードを交換する\{#replace-a-credit-card}

クレジットカードの有効期限が近づいたら、既存のカードを交換するか、[Marketplace サブスクリプション](./marketplace-subscription) に切り替えることができます。

次のデモでは、既存のクレジットカードを新しいカードに交換する方法を示します。

<Supademo id="cmpf3fm4q2ehaqm8q8j5jx188" title=""  />

<Procedures>

1. **Billing** に移動します。

1. クレジットカードの横にある **Replace** をクリックします。

1. 新しいクレジットカードの情報を入力します。

    - **Card number**

    - **Expiration**

    - **CVC**

1. **Replace** をクリックします。

</Procedures>

## Marketplace サブスクリプションに切り替える\{#switch-to-marketplace-subscription}

クレジットカードによる支払い方法から Marketplace サブスクリプションに移行する場合は、該当する Marketplace で直接サブスクライブしてください。

サブスクリプションが正常に完了すると、既存のクレジットカード情報が自動的に置き換わります。更新内容は、**Billing Overview** ページの **Payment Method** セクションで確認できます。

<Admonition type="info" title="Note">

Billing Overview に変更が反映されるまで、数分お待ちください。

</Admonition>

Marketplace サブスクリプションの詳細については、[Marketplace サブスクリプション](./marketplace-subscription) を参照してください。

支払い方法の更新の詳細については、[支払い方法の更新](./update-payment-method) を参照してください。

## クレジットカードの有効期限の監視を設定する\{#set-monitor-for-credit-card-expiration}



デフォルトでは、クレジットカードの有効期限の監視は無効になっています。ただし、これを有効にすると、クレジットカードの有効期限が切れる 7 日前または 30 日前に通知を受け取ることができます。詳細については、[組織アラートの管理](/docs/byoc/manage-organization-alerts) を参照してください。


## クレジットカードを削除する\{#remove-credit-card}

現在、Zilliz Cloud では、Web コンソールで支払い用クレジットカードを削除することはできません。リンク済みのクレジットカードを削除する必要がある場合は、Zilliz Cloud の[サポートポータル](https://support.zilliz.com/hc/en-us)からお問い合わせのうえ、チケットを送信してください。
