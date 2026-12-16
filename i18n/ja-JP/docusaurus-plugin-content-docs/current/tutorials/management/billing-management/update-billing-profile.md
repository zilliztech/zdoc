---
title: "請求プロフィールを更新 | Cloud"
slug: /update-billing-profile
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "請求プロフィールには、請求、請求書、税務記録に使用される組織情報と連絡先情報が含まれます。請求書が正しい会社名、住所、連絡先で発行されるよう、請求プロフィールを最新の状態に保ってください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-update-billing-profile
sidebar_label: "請求プロフィールを更新"
sidebar_position: 105
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/update-billing-profile/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# 請求プロフィールを更新

請求プロフィールには、請求、請求書、税務記録に使用される組織情報と連絡先情報が含まれます。請求書が正しい会社名、住所、連絡先で発行されるよう、請求プロフィールを最新の状態に保ってください。

<Admonition type="info" title="Note">

請求プロフィールを管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## 請求プロフィールを更新する\{#update-billing-profile}

![Billing ページには、連絡先情報と Edit ボタンを備えた Billing Profile カードが表示されます。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-billing-page-shows-the-billing-profile-card-with-contact-details-and-an-edit-button.png "Billing ページには、連絡先情報と Edit ボタンを備えた Billing Profile カードが表示されます。")

<Procedures>

1. Zilliz Cloud コンソールで、**Billing** に移動します。

1.  **Billing Profile** セクションで **Edit** をクリックします。

    ![連絡先、会社、住所の各フィールドがある Edit Billing Profile ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-billing-profile-dialog-with-contact-company-and-address-fields.png "連絡先、会社、住所の各フィールドがある Edit Billing Profile ダイアログ")

1. 必要な請求情報を更新します。**Confirm** をクリックします。

</Procedures>

## 請求プロフィールを更新した後\{#after-you-update-the-billing-profile}

請求プロフィールが更新されると、以降の請求書には新しい請求情報が使用されます。

既発行の請求書は変更されません。既存の請求書に記載された情報を更新する必要がある場合は、finance@zilliz.com で Zilliz Finance チームに連絡してください。
