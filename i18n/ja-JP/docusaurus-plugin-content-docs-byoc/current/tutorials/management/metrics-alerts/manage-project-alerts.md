---
title: "プロジェクトアラートの管理 | BYOC"
slug: /manage-project-alerts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "プロジェクトアラートを使用すると、指定した条件を満たした際に通知を送信し、Zilliz Cloud クラスターをプロアクティブに監視できます。CU キャパシティやクエリパフォーマンスなどのクラスターメトリクスを監視するよう設定することで、対応が必要な潜在的な問題が発生した際にすぐに通知を受け取ることができます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-manage-project-alerts
sidebar_label: "プロジェクトアラートの管理"
sidebar_position: 99
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-project-alerts/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# プロジェクトアラートの管理

プロジェクトアラートを使用すると、指定した条件を満たした際に通知を送信し、Zilliz Cloud クラスターをプロアクティブに監視できます。CU キャパシティやクエリパフォーマンスなどのクラスターメトリクスを監視するよう設定することで、対応が必要な潜在的な問題が発生した際にすぐに通知を受け取ることができます。


## 事前準備\{#before-you-start}

プロジェクトアラートを作成または管理する前に、以下の要件を満たしていることを確認してください。

- **Organization Owner** または **Project Admin** ロールのアクセス権限を持っていること。

## プロジェクトアラートの表示\{#view-project-alerts}

左サイドバーの **Project Alerts** に移動して、プロジェクトアラートダッシュボードにアクセスします。

<Supademo id="cmb5xa9pg39f6ppkpjwalrmro" title=""  />

<Procedures>

1. **Project Alerts** をクリックします。

1. **History** でアラート履歴を確認します。

1. **Settings** でアラート設定を確認します。

</Procedures>

### アラート履歴\{#alert-history}

過去のイベントを調査する場合、アラートのパターンを把握する場合、またはシステムの信頼性を示す必要がある場合は、**History** タブを使用します。

### アラート設定\{#alert-settings}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"Bash","value":"Bash"}]}>

<TabItem value="Cloud Console">

**Settings** タブでは、設定済みのすべてのアラートとその現在のステータスを確認できます。これにより、監視対象の範囲を一元的に把握できます。

アラートを表示する際、以下の設定項目が表示されます。

<table>
   <tr>
     <th><p>項目</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td><p>Name</p></td>
     <td><p>アラートのわかりやすい識別子です（例：&quot;High CU Usage - Dedicated クラスター&quot;、&quot;P99 Query Latency&quot;）。</p></td>
   </tr>
   <tr>
     <td><p>Status</p></td>
     <td><p>現在のアラート状態を示すトグルスイッチです。Enabled（監視有効）または Disabled（通知なし）があります。</p></td>
   </tr>
   <tr>
     <td><p>Target Cluster</p></td>
     <td><p>監視対象のクラスターです。特定のクラスター（例：&quot;Dedicated-02, Dedicated-01&quot;）またはすべての Dedicated クラスター（今後作成されるクラスターを含む）を指定できます。</p></td>
   </tr>
   <tr>
     <td><p>Metric & Condition</p></td>
     <td><p>監視対象のパラメーターとトリガー設定を組み合わせて表示します（例：&quot;CU Capacity &gt; 80%, Duration &gt;= 10 min&quot;、&quot;Query Latency (P99) &gt; 1000 ms, Duration &gt;= 10 min&quot;）。</p></td>
   </tr>
   <tr>
     <td><p>Severity Level</p></td>
     <td><p>影響度の分類です。</p><ul><li><p><strong>Warning:</strong> 制限値に近づいています。</p></li><li><p><strong>Critical:</strong> 即時の対応が必要です。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>Receiver</p></td>
     <td><p>設定済みのメールアドレスや通知チャネルを含む、通知の受信者です。</p><p>利用可能な通知チャネルの一覧については、<a href="./manage-notification-channels">Manage Notification Channels</a> を参照してください。</p></td>
   </tr>
   <tr>
     <td><p>Alert Interval</p></td>
     <td><p>アラートの送信後、設定された時間内は重複する通知を抑制します。</p><ul><li><p>アラートが継続している場合、インターバル中は再通知されません。次のインターバルに入る前に再通知されます。</p></li><li><p>アラートが解消されると、アラートインターバルはリセットされ、アラートの評価が再開されます。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>Actions</p></td>
     <td><p>利用可能な管理オプションは、Edit、Clone、Delete です。</p></td>
   </tr>
</table>

</TabItem>
<TabItem value="Bash">

特定のプロジェクト用に作成されたアラート一覧を表示できます。パラメーターの詳細については、[List Alert Rules](/reference/restful/list-alert-rules-v2) を参照してください。

```bash
export BASE_URL=https://api.cloud.zilliz.com
export PROJECT_ID=proj-bf71ce2fd4f3785d*****
export API_KEY=c84c9a9515**********81319c2f147ffdd47ad6c36b31c126d1b790f457619c23237eba9287de73575943d2bfebcecd728bd07e

curl --request GET \
     --url "${BASE_URL}/v2/alertRules?projectId=${PROJECT_ID}" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-type: application/json"
```

</TabItem>
</Tabs>

## プロジェクトアラートの作成\{#create-a-project-alert}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"Bash","value":"Bash"}]}>

<TabItem value="Cloud Console">

新しいアラートを設定して、クラスターのパフォーマンスと健全性を多角的に監視できます。

<Supademo id="cmb5w29ip399appkp45y9k3u2" title=""  />

<Procedures>

1. **Project Alerts** をクリックします。

1. **+ Alert** をクリックします。

1. アラートを構成し、以下の項目を設定します。

    - アラート名

    - メトリクス

    - トリガー条件

    - 重大度レベル

    - 対象クラスター

    -  アラート受信者

    -  通知方法

1. **Create** をクリックします。

</Procedures>

</TabItem>
<TabItem value="Bash">

特定の Dedicated クラスター、またはすべての Dedicated クラスターを対象にアラートを作成できます。パラメーターの詳細については、[Create Alert Rule](/reference/restful/create-alert-rule-v2) を参照してください。

```bash
export BASE_URL=https://api.cloud.zilliz.com
export PROJECT_ID=proj-bf71ce2fd4f3785d*****
export API_KEY=c84c9a9515**********81319c2f147ffdd47ad6c36b31c126d1b790f457619c23237eba9287de73575943d2bfebcecd728bd07e

curl --request POST \
     --url "${BASE_URL}/v2/alertRules" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-type: application/json" \
     --data-raw '{
       "projectId": "'"${PROJECT_ID}"'",
       "ruleName": "High CU Computation",
       "level": "CRITICAL",
       "metricName": "CU_COMPUTATION",
       "metricUnit": "percent",
       "threshold": 80,
       "windowSize": 10,
       "comparisonMethod": "GREATER_THAN",
       "targetClusterIds": ["inxx-xxxxxxxxxxxxxxx"],
       "enabled": true,
       "sendResolved": true,
       "actions": [
         {
           "type": "EMAIL",
           "config": {
             "recipients": {
               "members": ["leryn.li@zilliz.com"],
               "orgRoles": ["OWNER"],
               "projectRoles": ["OWNER"]
             }
           }
         }
       ]
     }'
```

</TabItem>
</Tabs>

## プロジェクトアラートの管理\{#manage-project-alerts}

既存のアラートを変更・整理・維持し、効果的で適切な監視状態を保ちます。

<Supademo id="cmb5ywkim01nozo0iqfsmhy3q" title="Manage Project Alerts" isShowcase="true" />

<Admonition type="info" title="Notes">

RESTful API を使用してプロジェクトアラートを管理することもできます。詳細については、[Update Alert Rule](/reference/restful/update-alert-rule-v2) および [Delete Alert Rule](/reference/restful/delete-alert-rule-v2) を参照してください。

</Admonition>

### アラートの無効化または有効化\{#disable-or-enable-an-alert}

設定を保持したまま、監視の有効・無効を切り替えることができます。

- **無効化されたアラート：** 通知の送信は停止しますが、すべての設定は保持されます。

- **有効化されたアラート：** クラスターを積極的に監視し、閾値を超えた場合に通知を送信します。

### アラートの編集\{#edit-an-alert}

監視要件の変更に合わせてアラート設定を更新します。

以下を含む任意のアラートパラメーターを変更できます。

- 閾値と比較演算子

- 対象クラスターとメトリクスタイプ

- 通知チャネル、受信者、およびアラートインターバル

- 重大度レベルと期間設定

### アラートの複製\{#clone-an-alert}

最小限の設定作業で類似のアラートを作成できます。複製すると既存の設定がすべてコピーされるため、以下のような操作が可能です。

- 異なるクラスター環境向けにバリエーションを作成する

- 他のパラメーターを維持したまま閾値を調整する

- 複数のプロジェクトにわたって監視を拡張する

### アラートの削除\{#delete-an-alert}

不要になった監視ルールや冗長なルールを削除します。

<Admonition type="danger" title="Danger">

アラートの削除は永続的で、元に戻すことはできません。続行する前に、そのアラートが不要であることを確認してください。

</Admonition>

## アラート受信設定の構成\{#configure-alert-receiver-settings}

プロジェクト全体のデフォルト通知設定を定義し、チーム全体で一貫した監視体制を維持できます。

<Supademo id="cmb5zptc03acdppkpy0vk18f9" title="Zilliz Cloud - Configure Alert Receiver Settings Demo" />

<Procedures>

1. プロジェクトページで **Project Alerts** をクリックします。

1. **Alert Receiver Settings** をクリックします。

1. 以下の設定を構成します。

1. **Send to**: メール、Slack、Webhook などのデフォルトの通知チャネルを選択します。新しいアラートでは、これらのチャネルが自動的に選択されます。

1. **Alert Resolution Notification**: アラートが解消されたときに通知を受け取るには、このオプションを有効にします。

1. **Apply Settings to Existing Alerts**: 新しいデフォルト設定を既存のすべてのアラートに適用するかどうかを選択します。

1. **Save** をクリックします。

</Procedures>

## FAQ\{#faq}

### アラート発生時、通知はどのくらいの頻度で届きますか？\{#how-often-will-i-receive-alert-notifications-when-an-alert-is-triggered}

アラート通知は、以下のスケジュールで自動的に送信されます。

- **最初の通知**: アラートのしきい値を超えた時点で即座に送信されます。

- **2 回目の通知**: 条件が継続している場合、1 時間後に送信されます。

- **以降の通知**: アラート条件が継続している間、1 日 1 回送信されます。

通知が頻繁すぎると感じる場合は、以下の対応が可能です。

- [アラートを編集](./manage-project-alerts#edit-an-alert)して、条件のしきい値や継続時間の要件を調整できます。

- [アラートを無効化](./manage-project-alerts#disable-or-enable-an-alert)して、設定を保持したまま、すべての通知を一時的に停止できます。
