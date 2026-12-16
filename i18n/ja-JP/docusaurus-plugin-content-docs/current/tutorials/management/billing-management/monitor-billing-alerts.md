---
title: "請求アラートの監視 | Cloud"
slug: /monitor-billing-alerts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "請求アラートを監視して、Zilliz Cloud 組織の最近の使用量、クレジットの状態、支払い方法の有効性、およびプリペイド残高を追跡します。これらのアラートは、予期しない支出を検出し、サービス中断のリスクを軽減するために支払い方法を適時に更新するのに役立ちます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-monitor-billing-alerts
sidebar_label: "請求アラートの監視"
sidebar_position: 129
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/monitor-billing-alerts/source.md"

---

import Admonition from '@theme/Admonition';

# 請求アラートの監視

請求アラートを監視して、Zilliz Cloud 組織の最近の使用量、クレジットの状態、支払い方法の有効性、およびプリペイド残高を追跡します。これらのアラートは、予期しない支出を検出し、サービス中断のリスクを軽減するために支払い方法を適時に更新するのに役立ちます。

このガイドでは、請求に関連するアラートについて説明します。請求アラートを構成する方法については、[組織アラートの管理](/docs/manage-organization-alerts) を参照してください。

<Admonition type="info" title="Note">

請求アラートを表示または管理するには、**Organization Owner** または **Organization Billing Admin** である必要があります。

</Admonition>

## 請求アラートのメトリクス\{#billing-alert-metrics}

Zilliz Cloud では、次の請求アラートメトリクスを提供します。

| **メトリクス** | **説明** | **推奨アクション** |
| --- | --- | --- |
| Usage Amount in the Past Day (&#36;) | 過去 1 日間の累積使用料金です。 | 使用量を予算と比較してください。使用量が予想より多い場合は、最近のアクティビティを確認し、[ワークロードを最適化する](./cost-optimization)か、必要に応じて予算を調整してください。 |
| Credit Validity (days) | 無料クレジットの有効期限までの日数です。 | 対象となるクレジットを有効期限が切れる前に使用するか、クレジットの有効性についてサポートが必要な場合は、[営業担当者に問い合わせてください](http://zilliz.com/contact-sales)。 |
| Remaining Credits (&#36;) | 無料クレジットの残高です。 | サービス中断を回避するため、クレジットがなくなる前に、[Credits](./credits) や [Credit Card](./subscribe-by-adding-credit-card) など別の支払い方法を設定してください。 |
| Credit Card Validity (days) | 保存されているクレジットカードの有効期限までの日数です。 | 支払いの失敗を避けるため、有効期限が切れる前に [クレジットカードを交換してください](./subscribe-by-adding-credit-card#replace-a-credit-card)。 |
| Advance Pay Balance (&#36;) | 残りの前払い Advance Pay 残高です。 | 残高が少ない場合は、支払いの問題やサービス中断を防ぐため、[資金を追加してください](./advance-pay#add-funds-to-advance-pay)。 |

## 推奨アラート\{#recommended-alerts}

組織の支払い方法と使用パターンに基づいてアラートを構成してください。

<table>
   <tr>
     <th><p><strong>支払い設定</strong></p></th>
     <th><p><strong>推奨アラート</strong></p></th>
   </tr>
   <tr>
     <td><p>無料クレジットのみ</p></td>
     <td><ul><li><p>Credit Validity</p></li><li><p>Remaining Credits</p></li><li><p>Usage Amount in the Past Day</p></li></ul></td>
   </tr>
   <tr>
     <td><p>クレジットカード</p></td>
     <td><ul><li><p>Credit Card Validity</p></li><li><p>Usage Amount in the Past Day</p></li></ul></td>
   </tr>
   <tr>
     <td><p>Advance Pay</p></td>
     <td><ul><li><p>Advance Pay Balance</p></li><li><p>Usage Amount in the Past Day</p></li></ul></td>
   </tr>
   <tr>
     <td><p>マーケットプレイスのサブスクリプション</p></td>
     <td><ul><li>Usage Amount in the Past Day</li></ul></td>
   </tr>
   <tr>
     <td><p>クレジット + 有料の支払い方法</p></td>
     <td><ul><li><p>Credit Validity</p></li><li><p>Remaining Credits</p></li><li><p>Usage Amount in the Past Day</p></li></ul></td>
   </tr>
</table>

## ベストプラクティス\{#best-practices}

- 予想される 1 日あたりの支出に基づいて使用量アラートを設定してください。

- テストまたは PoC 中は、残りのクレジットを監視してください。追加のクレジットを申請する必要がある場合は、[営業担当者に問い合わせてください](http://zilliz.com/contact-sales)。

- サービス中断を防ぐため、クレジットカードの有効性または Advance Pay 残高を監視し、支払い方法を適時に更新してください。
