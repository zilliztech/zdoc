---
title: "組織アラートを管理する | Cloud"
slug: /manage-organization-alerts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "組織アラートは、Zilliz Cloud 組織全体にわたる請求およびアカウント関連のメトリクスを監視します。クラスターパフォーマンスに焦点を当てるプロジェクトアラートとは異なり、組織アラートは、クレジット残高、支払い方法、使用パターンを追跡することで、中断のないサービスを確保し、予期しない請求上の問題を防ぐのに役立ちます。クレジットの枯渇、支払いの失敗、使用量しきい値に関する通知をタイムリーに受け取り、アカウントの状態を把握するとともに、サービスの中断を回避してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-organization-alerts
sidebar_label: "組織アラートを管理する"
sidebar_position: 82
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-organization-alerts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 組織アラートを管理する

組織アラートは、Zilliz Cloud 組織全体にわたる請求およびアカウント関連のメトリクスを監視します。クラスターパフォーマンスに焦点を当てるプロジェクトアラートとは異なり、組織アラートは、クレジット残高、支払い方法、使用パターンを追跡することで、中断のないサービスを確保し、予期しない請求上の問題を防ぐのに役立ちます。クレジットの枯渇、支払いの失敗、使用量しきい値に関する通知をタイムリーに受け取り、アカウントの状態を把握するとともに、サービスの中断を回避できます。

## 事前準備\{#before-you-start}

組織アラートを表示または管理する前に、以下を満たしていることを確認してください。

- **Organization Owner** ロールへのアクセス権があること。

## 組織アラートを表示する\{#view-organization-alerts}

左側のサイドバーで **Organization Alerts** に移動すると、組織アラートダッシュボードにアクセスして、アカウントの財務状態を監視できます。

<Supademo id="cmb66uk3u3fadppkplclhnmdd" title="Zilliz Cloud - View Organization Alerts Demo" />

<Procedures>

1. **Organization Alerts** をクリックします。

1. **History** でアラート履歴を表示します。

1. **Settings** でアラート設定を表示します。

</Procedures>

### アラート履歴\{#alert-history}

**History** タブを使用して、過去のアラートアクティビティを調査し、請求パターンを把握できます。これは、支出の傾向を分析したり、クレジットの使用状況を確認したり、関係者にアカウント管理を示したりするのに役立ちます。

### アラート設定\{#alert-settings}

**Settings** タブを使用すると、請求関連のすべてのアラートの現在のステータスを監視できます。組織を保護しているアラートを確認し、その設定を見直す必要がある場合は、ここで確認してください。

アラートを表示すると、次の設定項目が表示されます。

<table>
   <tr>
     <th><p>フィールド</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td><p>名前</p></td>
     <td><p>請求イベントを説明するアラート識別子（例：&quot;Credit Balance Low&quot;、&quot;Payment Method Expiring&quot;）</p></td>
   </tr>
   <tr>
     <td><p>ステータス</p></td>
     <td><p>現在のアラート状態：Enabled（アクティブな監視）または Disabled（通知なし）</p></td>
   </tr>
   <tr>
     <td><p>対象</p></td>
     <td><p>監視対象の範囲：組織全体</p></td>
   </tr>
   <tr>
     <td><p>メトリクスと条件</p></td>
     <td><p>クレジットのしきい値、支払いステータス、使用量の上限を含むトリガーパラメーター</p></td>
   </tr>
   <tr>
     <td><p>重大度</p></td>
     <td><p>影響の分類</p><ul><li><p><strong>Warning:</strong> 上限に近づいています</p></li><li><p><strong>Critical:</strong> 早急な対応が必要です</p></li></ul></td>
   </tr>
   <tr>
     <td><p>受信者</p></td>
     <td><p>設定済みのメールアドレスやコミュニケーションチャネルを含む通知の受信者</p></td>
   </tr>
   <tr>
     <td><p>アクション</p></td>
     <td><p>利用可能な管理オプション：Edit、Clone</p></td>
   </tr>
</table>

## 組織アラートを管理する\{#manage-organization-alerts}

既存のアラートを変更・維持して、組織のニーズと通知の設定に合った効果的な請求監視を確保します。

<Supademo id="cmb67wl2i00ys1b0i2hcg3ls7" title="Manage Organization Alerts" isShowcase="true" />

### アラートを無効化または有効化する\{#disable-or-enable-an-alert}

アラート設定を失わずに、アクティブな監視を制御します。

- **無効なアラート：** すべての設定を保持したまま、監視と通知を停止します。

- **有効なアラート：** 請求メトリクスをアクティブに監視し、条件を満たしたときに通知を送信します。

### アラートを編集する\{#edit-an-alert}

既存のアラートの通知受信者をカスタマイズし、トリガー条件を変更します。

### アラートを複製する\{#clone-an-alert}

通知設定またはしきい値を変更して、類似したアラートを作成します。

## アラート受信者の設定を構成する\{#configure-alert-receiver-settings}

新しいアラートに自動的に適用される組織全体の既定通知設定を構成し、組織全体で一貫した請求通知の運用を確保します。

<Supademo id="cmb67pjbs3g31ppkpfd4l8mcv" title="Configure Alert Receiver Settings"/>

<Procedures>

1. プロジェクトページで **Project Alerts** をクリックします。

1. **Alert Receiver Settings** をクリックします。

1. 次の設定を構成します：

1. **Send to**：メール、Slack、Webhook など、既定の通知チャネルを選択します。これらのチャネルは、新しいアラートに対して自動的に選択されます。

1. **Alert Resolution Notification**：アラートが解決したときに通知を受け取るには、このオプションを有効にします。

1. **Apply Settings to Existing Alerts**：新しい既定の設定をすべての既存アラートに適用するかどうかを選択します。

1. **Save** をクリックします。

</Procedures>

## FAQ\{#faq}

### アラートがトリガーされた場合、アラート通知はどのくらいの頻度で届きますか？\{#how-often-will-i-receive-alert-notifications-when-an-alert-is-triggered}

アラート通知は、次の自動頻度パターンに従います：

- **1 回目の通知：** アラートしきい値を超えた時点で直ちに送信されます。

- **2 回目の通知：** 条件が継続している場合、1 時間後に送信されます。

- **以降の通知：** アラート条件がアクティブな間、1 日 1 回送信されます。

通知の頻度が高すぎる場合は、次の操作を実行できます：

- [アラートを編集](./manage-organization-alerts#edit-an-alert) して、条件のしきい値または継続時間の要件を調整します。

- [アラートを無効化](./manage-organization-alerts#disable-or-enable-an-alert) して、設定を保持したまますべての通知を一時的に停止します。
