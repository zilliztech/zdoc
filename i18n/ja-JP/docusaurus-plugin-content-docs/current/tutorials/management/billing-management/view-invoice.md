---
title: "請求書を理解する | Cloud"
slug: /view-invoice
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、組織レベルで料金が発生します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-view-invoice
sidebar_label: "請求書を理解する"
sidebar_position: 119
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-invoice/source.md"

---

import Admonition from '@theme/Admonition';

# 請求書を理解する

Zilliz Cloud では、組織レベルで料金が発生します。

請求書にアクセスするには、**Organization Owner** または **Organization Billing Admin** の権限が必要です。

<Admonition type="info" title="Notes">

Marketplace でサブスクリプションを利用している場合は、Zilliz Cloud の使用量に対する請求書を Marketplace 経由で受け取ります。

</Admonition>

各請求書は、いくつかの主要な構成要素から成ります。このセクションでは、例の請求書を取り上げて、各要素を理解できるように説明します。

![請求書の例](https://zdoc-images.s3.us-west-2.amazonaws.com/example-invoice.png "example-invoice")

## 請求サイクル\{#billing-cycle}

請求書の上部に表示される請求サイクルには、料金が計算される期間と支払期日が示されます。

![Vp6Rwz3Eph1IuXbQgKScVcSEnZg](https://zdoc-images.s3.us-west-2.amazonaws.com/Vp6Rwz3Eph1IuXbQgKScVcSEnZg.png)

- **請求サイクル:** 通常、前月の 1 日 00:00:00（UTC）からその月の末日 23:59:59（UTC）までの 1 か月間です。たとえば、Zilliz Cloud は 2024 年 9 月 1 日に 8 月分の請求書を発行し、請求期間は 2024 年 8 月 1 日 00:00:00（UTC）から 2024 年 8 月 31 日 23:59:59（UTC）までとなります。この期間中の使用量に対して料金が累積され、請求書のステータスは「**unbilled**」のままになります。

- **発行日:** 請求書が生成される日です。この日、請求書のステータスが「**unpaid**」に変わり、支払いが可能になります。支払い方法（クレジットカードや Marketplace のサブスクリプションなど）を追加している場合は、自動的に請求されます。支払いが成功すると、請求書のステータスが「**paid**」に更新されます。支払いに失敗した場合は、**Organization Owner** と **Billing Admin** に通知メールが送信されます。


- **支払期日:** 支払いを行う最終日です。この日までに支払いが確認されない場合、請求書は **Grace Period** に入ります。

- **Grace Period:** 支払いを引き続き行える 14 日間の期間です。この期間中は毎日メールでリマインダーが送信され、支払いが成功するまで請求書のステータスは「**unpaid**」のままです。

- **Overdue Date:** 支払いが未払いのままである場合、請求書のステータスは「**overdue**」になります。組織が翌日に凍結される可能性があるため、速やかに支払うことをお勧めします。凍結後 1 日以内に支払いがない場合、すべてのクラスター（Serverless および Dedicated）は自動的に[ごみ箱](./use-recycle-bin)に移動され、そこに 30 日間保持されます。

## 請求書のステータス\{#invoice-status}

Zilliz Cloud では、請求書のステータスは支払いプロセスの各段階を表します。次の表に、各ステータスの意味を示します。

| **ステータス** | **定義** |
| --- | --- |
| **Unbilled** | 請求サイクル後、明細書が生成される前に発生した取引です。これらの金額は直ちに支払期日を迎えるわけではありませんが、次の請求サイクルに含まれます。 |
| **Unpaid** | 請求書は請求済みで、支払期限内です。 |
| **Overdue** | 請求書は請求済みですが、支払期限内に支払われていません。 |
| **Paid** | 未払い金額がなく、支払いが完了しています。 |
| **Free** | 支払対象の全金額がクレジットで支払われています。 |

## 請求書の概要\{#invoice-summary}

概要セクションでは、請求書の料金の全体像を確認できます。

- **使用額:** 請求対象となるすべての項目（CU、ストレージ、バックアップ、パイプライン、読み取りと書き込みのコストを含む）の月間合計です。

- **クレジット:** 支払いに充当されたクレジットです。

- **小計:** 小計 = 使用額 - クレジット。

- **税:** 税 = 小計 x 税率。税率は請求先住所の国に基づきます。

- **合計金額:** 合計金額 = 小計 + 税。

- **前払い:** 支払いに充当するために使用された前払い金額です。

- **Amount Due/Amount Paid:** 最終的に支払う必要がある金額または支払済みの金額です。

## クラスタープラン別の概要\{#summary-by-cluster-plan}

Zilliz Cloud では、Free、Serverless、Dedicated の 3つのクラスタータイプを提供しています。料金が発生するのは Serverless および Dedicated クラスターのみです。

- **Dedicated クラスター:** 使用量に基づいて請求されます。料金は `Cluster Cost = Cluster CU Size x Runtime x Unit Price` として計算されます。Serverless クラスターとは異なり、Dedicated クラスターでは専用リソースが割り当てられるため、アクティブな read/write 操作がなくても料金が発生します。

    <Admonition type="info" title="Notes">

    Dedicated クラスターのコストでは、ランタイムはクラスターのステータスが「**Running**」「**Modifying**」「**Frozen**」などである期間として定義されます。次の 4 つのステータスにあるクラスターには料金が発生しません。「**Creating**」「**Suspending**」「**Resuming**」「**Suspended**」です。

    </Admonition>

- **Serverless クラスター:** read/write 操作中の vCU 消費量に対して従量課金されます。コストは `Read and Write Cost = vCU Usage x vCU Unit Price` として計算されます。操作が発生しない場合は、ストレージ料金のみが請求されます。

追加料金には次のものがあります。

<NextChannel action="exclude">

- **バックアップコスト:** `Backup File Size x Backup Retention Period` として計算され、「GB-month」で測定されます。これは、1 GB のバックアップファイルを 1 か月間保持した場合の使用量を指します。<strong>バックアップは、保持期間が短い場合でも最低 1 日分が請求されます。</strong>つまり、バックアップファイルを作成しても 1 日未満しか保持しなかった場合は、1 日分の料金が請求されます。

- **ストレージコスト:** `Current Storage Size x Cluster Runtime` として計算され、「GB-Hour」で測定されます。これは、1 GB のデータを 1 時間保存した場合の使用量を指します。**ストレージは、保存期間が短い場合でも最低 1 時間分が請求されます。**

    <Admonition type="info" title="Notes">

    ストレージコストでは、ランタイムはクラスターのステータスが「**Running**」「**Modifying**」「**Frozen**」などである期間として定義されます。次のステータスにあるクラスターには料金が発生しません。「**Creating**」です。

    </Admonition>

</NextChannel>

<NextChannel action="include">

- **バックアップコスト:** `Backup File Size x Backup Retention Period` として計算され、「GB-month」で測定されます。これは、1 GB のバックアップファイルを 1 か月間保持した場合の使用量を指します。<strong>バックアップは、保持期間が短い場合でも最低 1 日分が請求されます。</strong>つまり、バックアップファイルを作成しても 1 日未満しか保持しなかった場合は、1 日分の料金が請求されます。

    Milvus 3.0.x を実行しているクラスターでは、バックアップファイルサイズに構築済みのインデックスファイルのサイズが含まれます。

- **ストレージコスト:** `Current Storage Size x Cluster Runtime` として計算され、「GB-Hour」で測定されます。これは、1 GB のデータを 1 時間保存した場合の使用量を指します。**ストレージは、保存期間が短い場合でも最低 1 時間分が請求されます。**

    <Admonition type="info" title="Notes">

    ストレージコストでは、ランタイムはクラスターのステータスが「**Running**」「**Modifying**」「**Frozen**」などである期間として定義されます。次のステータスにあるクラスターには料金が発生しません。「**Creating**」です。

    </Admonition>

</NextChannel>

## 請求書の詳細\{#invoice-details}

このセクションでは、請求対象となる各項目の料金の内訳を詳しく説明します。

## 請求プロファイル\{#billing-profile}

請求プロファイルには、請求書がどこで誰に対して発行されるかに関する詳細が含まれます。Zilliz Cloud では、関連する請求メールが Organization Owner、Organization Billing Admin、および請求プロファイルに追加されたメールアドレスに送信されます。したがって、請求書の受信者を追加するには、請求プロファイルにメールアドレスを追加するか、ユーザーを[招待](./manage-platform-users#invite-organization-members)して Organization Billing Admin として組織に参加させます。

請求プロファイルを編集するには、[請求プロファイルの更新](./update-billing-profile)を参照してください。

## トラブルシューティング / FAQ\{#troubleshooting-faq}

1. **請求書の開始時刻と終了時刻はいつですか？**

    **説明:** 請求期間は、前月の 1 日 00:00:00（UTC）からその月の末日 23:59:59（UTC）までです。

    <strong>例:</strong> Zilliz Cloud は 2024 年 9 月 1 日に 8 月分の請求書を発行し、請求期間は 2024 年 8 月 1 日 00:00:00（UTC）から 2024 年 8 月 31 日 23:59:59（UTC）までとなります。

1. **Zilliz Cloud の使用量詳細に表示される金額はどの程度の精度ですか？**

    Zilliz Cloud は料金を **小数点以下 10 桁** の精度で計算し、すべての請求はこの精度レベルで計算されます。日次料金はまず小数第 10 位まで計算され、その後、請求処理中に合計されて小数第 10 位に丸められます。

    - **RESTful API**: すべての数値（単価、使用量、使用額など）は常に小数点以下ちょうど 10 桁で返されます。値の小数桁数が 10 桁未満の場合は、10 桁になるように末尾にゼロが埋められます。RESTful API の使用方法の詳細については、[Query Daily Usage](/reference/restful/query-daily-usage-v2) を参照してください。

    - **Web Console UI**: 表示される金額は API の値と一致しますが、読みやすさのため末尾のゼロは省略されます。たとえば、`0.1234000000` は UI に `0.1234` と表示されます。

1. **請求書を受け取っていないのはなぜですか？**

    **考えられる原因:** 請求書にアクセスできるのは **Organization Owners** または **Billing Admins** のみです。

    **解決策:** 必要な権限があることを確認してください。請求書にアクセスできない場合は、Organization Owner または Billing Admin にお問い合わせください。


1. **支払い方法が失敗した場合はどうなりますか？**

    **考えられる原因:** 入力した支払い方法（クレジットカードなど）の有効期限が切れているか、資金が不足している可能性があります。

    <strong>解決策:</strong> 支払いに失敗した場合、Zilliz Cloud は **Organization Owners** および **Billing Admins** にメールで通知します。Organization Owners および Billing Admins は、**Billing Profile** ページで組織の支払い方法を更新してから、**14 日間**の **Grace Period** 内に支払いを再試行できます。

1. **Grace Period とは何ですか？**

    **説明:** **Grace Period** は、支払期日後の 14 日間の期間で、請求書が期限超過になる前に引き続き支払いを行うことができます。

    **ヒント:** この期間中は毎日メールによるリマインダーが届き、支払いが完了するまで請求書のステータスは未払いのままです。

1. **Overdue Date を過ぎても支払わない場合はどうなりますか？**

    **説明:** **Grace Period** 内に支払いが行われない場合：

    - **Overdue Date** に、請求書は期限超過としてマークされます。

    - **Overdue Date** の 1 日後、組織は**凍結**され、Zilliz Cloud サービスへのアクセスが制限されます。

    - 組織の凍結後 1 日経っても支払いが行われない場合、すべてのクラスター（Serverless および Dedicated）が自動的に削除されます。

    **解決策:** サービスの中断とデータ損失を避けるため、**Overdue Date** より前に支払いを完了してください。

1. **Serverless クラスターで操作がないのに料金が発生するのはなぜですか？**

    **説明:** Serverless クラスターで読み取りまたは書き込み操作が発生しない場合でも、ストレージの料金は発生します。ストレージコストは、保存されているデータのサイズと、Zilliz Cloud に保持されている時間に基づいて計算されます。

    **解決策:** ストレージコストを最小限に抑えるには、未使用のデータを削除することを検討してください。

1. **組織が凍結されたというメールを受け取りました。どうすればよいですか？**

    **説明:** 組織が凍結されたことを示すメールを受け取った場合、支払いが期限を過ぎており、Zilliz Cloud サービスへのアクセスが制限されていることを意味します。

    **解決策:**

    組織の凍結を解除するには：

    - クラスターが自動的に削除されるのを防ぐため、凍結後 1 日以内に必要な支払いを行います。

    - 支払いが処理されると、組織の凍結が解除され、クラスターへの完全なアクセスが復元されます。

1. **請求書の期限超過により自動削除されたクラスターを復元するにはどうすればよいですか？**

    **説明:** クラスターが自動的に削除された場合、組織の凍結後も支払いが行われていないことを意味します。

    **解決策:**

    自動削除されたクラスターを復元するには、

    - まず、支払いを行って組織の凍結を解除します。

    - 支払いが成功したら、Recycle Bin に移動して削除されたクラスターを復元します。

    **ヒント:**

    - 削除されたクラスターはごみ箱に 30 日間保持されます。クラスターが引き続き必要な場合は、クラスターの削除から 30 日以内に期限超過分の支払いを行ってください。

    - 支払いまたはクラスターの復元で問題が発生した場合は、[サポートチケットを送信](http://support.zilliz.com) してください。
