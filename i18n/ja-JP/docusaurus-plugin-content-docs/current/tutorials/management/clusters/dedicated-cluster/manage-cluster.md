---
title: "クラスターの管理 | Cloud"
slug: /manage-cluster
sidebar_label: "クラスターの管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、クラスターのライフサイクルについて説明し、目標を達成するために Zilliz Cloud コンソールを最大限に活用できるようにします。 | Cloud"
type: origin
token: PharwAysCiBzvgkuqqecmNzunQf
sidebar_position: 3
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# クラスターの管理

このガイドでは、クラスターのライフサイクルについて説明し、目標を達成するために Zilliz Cloud コンソールを最大限に活用できるようにします。

Dedicated クラスターでは、以下の操作を実行できます。

## 名前の変更\{#rename}

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックし、**Rename** を選択します。

    ![XR4QbJtm1o1My7xPp5ecuwnonAf](https://zdoc-images.s3.us-west-2.amazonaws.com/xr4qbjtm1o1my7xpp5ecuwnonaf.png "XR4QbJtm1o1My7xPp5ecuwnonAf")

1. クラスターの新しい名前を入力し、**Save** をクリックします。

    ![KmiAbYLuRonF7jxvYfsczx2cns8](https://zdoc-images.s3.us-west-2.amazonaws.com/kmiabyluronf7jxvyfsczx2cns8.png "KmiAbYLuRonF7jxvYfsczx2cns8")

</Procedures>

## 説明の編集\{#edit-description}

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. クラスターの説明にカーソルを合わせ、**Edit** **description** アイコンをクリックします。

    ![VVDNbEWIcoEiWrxUtYbcfy5snRg](https://zdoc-images.s3.us-west-2.amazonaws.com/vvdnbewicoeiwrxutybcfy5snrg.png "VVDNbEWIcoEiWrxUtYbcfy5snRg")

1. クラスターの新しい説明を入力し、**Save** をクリックします。

    ![ZfXqb3NGOoEm1gxmJGkcAxU2nke](https://zdoc-images.s3.us-west-2.amazonaws.com/zfxqb3ngooem1gxmjgkcaxu2nke.png "ZfXqb3NGOoEm1gxmJGkcAxU2nke")

</Procedures>

## 一時停止\{#suspend}

実行中の Dedicated クラスターでは、CU とストレージの両方に対して課金されます。コストを削減するには、クラスターの一時停止を検討してください。Dedicated クラスターが一時停止されている間は、ストレージ料金のみが適用されます。

一時停止中は、クラスターに対して他の操作を実行できない点に注意してください。

クラスターは、Web コンソールまたはプログラムから一時停止できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tqgxt30snl11m7twwj7xia" title=""  />

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Suspend** を選択します。

1. 確認のためにクラスター名を入力し、**Suspend** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは以下の例のようになります。`{API_KEY}` は認証に使用する API キーです。

以下の `POST` リクエストはリクエストボディを受け取り、Dedicated クラスターを一時停止します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身のものに置き換えてください。

- `{CLUSTER_ID}`: 一時停止する Dedicated クラスターの ID です。

詳細については、[Suspend クラスター](/reference/restful/suspend-cluster-v2) を参照してください。

</TabItem>

</Tabs>

一時停止操作が成功すると、ジョブレコードが生成されます。進行状況は [Jobs](./job-center) ページで確認できます。

## 再開\{#resume}

**一時停止中の Dedicated クラスター**は、必要に応じて手動で再開できます。

再開中は、クラスターに対して他の操作を実行できない点に注意してください。

クラスターは、Web コンソールまたはプログラムから再開できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tr2hze0t1j11m7ijth1pr5" title=""  />

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Resume** を選択します。

1. 確認のためにクラスター名を入力し、**Resume** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは以下の例のようになります。`{API_KEY}` は認証に使用する API キーです。

以下の `POST` リクエストはリクエストボディを受け取り、クラスターを再開します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身のものに置き換えてください。

- `{CLUSTER_ID}`: 再開するクラスターの ID です。

詳細については、[Resume クラスター](/reference/restful/resume-cluster-v2) を参照してください。

</TabItem>

</Tabs>

再開操作が成功すると、ジョブレコードが生成されます。進行状況は [Jobs](./job-center) ページで確認できます。

## プレビュー機能向けにクラスターをアップグレード\{#upgrade-cluster-for-preview-features}

<NextChannel action="exclude">

最新のプレビュー機能を試すには、Dedicated クラスターの互換性のある Milvus バージョンをアップグレードする必要があります。

</NextChannel>

<NextChannel action="include">

既存の Dedicated クラスターで最新のパブリックプレビュー機能を試すには、以下のデモに従って、クラスターの互換性のある Milvus バージョンをアップグレードしてください。

新しい Dedicated クラスターを作成する場合は、作成時にパブリックプレビューの Milvus バージョンを選択できるため、後からアップグレードする必要はありません。詳細については、[クラスターの作成](/docs/create-cluster) を参照してください。

<Admonition type="info" title="Notes">

- パブリックプレビュー機能は、評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される場合があります。

- クラスターを以前の Milvus バージョンにダウングレードすることはできません。

- アップグレードする前に、SDK のバージョンを確認し、必要に応じて更新してください。互換性のある SDK バージョンについては、[SDK の互換性](/docs/install-sdks#sdk-compatibility) を参照してください。

</Admonition>

</NextChannel>

![upgrade-to-preview-version](https://zdoc-images.s3.us-west-2.amazonaws.com/upgrade-to-preview-version.png "upgrade-to-preview-version")

<Procedures>

1. 対象のクラスターの **クラスター Details** タブに移動します。

1. **Try Preview Features** をクリックします。

1. クラスター名を入力し、利用規約に同意します。

1. **Upgrade** をクリックします。

</Procedures>

## グローバルクラスターへの変換\{#convert-to-a-global-cluster}

既存のクラスターを [グローバルクラスター](./global-cluster-explained) に変換する必要がある場合は、以下の手順に従ってください。

<NextChannel action="exclude">

<Admonition type="info" title="Note">

グローバルクラスターは Milvus 2.6.x とのみ互換性があります。Milvus 3.0.x と互換性のある通常のクラスターをグローバルクラスターに変換することはできません。

</Admonition>

</NextChannel>

<NextChannel action="include">

<Admonition type="info" title="Note">

グローバルクラスターは Milvus 3.0.x と互換性があります。

</Admonition>

</NextChannel>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Convert to Global クラスター** を選択します。

1. グローバルクラスターの名前とそのセカンダリクラスターを設定します。現在のクラスターがプライマリクラスターになります。

1. **Create** をクリックします。

</Procedures>

## 削除\{#drop}

クラスターが不要になった場合は、削除できます。クラスターは、Web コンソールまたはプログラムから削除できます。

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9trwi5n0txr11m7otr902sk" title=""  />

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Actions** をクリックします。

1. **Drop** を選択します。

1. 確認のためにクラスター名を入力し、**Drop** をクリックします。

</Procedures>

</TabItem>

<TabItem value="Bash">

リクエストは以下の例のようになります。`{API_KEY}` は認証に使用する API キーです。

以下の `DELETE` リクエストはリクエストボディを受け取り、クラスターを削除します。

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身のものに置き換えてください。

- `{CLUSTER_ID}`: 削除する Dedicated クラスターの ID です。

詳細については、[Drop クラスター](/reference/restful/drop-cluster-v2) を参照してください。

</TabItem>

</Tabs>
