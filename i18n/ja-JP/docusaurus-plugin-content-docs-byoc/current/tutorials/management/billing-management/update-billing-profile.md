---
title: "請求プロファイルを更新 | BYOC"
slug: /update-billing-profile
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "請求プロファイルには、請求、請求書、税務記録に使用される組織情報および連絡先情報が含まれます。請求書が正しい会社名、住所、連絡先情報で発行されるよう、請求プロファイルを最新の状態に保ってください。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-update-billing-profile
sidebar_label: "請求プロファイルを更新"
sidebar_position: 105
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/update-billing-profile/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# 請求プロファイルを更新

請求プロファイルには、請求、請求書、税務記録に使用される組織情報および連絡先情報が含まれます。請求書が正しい会社名、住所、連絡先情報で発行されるよう、請求プロファイルを最新の状態に保ってください。

<Admonition type="info" title="Note">

請求プロファイルを管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## 請求プロファイルを更新\{#update-billing-profile}

![Billing ページに、連絡先情報と Edit ボタンを備えた Billing Profile カードが表示されています。](https://zdoc-images.s3.us-west-2.amazonaws.com/the-billing-page-shows-the-billing-profile-card-with-contact-details-and-an-edit-button.png "Billing ページに、連絡先情報と Edit ボタンを備えた Billing Profile カードが表示されています。")

<Procedures>

1. Zilliz Cloud コンソールで、**Billing** に移動します。

1.  **Billing Profile** セクションで **Edit** をクリックします。

    ![連絡先、会社、住所のフィールドがある Edit Billing Profile ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-billing-profile-dialog-with-contact-company-and-address-fields.png "連絡先、会社、住所のフィールドがある Edit Billing Profile ダイアログ")

1. 必要な請求情報を更新します。**Confirm** をクリックします。

</Procedures>

## 請求プロファイルを更新した後\{#after-you-update-the-billing-profile}

請求プロファイルが更新されると、今後の請求書には新しい請求情報が使用されます。

以前に発行された請求書は変更されません。既存の請求書の情報を更新する必要がある場合は、Zilliz Finance チーム（finance@zilliz.com）にお問い合わせください。
