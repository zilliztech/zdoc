---
title: "プロジェクトアラートの管理 | BYOC"
slug: /manage-project-alerts
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "プロジェクトアラートを使用すると、指定した条件が満たされたときに通知を送信して Zilliz Cloud クラスターをプロアクティブに監視できます。プロジェクトアラートを構成して CU 容量、クエリパフォーマンスなどのクラスターメトリクスを監視し、対応が必要な潜在的な問題について直ちに通知を受け取れるようにします。 | BYOC"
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

プロジェクトアラートを使用すると、指定した条件が満たされたときに通知を送信することで、Zilliz Cloud クラスターをプロアクティブに監視できます。プロジェクトアラートを構成すると、CU 容量、クエリパフォーマンスなどのクラスターメトリクスを監視できるため、対応が必要な潜在的な問題について直ちに通知を受け取れます。


## 事前準備\{#before-you-start}

プロジェクトアラートを作成または管理する前に、以下の条件を満たしていることを確認してください：

- **Organization Owner** または **Project Admin** のロールへのアクセス権があること。

## プロジェクトアラートを表示する\{#view-project-alerts}

プロジェクトアラートのダッシュボードにアクセスするには、左側のサイドバーで **Project Alerts** に移動します。

<Supademo id="cmb5xa9pg39f6ppkpjwalrmro" title=""  />

<Procedures>

1. **Project Alerts** をクリックします。

1. **History** でアラート履歴を表示します。

1. **Settings** でアラート設定を表示します。

</Procedures>

### アラート履歴\{#alert-history}

過去のイベントを調査したり、アラートのパターンを把握したり、システムの信頼性を示したりする必要がある場合は、**History** タブを使用します。

### アラート設定\{#alert-settings}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"Bash","value":"Bash"}]}>

<TabItem value="Cloud Console">

構成済みのすべてのアラートとその現在のステータスを確認するには、**Settings** タブを使用します。これにより、監視対象の範囲を一元的に確認できます。

アラートを表示すると、次の構成項目が表示されます：

<table>
   <tr>
     <th><p>フィールド</p></th>
     <th><p>説明</p></th>
   </tr>
   <tr>
     <td><p>名前</p></td>
     <td><p>アラートを説明的に識別する名前です（例：&quot;High CU Usage - Dedicated Clusters&quot;、&quot;P99 Query Latency&quot;）。</p></td>
   </tr>
   <tr>
     <td><p>ステータス</p></td>
     <td><p>現在のアラート状態を示すトグルスイッチです。Enabled（アクティブな監視）または Disabled（通知なし）を表します。</p></td>
   </tr>
   <tr>
     <td><p>対象クラスター</p></td>
     <td><p>監視対象のクラスターです。特定のクラスター（例：&quot;Dedicated-02, Dedicated-01&quot;）または、後から作成されるクラスターを含むすべての Dedicated クラスターを指定します。</p></td>
   </tr>
   <tr>
     <td><p>メトリクスと条件</p></td>
     <td><p>監視対象のパラメーターとトリガー設定をまとめて表示します（例：&quot;CU Capacity &gt; 80%, Duration &gt;= 10 min&quot;、&quot;Query Latency (P99) &gt; 1000 ms, Duration &gt;= 10 min&quot;）。</p></td>
   </tr>
   <tr>
     <td><p>重大度</p></td>
     <td><p>影響の分類です。</p><ul><li><p><strong>Warning:</strong> 制限に近づいています。</p></li><li><p><strong>Critical:</strong> 直ちに対応が必要です。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>受信者</p></td>
     <td><p>構成済みのメールアドレスと通知チャネルを含む通知の受信者です。</p><p>利用可能な通知チャネルの一覧については、<a href="./manage-notification-channels">通知チャネルの管理</a> を参照してください。</p></td>
   </tr>
   <tr>
     <td><p>アラート間隔</p></td>
     <td><p>各アラートの送信後、設定した時間が経過するまで繰り返し通知を抑制します。</p><ul><li><p>アラートが継続している場合、その間隔の間は通知が再送されません。次の間隔に入る前に通知が再送されます。</p></li><li><p>アラートが解決された場合、アラート間隔がリセットされ、アラートの評価が再開されます。</p></li></ul></td>
   </tr>
   <tr>
     <td><p>アクション</p></td>
     <td><p>使用可能な管理オプション：Edit、Clone、Delete</p></td>
   </tr>
</table>

</TabItem>
<TabItem value="Bash">

特定のプロジェクト用に作成されたアラートの一覧を表示できます。パラメーターの詳細については、[List Alert Rules](/reference/restful/list-alert-rules-v2) を参照してください。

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

## プロジェクトアラートを作成する\{#create-a-project-alert}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"Bash","value":"Bash"}]}>

<TabItem value="Cloud Console">

クラスターのパフォーマンスと健全性をさまざまな側面から監視する新しいアラートを設定します。

<Supademo id="cmb5w29ip399appkp45y9k3u2" title=""  />

<Procedures>

1. **Project Alerts** をクリックします。

1. **+ Alert** をクリックします。

1. アラートを構成し、次の項目を設定します：

    - アラート名

    - メトリクス

    - トリガー条件

    - 重大度

    - 対象クラスター

    -  アラート受信者

    -  通知方法

1. **Create** をクリックします。

</Procedures>

</TabItem>
<TabItem value="Bash">

特定の Dedicated クラスターまたはすべての Dedicated クラスターに対してアラートを作成できます。パラメーターの詳細については、[Create Alert Rule](/reference/restful/create-alert-rule-v2) を参照してください。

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

## プロジェクトアラートを管理する\{#manage-project-alerts}

既存のアラートを変更、整理、保守し、監視の関連性と有効性を保ちます。

<Supademo id="cmb5ywkim01nozo0iqfsmhy3q" title="Manage Project Alerts" isShowcase="true" />

<Admonition type="info" title="Notes">

RESTful API を使用してプロジェクトアラートを管理することもできます。詳細については、[Update Alert Rule](/reference/restful/update-alert-rule-v2) および [Delete Alert Rule](/reference/restful/delete-alert-rule-v2) を参照してください。

</Admonition>

### アラートを無効化または有効化する\{#disable-or-enable-an-alert}

構成を失わずにアクティブな監視を制御します。

- **無効なアラート:** 通知の送信は停止しますが、すべての設定は保持します。

- **有効なアラート:** クラスターをアクティブに監視し、しきい値を超えたときに通知を送信します。

### アラートを編集する\{#edit-an-alert}

監視要件が変わったときにアラート構成を更新します。

次の項目を含む、任意のアラートパラメーターを変更できます：

- しきい値と比較演算子

- 対象クラスターとメトリクスタイプ

- 通知チャネル、受信者、アラート間隔

- 重大度と期間設定

### アラートを複製する\{#clone-an-alert}

最小限の設定作業で同様のアラートを作成します。複製すると既存の設定がすべてコピーされるため、次のことができます：

- 異なるクラスター環境向けのバリエーションを作成できます。

- 他のパラメーターを維持したまましきい値を調整できます。

- 複数のプロジェクトにわたって監視を拡張できます。

### アラートを削除する\{#delete-an-alert}

不要または重複した監視ルールを削除します。

<Admonition type="danger" title="Danger">

アラートの削除は永続的で、元に戻すことはできません。続行する前に、アラートが不要になったことを確認してください。

</Admonition>

## アラート受信者の設定を構成する\{#configure-alert-receiver-settings}

プロジェクト全体のデフォルト通知設定を構成し、チーム全体で一貫した監視を実践できるようにします。

<Supademo id="cmb5zptc03acdppkpy0vk18f9" title="Zilliz Cloud - Configure Alert Receiver Settings Demo" />

<Procedures>

1. プロジェクトページで **Project Alerts** をクリックします。

1. **Alert Receiver Settings** をクリックします。

1. 次の設定を構成します：

1. **Send to**: メール、Slack、Webhook などのデフォルト通知チャネルを選択します。これらのチャネルは、新しいアラートに対して自動的に選択されます。

1. **Alert Resolution Notification**: アラートが解決されたときに通知を受け取るには、このオプションを有効にします。

1. **Apply Settings to Existing Alerts**: 新しいデフォルト設定をすべての既存アラートに適用するかどうかを選択します。

1. **Save** をクリックします。

</Procedures>

## FAQ\{#faq}

### アラートがトリガーされたとき、アラート通知はどのくらいの頻度で届きますか？\{#how-often-will-i-receive-alert-notifications-when-an-alert-is-triggered}

アラート通知は、自動的な頻度パターンに従います：

- **最初の通知**: アラートのしきい値を超えたときに直ちに送信されます。

- **2 回目の通知**: 条件が継続している場合、1 時間後に送信されます。

- **以降の通知**: アラート条件がアクティブなままである間、1 日 1 回送信されます。

通知の頻度が高すぎる場合は、次の操作を実行できます：

- [アラートを編集](./manage-project-alerts#edit-an-alert) して、条件のしきい値または期間要件を調整できます。

- [アラートを無効化](./manage-project-alerts#disable-or-enable-an-alert) して、構成を保持したまますべての通知を一時停止できます。
