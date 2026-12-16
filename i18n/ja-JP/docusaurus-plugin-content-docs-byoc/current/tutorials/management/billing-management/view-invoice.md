---
title: "請求書を理解する | BYOC"
slug: /view-invoice
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の料金は組織レベルで請求されます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-view-invoice
sidebar_label: "請求書を理解する"
sidebar_position: 119
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-invoice/source.md"

---

import Admonition from '@theme/Admonition';

# 請求書を理解する

Zilliz Cloud の料金は組織レベルで請求されます。

請求書にアクセスするには、**Organization Owner** または **Organization Billing Admin** の権限が必要です。

<Admonition type="info" title="Notes">

マーケットプレイスでサブスクリプションを契約している場合、Zilliz Cloud の使用量に対する請求書はマーケットプレイス経由で届きます。

</Admonition>

各請求書は、いくつかの主要な要素で構成されています。このセクションでは、例の請求書を見ながら、各要素について説明します。

![請求書の例](https://zdoc-images.s3.us-west-2.amazonaws.com/example-invoice.png "example-invoice")

## 請求サイクル\{#billing-cycle}

請求書の上部に表示される請求サイクルには、料金が計算される期間と支払期日が表示されます。


- **請求サイクル：** 通常、前月の 1 日 00:00:00（UTC）からその月の末日 23:59:59（UTC）までの 1 か月間です。たとえば、Zilliz Cloud は 2024 年 9 月 1 日に 8 月分の請求書を発行し、請求期間は 2024 年 8 月 1 日 00:00:00（UTC）から 2024 年 8 月 31 日 23:59:59（UTC）までとなります。この期間中の使用量に対して料金が累積され、請求書のステータスは「**unbilled**」のままです。

- **発行日：** 請求書が生成される日です。この日に請求書のステータスが「**unpaid**」に変わり、支払いが可能になります。支払い方法（クレジットカードやマーケットプレイスのサブスクリプションなど）を追加している場合は、自動的に請求されます。支払いが成功すると、請求書のステータスは「**paid**」に更新されます。支払いに失敗した場合は、**Organization Owner** および **Billing Admin** に通知メールが送信されます。



- **支払期日：** 支払いを行う最終日です。

- **延滞日：** 支払いが未払いのままの場合、請求書のステータスは「**overdue**」になります。請求書が延滞になると、クラスターの作成、クエリ CU またはレプリカの増加、オートスケーリングの有効化や使用など、リソース使用量を増やす操作がブロックされる場合があります。請求書は速やかに支払うことを推奨します。


## 請求書のステータス\{#invoice-status}

Zilliz Cloud では、請求書のステータスは支払いプロセスのさまざまな段階を表します。次の表では、各ステータスについて説明します。

| **ステータス** | **定義** |
| --- | --- |
| **Unbilled** | 請求サイクルの終了後、請求明細が生成される前に発生した取引です。これらの金額はすぐに支払期日を迎えるものではありませんが、次回の請求サイクルに含まれます。 |
| **Unpaid** | 請求が確定しており、支払期限内です。 |
| **Overdue** | 請求が確定していますが、支払期限内に支払われていません。 |
| **Paid** | 支払いが完了しており、未払い額はありません。 |
| **Free** | 支払対象のすべての金額がクレジットで支払われています。 |

## 請求書の概要\{#invoice-summary}

概要セクションでは、請求書の料金の概要を確認できます。

- **使用量金額：** すべての課金対象項目（CU、ストレージ、バックアップ、パイプライン、読み取りおよび書き込みのコストを含む）の月間合計です。

- **クレジット：** 支払いに適用されたクレジットです。

- **小計：** 小計 = 使用量金額 - クレジット。

- **税額：** 税額 = 小計 × 税率。税率は請求先住所の国に基づきます。

- **合計金額：** 合計金額 = 小計 + 税額。

- **前払い：** 支払いの相殺に使用された前払い金額です。

- **Amount Due/Amount Paid：** 最終的に支払う必要がある金額または支払済みの金額です。


## 請求書の詳細\{#invoice-details}

このセクションでは、各課金対象項目の料金の詳細な内訳を確認できます。

## 請求プロファイル\{#billing-profile}

請求プロファイルには、請求書がどこに、誰に対して発行されるかに関する詳細が含まれます。Zilliz Cloud では、請求関連のメールは、Organization Owner、Organization Billing Admin、および請求プロファイルに追加されたメールアドレスに送信されます。したがって、請求書の受信者を追加するには、請求プロファイルにメールアドレスを追加するか、[ユーザーを招待](./manage-platform-users#invite-organization-members) して、Organization Billing Admin として組織に参加させることができます。

請求プロファイルを編集するには、[請求プロファイルの更新](./update-billing-profile) を参照してください。

## トラブルシューティング / FAQ\{#troubleshooting-faq}

1. **請求書の開始時刻と終了時刻は何ですか？**

    **説明：** 請求期間は、前月の 1 日 00:00:00（UTC）からその月の末日 23:59:59（UTC）までです。

    <strong>例：</strong> Zilliz Cloud は 2024 年 9 月 1 日に 8 月分の請求書を発行し、請求期間は 2024 年 8 月 1 日 00:00:00（UTC）から 2024 年 8 月 31 日 23:59:59（UTC）までとなります。

1. **Zilliz Cloud の使用量の詳細に表示される金額はどの程度正確ですか？**

    Zilliz Cloud は料金を **小数点以下 10 桁** の精度で計算し、すべての請求はこの精度で計算されます。日次料金はまず小数点以下 10 桁で計算され、その後、請求処理中に合計され、小数点以下 10 桁で丸められます。

    - **RESTful API**：すべての数値（単価、使用量、使用量金額など）は、常に小数点以下ちょうど 10 桁で返されます。小数点以下の桁数が 10 桁未満の場合は、10 桁になるように末尾にゼロが付加されます。RESTful API の使用方法の詳細については、[Query Daily Usage](/reference/restful/query-daily-usage-v2) を参照してください。

    - **Web コンソール UI**：表示される金額は API の値と一致しますが、読みやすさのために末尾のゼロは省略されます。たとえば、`0.1234000000` は UI では `0.1234` と表示されます。

1. **請求書が届かないのはなぜですか？**

    **考えられる原因：** 請求書にアクセスできるのは、**Organization Owner** または **Billing Admin** のみです。

    **解決策：** 必要な権限があることを確認してください。請求書にアクセスできない場合は、Organization Owner または Billing Admin に問い合わせてください。

