---
title: "クラスターの管理 | BYOC"
slug: /manage-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud コンソールを最大限に活用して目的を達成できるよう、クラスターのライフサイクルについて説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-manage-cluster
sidebar_label: "クラスターの管理"
sidebar_position: 72
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# クラスターの管理

このガイドでは、Zilliz Cloud コンソールを最大限に活用して目的を達成できるよう、クラスターのライフサイクルについて説明します。

Dedicated クラスターでは、次の操作を実行できます。

## 名前の変更\{#rename}

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックし、続いて **Rename** を選択します。

    ![XR4QbJtm1o1My7xPp5ecuwnonAf](https://zdoc-images.s3.us-west-2.amazonaws.com/xr4qbjtm1o1my7xpp5ecuwnonaf.png "XR4QbJtm1o1My7xPp5ecuwnonAf")

1. クラスターの新しい名前を入力し、**Save** をクリックします。

    ![KmiAbYLuRonF7jxvYfsczx2cns8](https://zdoc-images.s3.us-west-2.amazonaws.com/kmiabyluronf7jxvyfsczx2cns8.png "KmiAbYLuRonF7jxvYfsczx2cns8")

</Procedures>

## 説明の編集\{#edit-description}

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. クラスターの説明にカーソルを合わせ、**Edit** **description** アイコンをクリックします。

    ![VVDNbEWIcoEiWrxUtYbcfy5snRg](https://zdoc-images.s3.us-west-2.amazonaws.com/vvdnbewicoeiwrxutybcfy5snrg.png "VVDNbEWIcoEiWrxUtYbcfy5snRg")

1. クラスターの新しい説明を入力し、**Save** をクリックします。

    ![ZfXqb3NGOoEm1gxmJGkcAxU2nke](https://zdoc-images.s3.us-west-2.amazonaws.com/zfxqb3ngooem1gxmjgkcaxu2nke.png "ZfXqb3NGOoEm1gxmJGkcAxU2nke")

</Procedures>

## 一時停止\{#suspend}

クラスターは、Web コンソールまたはプログラムから一時停止できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tqgxt30snl11m7twwj7xia" title=""  />

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Suspend** を選択します。

1. 確認のためクラスター名を入力し、**Suspend** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする次の例のようになります。

次の `POST` リクエストはリクエストボディを受け取り、Dedicated クラスターを一時停止します。

```bash
export API_KEY="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/${CLUSTER_ID}/suspend" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "Successfully Submitted. The cluster will not incur any computing costs when suspended. You will only be billed for the storage costs during this time."
#     }
# }
```

上記のコマンドでは、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストを認証することに注意してください。データプレーンの接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 一時停止する Dedicated クラスターの ID です。

詳細については、[Suspend クラスター](/reference/restful/suspend-cluster-v2) を参照してください。

</TabItem>

</Tabs>

一時停止操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/byoc/job-center) ページで確認できます。

## 再開\{#resume}

再開中は、クラスターに対して他の操作を実行できないことに注意してください。

クラスターは、Web コンソールまたはプログラムから再開できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tr2hze0t1j11m7ijth1pr5" title=""  />

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Resume** を選択します。

1. 確認のためクラスター名を入力し、**Resume** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

**Resume クラスター** ダイアログボックスで **Resume** をクリックすると、プロジェクトのリソースクォータを確認するよう求められます。リソースが十分な場合は、確認が完了するとダイアログボックスが消えます。十分でない場合は、次のいずれかを実行できます。

- **Go To Project Resource Settings** をクリックして、プロジェクトのリソース設定を編集します。

- **Back to Last Step** をクリックして、クラスター設定を変更します。

このプロセスでは、ローリングのために追加のリソースが必要になります。これらのリソースは使用後に解放されます。

</Admonition>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする次の例のようになります。

次の `POST` リクエストはリクエストボディを受け取り、クラスターを再開します。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/${CLUSTER_ID}/resume" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \

# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "successfully Submitted. Cluster is being resumed, which is expected to takes several minutes. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK."
#     }
# }
```

上記のコマンドでは、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストを認証することに注意してください。データプレーンの接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 再開するクラスターの ID です。

詳細については、[Resume クラスター](/reference/restful/resume-cluster-v2) を参照してください。

</TabItem>

</Tabs>

再開操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/byoc/job-center) ページで確認できます。

## グローバルクラスターへの変換\{#convert-to-a-global-cluster}

既存のクラスターを [グローバルクラスター](./global-cluster-explained) に変換する必要がある場合は、次の手順に従ってください。

<NextChannel action="exclude">

<Admonition type="info" title="Note">

- グローバルクラスターは Milvus 3.0.x と互換性があります。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Note">

- グローバルクラスターは Milvus 3.0.x と互換性があります。

- グローバルクラスターではスナップショットを使用できません。Dedicated クラスターをグローバルクラスターに変換すると、変換前に作成されたスナップショットは使用できなくなります。

</Admonition>

</NextChannel>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Convert to Global クラスター** を選択します。

1. グローバルクラスターの名前とセカンダリクラスターを設定します。現在のクラスターがプライマリークラスターになります。

1. **Create** をクリックします。

</Procedures>

## 削除\{#drop}

クラスターが不要になった場合は、削除できます。クラスターは、Web コンソールまたはプログラムから削除できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9trwi5n0txr11m7otr902sk" title=""  />

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Drop** を選択します。

1. 確認のためクラスター名を入力し、**Drop** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする次の例のようになります。

次の `DELETE` リクエストはリクエストボディを受け取り、クラスターを削除します。

```bash
curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/clusters/${CLUSTER_ID}/drop" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \

# {
#     "code": 0,
#     "data": {
#         "clusterId": "inxx-xxxxxxxxxxxxxxx",
#         "prompt": "The cluster has been deleted. If you consider this action to be an error, you have the option to restore the deleted cluster from the recycle bin within a 30-day period."
#     }
# }
```

上記のコマンドでは、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストを認証することに注意してください。データプレーンの接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 削除する Dedicated クラスターの ID です。

詳細については、[Drop クラスター](/reference/restful/drop-cluster-v2) を参照してください。

</TabItem>

</Tabs>
