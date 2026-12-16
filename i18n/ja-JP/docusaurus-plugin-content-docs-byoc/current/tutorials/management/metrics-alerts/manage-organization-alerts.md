---
title: "組織アラートの管理 | BYOC"
slug: /manage-organization-alerts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "組織アラートは、Zilliz Cloud 組織全体の請求およびアカウント関連のメトリクスを監視します。クラスターのパフォーマンスに焦点を当てるプロジェクトアラートとは異なり、組織アラートは、クレジット残高、支払い方法、使用パターンを追跡し、中断のないサービスを確保して予期しない請求の問題を防ぐのに役立ちます。クレジットの枯渇、支払いの失敗、使用量のしきい値に関する通知をタイムリーに受け取ることで、アカウントの状態を把握し、サービスの中断を回避できます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-manage-organization-alerts
sidebar_label: "組織アラートの管理"
sidebar_position: 82
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-organization-alerts/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 組織アラートの管理

組織アラートは、Zilliz Cloud 組織全体の請求およびアカウント関連のメトリクスを監視します。クラスターのパフォーマンスに焦点を当てるプロジェクトアラートとは異なり、組織アラートは、クレジット残高、支払い方法、使用パターンを追跡するのに役立ち、中断のないサービスを確保して予期しない請求の問題を防ぎます。クレジットの枯渇、支払いの失敗、使用量のしきい値に関する通知をタイムリーに受け取ることで、アカウントの状態を把握し、サービスの中断を回避できます。

## 事前準備\{#before-you-start}

組織アラートを表示または管理する前に、次の条件を満たしていることを確認してください。

- **Organization Owner** ロールのアクセス権があること。

## 組織アラートの表示\{#view-organization-alerts}

左側のサイドバーで **Organization Alerts** に移動し、組織アラートのダッシュボードにアクセスしてアカウントの財務状態を監視します。

<Supademo id="cmb66uk3u3fadppkplclhnmdd" title="Zilliz Cloud - View Organization Alerts Demo" />

<Procedures>

1. **Organization Alerts** をクリックします。

1. **History** でアラート履歴を表示します。

1. **Settings** でアラート設定を表示します。

</Procedures>

### アラート履歴\{#alert-history}

**History** タブを使用して、過去のアラートアクティビティを調査し、請求パターンを把握します。これは、支出傾向の分析、クレジット使用量の確認、またはステークホルダーへのアカウント管理の説明に役立ちます。

### アラート設定\{#alert-settings}

**Settings** タブを使用して、すべての請求関連アラートの現在のステータスを監視します。組織を保護しているアラートを確認し、その構成を見直す必要がある場合は、ここを確認してください。

アラートを表示すると、以下の設定項目が表示されます。

<table>
   <tr>
     <th><p>フィールド</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td><p>名前</p></td>
     <td><p>請求イベントを表すアラート識別子（例: &quot;Credit Balance Low&quot;、&quot;Payment Method Expiring&quot;）</p></td>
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
     <td><p>クレジットのしきい値、支払いステータス、使用量の上限などのトリガーパラメーター</p></td>
   </tr>
   <tr>
     <td><p>重大度</p></td>
     <td><p>影響度の分類</p><ul><li><p><strong>Warning:</strong> 上限に近づいています</p></li><li><p><strong>Critical:</strong> 早急な対応が必要です</p></li></ul></td>
   </tr>
   <tr>
     <td><p>通知先</p></td>
     <td><p>設定済みのメールアドレスやコミュニケーションチャネルなど、通知の受信者</p></td>
   </tr>
   <tr>
     <td><p>アクション</p></td>
     <td><p>利用可能な管理オプション：Edit、Clone</p></td>
   </tr>
</table>

## 組織アラートの管理\{#manage-organization-alerts}

既存のアラートを変更および維持し、組織のニーズと通知の設定に合った効果的な請求監視を確保します。

<Supademo id="cmb67wl2i00ys1b0i2hcg3ls7" title="Manage Organization Alerts" isShowcase="true" />

### アラートの無効化または有効化\{#disable-or-enable-an-alert}

アラート構成を失わずに、アクティブな監視を制御します。

- **Disabled alerts:** すべての構成を保持したまま、監視と通知を停止します。

- **Enabled alerts:** 請求メトリクスをアクティブに監視し、条件が満たされたときに通知を送信します。

### アラートの編集\{#edit-an-alert}

既存のアラートの通知先をカスタマイズし、トリガー条件を変更します。

### アラートの複製\{#clone-an-alert}

異なる通知設定またはしきい値の変更を適用した同様のアラートを作成します。

## アラート受信者設定の構成\{#configure-alert-receiver-settings}

組織全体のデフォルト通知設定を指定します。この設定は新しいアラートに自動的に適用され、組織全体で一貫した請求通知を実現します。

<Supademo id="cmb67pjbs3g31ppkpfd4l8mcv" title="Configure Alert Receiver Settings"/>

<Procedures>

1. プロジェクトページで **Project Alerts** をクリックします。

1. **Alert Receiver Settings** をクリックします。

1. 次の設定を構成します：

1. **Send to**：メール、Slack、webhook などのデフォルトの通知チャネルを選択します。これらのチャネルは、新しいアラートに対して自動的に選択されます。

1. **Alert Resolution Notification**：アラートが解決したときに通知を受け取るには、このオプションを有効にします。

1. **Apply Settings to Existing Alerts**：新しいデフォルト設定をすべての既存アラートに適用するかどうかを選択します。

1. **Save** をクリックします。

</Procedures>

## FAQ\{#faq}

### アラートがトリガーされた場合、アラート通知はどのくらいの頻度で受け取りますか？\{#how-often-will-i-receive-alert-notifications-when-an-alert-is-triggered}

アラート通知は、次の自動頻度パターンに従います：

- **最初の通知**：アラートのしきい値を超えた時点で直ちに送信されます。

- **2 回目の通知**：条件が継続する場合、1 時間後に送信されます。

- **以降の通知**：アラート条件がアクティブな間、1 日 1 回送信されます。

通知の頻度が高すぎる場合は、次の操作を実行できます：

- [アラートを編集](./manage-organization-alerts#edit-an-alert) して、条件のしきい値または継続時間の要件を調整します。

- [アラートを無効化](./manage-organization-alerts#disable-or-enable-an-alert) して、構成を保持したまますべての通知を一時的に停止します。
