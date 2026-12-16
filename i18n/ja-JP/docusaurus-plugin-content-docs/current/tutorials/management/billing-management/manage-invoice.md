---
title: "請求書の管理 | Cloud"
slug: /manage-invoice
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud 組織の請求書を表示、ダウンロード、追跡する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-invoice
sidebar_label: "請求書の管理"
sidebar_position: 122
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-invoice/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# 請求書の管理

このガイドでは、Zilliz Cloud 組織の請求書を表示、ダウンロード、追跡する方法について説明します。

支払い方法に応じて、請求書は Zilliz Cloud または契約したクラウドマーケットプレイスから発行される場合があります。

<Admonition type="info" title="Note">

請求書を管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

### すべての請求書を一覧表示する\{#list-all-invoices}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

![請求書の一覧表示](https://zdoc-images.s3.us-west-2.amazonaws.com/view-invoices.png "view-invoices")

<Procedures>

1. 左側のナビゲーションで **Billing** をクリックします。

1. **Invoices** タブに切り替えます。現在および過去のすべての請求書を表示できます。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは以下の例のようになります。ここで、`{TOKEN}` は [Organization Owner または Billing Admin のロール](./manage-platform-roles#predefined-organization-roles)を持つ認証用 API キーです。次の `GET` リクエストは、組織のすべての請求書を一覧表示します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "https://api.cloud.zilliz.com/v2/invoices" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json"

# {
#     "code": 0,
#     "data": {
#         "count": 1,
#         "currentPage": 1,
#         "pageSize": 10,
#         "invoices": [
#             {
#                 "id": "inv-12312io23810o291",
#                 "orgId": "org-xxxxxx",
#                 "periodStart": "2024-01-01T00:00:00Z",
#                 "periodEnd": "2024-02-01T00:00:00Z",
#                 "invoiceDate": "2024-02-01T00:00:00Z",
#                 "dueDate": "2024-02-01T00:00:00Z",
#                 "currency": "USD",
#                 "status": "unpaid",
#                 "usageAmount": 52400,
#                 "creditsApplied": 12400,
#                 "alreadyBilledAmount": 0,
#                 "subtotal": 40000,
#                 "tax": 5000,
#                 "total": 45000,
#                 "advancePayAmount": 0,
#                 "amountDue": 45000
#             }
#         ]
#     }
# }
```

<Admonition type="info" title="Notes">

API によって返される結果では、すべての金額がセント単位です。

</Admonition>

</TabItem>

</Tabs>

### 特定の請求書の詳細を表示する\{#view-the-details-of-a-specific-invoice}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

![請求書の詳細を表示](https://zdoc-images.s3.us-west-2.amazonaws.com/view-invoice-detail.png "view-invoice-detail")

<Procedures>

1. 左側のナビゲーションで **Billing** をクリックします。

1. **Invoices** タブに切り替えます。

1. 対象の請求書の請求期間をクリックすると、詳細が表示されます。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは以下の例のようになります。ここで、`{TOKEN}` は [Organization Owner または Billing Admin のロール](./manage-platform-roles#predefined-organization-roles)を持つ認証用 API キーです。次の `GET` リクエストは、指定した請求書の情報を取得します。

```bash
export TOKEN="YOUR_API_KEY"
export INVOICE_ID="inv-12312io23810o291"

curl --request GET \
--url "https://api.cloud.zilliz.com/v2/invoices/${INVOICE_ID}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json"

# {
#     "code": 0,
#     "data": {
#         "id": "inv-12312io23810o291",
#         "orgId": "org-xxxxxx",
#         "periodStart": "2024-01-01T00:00:00Z",
#         "periodEnd": "2024-02-01T00:00:00Z",
#         "invoiceDate": "2024-02-01T00:00:00Z",
#         "dueDate": "2024-02-01T00:00:00Z",
#         "currency": "USD",
#         "status": "unpaid",
#         "usageAmount": 52400,
#         "creditsApplied": 12400,
#         "alreadyBilledAmount": 0,
#         "subtotal": 40000,
#         "tax": 5000,
#         "total": 45000,
#         "advancePayAmount": 0,
#         "amountDue": 45000
#     }
# }
```

上記のコマンドでは、

- `{API_KEY}`：API リクエストの認証に使用する認証情報です。値を自分の認証情報に置き換えてください。

- `{INVOICE_ID}`：詳細を取得する請求書の ID です。

<Admonition type="info" title="Notes">

API によって返される結果では、すべての金額がセント単位です。

</Admonition>

</TabItem>

</Tabs>

### 請求書を支払う\{#pay-invoice}

請求書の支払期限が過ぎた場合は、まず支払い方法を確認して更新し、その後、Zilliz Cloud Web コンソールから支払いを再試行できます。

![請求書の支払い](https://zdoc-images.s3.us-west-2.amazonaws.com/pay-invoice.png "pay-invoice")

<Procedures>

1. 左側のナビゲーションペインで **Billing** をクリックします。

1. **Invoices** タブに切り替えます。

1. 対象の請求書をクリックします。

1. **Pay Now** をクリックします。

</Procedures>

### 請求書をダウンロードする\{#download-invoice}

以下の手順に従って請求書をダウンロードすることもできます。

![請求書のダウンロード](https://zdoc-images.s3.us-west-2.amazonaws.com/download-invoices.png "download-invoices")

<Procedures>

1. 左側のナビゲーションペインで **Billing** をクリックします。

1. **Invoices** タブに切り替えます。

1. **Actions** 列の **Download** ボタンをクリックします。

</Procedures>
