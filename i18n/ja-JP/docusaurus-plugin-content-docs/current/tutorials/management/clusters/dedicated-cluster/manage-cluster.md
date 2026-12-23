---
title: "クラスターの管理 | Cloud"
slug: /manage-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud コンソールを最大限に活用して目標を達成できるよう、クラスターのライフサイクルについて説明します。 | Cloud"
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

このガイドでは、Zilliz Cloud コンソールを最大限に活用して目標を達成できるよう、クラスターのライフサイクルについて説明します。

Dedicated クラスターでは、次の操作を実行できます。

## 名前の変更\{#rename}

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックし、**Rename** を選択します。

    ![XR4QbJtm1o1My7xPp5ecuwnonAf](https://zdoc-images.s3.us-west-2.amazonaws.com/xr4qbjtm1o1my7xpp5ecuwnonaf.png "XR4QbJtm1o1My7xPp5ecuwnonAf")

1. クラスターの新しい名前を入力し、**Save** をクリックします。

    ![KmiAbYLuRonF7jxvYfsczx2cns8](https://zdoc-images.s3.us-west-2.amazonaws.com/kmiabyluronf7jxvyfsczx2cns8.png "KmiAbYLuRonF7jxvYfsczx2cns8")

</Procedures>

## 説明の編集\{#edit-description}

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. クラスターの説明にポインターを合わせ、**Edit** **description** アイコンをクリックします。

    ![VVDNbEWIcoEiWrxUtYbcfy5snRg](https://zdoc-images.s3.us-west-2.amazonaws.com/vvdnbewicoeiwrxutybcfy5snrg.png "VVDNbEWIcoEiWrxUtYbcfy5snRg")

1. クラスターの新しい説明を入力し、**Save** をクリックします。

    ![ZfXqb3NGOoEm1gxmJGkcAxU2nke](https://zdoc-images.s3.us-west-2.amazonaws.com/zfxqb3ngooem1gxmjgkcaxu2nke.png "ZfXqb3NGOoEm1gxmJGkcAxU2nke")

</Procedures>

## 一時停止\{#suspend}


実行中の Dedicated クラスターでは、CU とストレージの両方に対して料金が発生します。コストを削減するには、クラスターの一時停止を検討してください。Dedicated クラスターを一時停止すると、ストレージ料金のみが発生します。

一時停止中は、クラスターに対して他の操作を実行できない点に注意してください。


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

リクエストは次の例のようになります。ここで、`{API_KEY}` は認証に使用する API キーです。

次の `POST` リクエストは、リクエスト本文を受け取り、Dedicated クラスターを一時停止します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。

- `{CLUSTER_ID}`: 一時停止する Dedicated クラスターの ID です。

詳細については、[Suspend クラスター](/reference/restful/suspend-cluster-v2) を参照してください。

</TabItem>

</Tabs>

一時停止操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/job-center) ページで確認できます。



## 再開\{#resume}


**一時停止中の Dedicated クラスター**は、必要に応じて手動で再開できます。


再開中は、クラスターに対して他の操作を実行できない点に注意してください。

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

</TabItem>

<TabItem value="Bash">

リクエストは次の例のようになります。ここで、`{API_KEY}` は認証に使用する API キーです。

次の `POST` リクエストは、リクエスト本文を受け取り、クラスターを再開します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。

- `{CLUSTER_ID}`: 再開するクラスターの ID です。

詳細については、[Resume クラスター](/reference/restful/resume-cluster-v2) を参照してください。

</TabItem>

</Tabs>

再開操作が成功すると、ジョブレコードが生成されます。進捗は [ジョブ](/docs/job-center) ページで確認できます。

## クラスターを互換性のある Milvus バージョンにアップグレード\{#upgrade-cluster-for-preview-features}

既存の Dedicated クラスターまたはグローバルクラスターを、最新の Milvus バージョンを搭載したクラスターにアップグレードするには、以下のデモに従ってください。現在、コンソールではこの操作に **Try Preview Features** というラベルが付けられています。

新しい Dedicated クラスターを作成する場合、対象となるクラスターでは Milvus 3.0 がデフォルトで選択されるため、後からアップグレードする必要はありません。詳細については、[クラスターの作成](/docs/create-cluster) を参照してください。

<Admonition type="info" title="Notes">

- クラスターを以前の Milvus バージョンにダウングレードすることはできません。

- アップグレードする前に、SDK のバージョンを確認し、必要に応じて更新してください。互換性のある SDK バージョンについては、[SDK の互換性](/docs/install-sdks#sdk-compatibility) を参照してください。

- 既存のグローバルクラスターを Milvus 2.6.x から Milvus 3.0.x にアップグレードできます。

- CMEK が有効なクラスターは、まだ Milvus v3.0.x との互換性を持つようにアップグレードできません。Zilliz Cloud は自動アップグレード中にそのようなクラスターをスキップし、手動でアップグレードしようとするとエラーが返されます。

</Admonition>

![プレビューバージョンへのアップグレード](https://zdoc-images.s3.us-west-2.amazonaws.com/upgrade-to-preview-version.png "upgrade-to-preview-version")

<Procedures>

1. 対象クラスターの **クラスター Details** タブに移動します。

1. **Try Preview Features** をクリックします。

1. クラスター名を入力し、利用規約に同意します。

1. **Upgrade** をクリックします。

</Procedures>



## グローバルクラスターへの変換\{#convert-to-a-global-cluster}

既存のクラスターを [グローバルクラスター](./global-cluster-explained) に変換する必要がある場合は、以下の手順に従ってください。

<Admonition type="info" title="Note">

- すでに Milvus 3.0.x を実行している Dedicated クラスターのグローバルクラスターへの変換は、組織にアクセス権がある場合に利用できます。組織にアクセス権がない場合、コンソールには Milvus 3.0 以降のグローバルクラスターへの変換は利用できないことが表示されます。

- グローバルクラスターではスナップショットを利用できません。Dedicated クラスターをグローバルクラスターに変換すると、変換前に作成されたスナップショットはすべて利用できなくなります。

</Admonition>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Convert to Global クラスター** を選択します。

1. グローバルクラスターの名前とセカンダリクラスターを設定します。現在のクラスターがプライマリクラスターになります。

1. **Create** をクリックします。

</Procedures>

## 削除\{#drop}

クラスターが不要になったら、削除できます。クラスターは、Web コンソールまたはプログラムから削除できます。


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

リクエストは次の例のようになります。ここで、`{API_KEY}` は認証に使用する API キーです。

次の `DELETE` リクエストは、リクエスト本文を受け取り、クラスターを削除します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値をご自身の値に置き換えてください。

- `{CLUSTER_ID}`: 削除する Dedicated クラスターの ID です。

詳細については、[Drop Cluster](/reference/restful/drop-cluster-v2) を参照してください。

</TabItem>

</Tabs>

