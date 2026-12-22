---
title: "クラスターの管理 | BYOC"
slug: /manage-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、目標を達成するために Zilliz Cloud コンソールを最大限に活用できるよう、クラスターのライフサイクルについて説明します。 | BYOC"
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

このガイドでは、目標を達成するために Zilliz Cloud コンソールを最大限に活用できるよう、クラスターのライフサイクルについて説明します。

Dedicated クラスターでは、以下の操作を実行できます。

## 名前の変更\{#rename}

<Procedures>

1. 対象クラスターの **クラスター詳細** ページに移動します。

1. **Actions** をクリックし、**Rename** を選択します。

    ![XR4QbJtm1o1My7xPp5ecuwnonAf](https://zdoc-images.s3.us-west-2.amazonaws.com/xr4qbjtm1o1my7xpp5ecuwnonaf.png "XR4QbJtm1o1My7xPp5ecuwnonAf")

1. クラスターの新しい名前を入力し、**Save** をクリックします。

    ![KmiAbYLuRonF7jxvYfsczx2cns8](https://zdoc-images.s3.us-west-2.amazonaws.com/kmiabyluronf7jxvyfsczx2cns8.png "KmiAbYLuRonF7jxvYfsczx2cns8")

</Procedures>

## 説明の編集\{#edit-description}

<Procedures>

1. 対象クラスターの **クラスター詳細** ページに移動します。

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

1. 対象クラスターの **クラスター詳細** ページに移動します。

1. **Actions** をクリックします。

1. **Suspend** を選択します。

1. 確認のためクラスター名を入力し、**Suspend** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする以下の例のようになります。

次の `POST` リクエストはリクエスト本文を受け取り、Dedicated クラスターを一時停止します。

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

上記のコマンドで、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストの認証に使用されます。データプレーン接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 一時停止する Dedicated クラスターの ID です。

詳細は、[クラスターの一時停止](/reference/restful/suspend-cluster-v2) を参照してください。

</TabItem>

</Tabs>

一時停止操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/byoc/job-center) ページで確認できます。


## 再開\{#resume}


クラスターの再開中は、そのクラスターに対して他の操作を実行できません。

クラスターは、Web コンソールまたはプログラムから再開できます。



<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tr2hze0t1j11m7ijth1pr5" title=""  />

<Procedures>

1. 対象クラスターの **クラスター詳細** ページに移動します。

1. **Actions** をクリックします。

1. **Resume** を選択します。

1. 確認のためクラスター名を入力し、**Resume** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

**クラスターの再開** ダイアログボックスで **Resume** をクリックすると、プロジェクトのリソースクォータを確認するよう求められます。リソースが十分にある場合、確認の完了後にダイアログボックスが閉じます。リソースが不足している場合は、次のいずれかを実行できます。

- プロジェクトのリソース設定を編集するには、**Go To Project Resource Settings** をクリックします。

- クラスター設定を変更するには、**Back to Last Step** をクリックします。

このプロセス中は、ローリングのために追加リソースがいくつか必要になります。これらのリソースは使用後に解放されます。

</Admonition>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする以下の例のようになります。

次の `POST` リクエストはリクエスト本文を受け取り、クラスターを再開します。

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

上記のコマンドで、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストの認証に使用されます。データプレーン接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 再開するクラスターの ID です。

詳細は、[クラスターの再開](/reference/restful/resume-cluster-v2) を参照してください。

</TabItem>

</Tabs>

再開操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/byoc/job-center) ページで確認できます。


## グローバルクラスターに変換する\{#convert-to-a-global-cluster}

既存のクラスターを [グローバルクラスター](./global-cluster-explained) に変換する必要がある場合は、以下の手順に従ってください。

<Admonition type="info" title="Note">

- すでに Milvus 3.0.x を実行している Dedicated クラスターのグローバルクラスターへの変換は、組織がアクセス権を持っている場合に利用できます。組織にアクセス権がない場合、コンソールには、Milvus 3.0 以降のグローバルクラスターへの変換が利用できないことが表示されます。

- グローバルクラスターではスナップショットを利用できません。Dedicated クラスターをグローバルクラスターに変換すると、変換前に作成したスナップショットはすべて利用できなくなります。

</Admonition>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. 対象クラスターの **クラスター詳細** ページに移動します。

1. **Actions** をクリックします。

1. **グローバルクラスターに変換** を選択します。

1. グローバルクラスター名とそのセカンダリクラスターを設定します。現在のクラスターがプライマリクラスターになります。

1. **Create** をクリックします。

</Procedures>

## 削除\{#drop}

クラスターが不要になったら削除できます。クラスターは、Web コンソールまたはプログラムから削除できます。



<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9trwi5n0txr11m7otr902sk" title=""  />

<Procedures>

1. 対象クラスターの **クラスター詳細** ページに移動します。

1. **Actions** をクリックします。

1. **Drop** を選択します。

1. 確認のためクラスター名を入力し、**Drop** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは、認証に使用する API キーを `{API_KEY}` とする以下の例のようになります。

次の `DELETE` リクエストはリクエスト本文を受け取り、クラスターを削除します。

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

上記のコマンドで、

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。API キーは Platform API（Control Plane）リクエストの認証に使用されます。データプレーン接続には、代わりにクラスター認証情報（`username:password`）を使用してください。

- `{CLUSTER_ID}`: 削除する Dedicated クラスターの ID です。

詳細は、[クラスターの削除](/reference/restful/drop-cluster-v2) を参照してください。

</TabItem>

</Tabs>
