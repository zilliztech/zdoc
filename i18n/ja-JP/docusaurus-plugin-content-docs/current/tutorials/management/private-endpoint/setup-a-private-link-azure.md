---
title: "Private Link（Azure）を設定する | Cloud"
slug: /setup-a-private-link-azure
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、異なる Microsoft Azure VPC でホストされているサービスに対して、Zilliz Cloud クラスターからプライベートリンクを設定する手順を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-setup-a-private-link-azure
sidebar_label: "Private Link（Azure）を設定する"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/setup-a-private-link-azure/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Private Link（Azure）を設定する

このガイドでは、異なる Microsoft Azure VPC でホストされているサービスに対して、Zilliz Cloud クラスターからプライベートリンクを設定する手順を説明します。

プライベートリンクはプロジェクトレベルで設定され、このプロジェクト内の同じクラウドプロバイダーおよびリージョンにデプロイされているすべての **Dedicated** ベクトルデータベースと **Lake-Search** クラスターに対して有効です。

<Admonition type="info" title="Note">

プロジェクトごとに最大 10 個のプライベートエンドポイントを作成できます。

</Admonition>

Zilliz Cloud はプライベートエンドポイントの作成および使用に対して課金しません。ただし、Zilliz Cloud へのアクセスのために作成する各エンドポイントについては、クラウドプロバイダーから[課金される場合があります](https://aws.amazon.com/privatelink/pricing/)。

## 事前準備\{#before-you-start}

以下の条件を満たしていることを確認してください。

- このガイドで作成するプライベートエンドポイントはグローバルにアクセス可能である点に注意してください。対象の Zilliz Cloud クラスターとは異なるリージョンにあるサービスからでも、そのクラスターに接続できます。

## プライベートエンドポイントを作成する\{#create-private-endpoint}

Zilliz Cloud では、直感的な Web コンソールからプライベートエンドポイントを追加できます。対象のプロジェクトに移動し、左側のナビゲーションで **Network > Private Endpoint** をクリックします。**+ Private Endpoint** をクリックします。

![PYylbfopjoFkiZxFlbucIFHkn8g](https://zdoc-images.s3.us-west-2.amazonaws.com/pyylbfopjofkizxflbucifhkn8g.png "PYylbfopjoFkiZxFlbucIFHkn8g")

### ステップ 1: クラウドプロバイダーとリージョンを選択する\{#step-1-select-a-cloud-provider-and-region}

Azure リージョンにデプロイされたクラスター用のプライベートエンドポイントを作成するには、**Cloud Provider** ドロップダウンリストから **Azure** を選択します。**Region** では、プライベートにアクセスするクラスターが配置されているリージョンを選択します。**Next** をクリックします。

利用可能なクラウドプロバイダーとリージョンの詳細については、[Cloud Providers & Regions](./cloud-providers-and-regions) を参照してください。

![CguAbg90loxAJ4x0cl6c58rqnvO](https://zdoc-images.s3.us-west-2.amazonaws.com/cguabg90loxaj4x0cl6c58rqnvo.png "CguAbg90loxAJ4x0cl6c58rqnvO")

### ステップ 2: エンドポイントサービスを確立する\{#step-2-establish-an-endpoint-service}

![Z54SboHLyoKB1QxAG4Dcw7bEnOh](https://zdoc-images.s3.us-west-2.amazonaws.com/z54sbohlyokb1qxag4dcw7benoh.png "Z54SboHLyoKB1QxAG4Dcw7bEnOh")

[Microsoft Azure Subscription page](https://portal.azure.com/#view/Microsoft_Azure_Billing/SubscriptionsBladeV1) からコピーしたサブスクリプション ID を入力します。以下に例を示します。

![KmCYbkbpDoJHAkxDzN9cV1LOnng](https://zdoc-images.s3.us-west-2.amazonaws.com/kmcybkbpdojhakxdzn9cv1lonng.png "KmCYbkbpDoJHAkxDzN9cV1LOnng")

### ステップ 3: エンドポイントを作成する\{#step-3-create-an-endpoint}

このステップは、クラウドプロバイダーのコンソールで完了する必要があります。

<Procedures>

1. [Private Link Center](https://portal.azure.com/#view/Microsoft_Azure_Network/PrivateLinkCenterBlade/~/privateendpoints) に移動し、**+ Create** をクリックします。

    ![TQB9bT5KKojscoxcOZbcZ4Q6nNf](https://zdoc-images.s3.us-west-2.amazonaws.com/tqb9bt5kkojscoxcozbcz4q6nnf.png "TQB9bT5KKojscoxcOZbcZ4Q6nNf")

1. 作成するプライベートエンドポイントの基本情報を入力します。

    ![ECcPbN4Kaog5bdxyed3cyP3HnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/eccpbn4kaog5bdxyed3cyp3hnhe.png "ECcPbN4Kaog5bdxyed3cyP3HnHe")

1. **Next: Resource >** をクリックし、**Connect to an Azure resource by resource ID or alias** を選択します。次に、Zilliz Cloud コンソールからコピーした値を **Resource ID or alias** に貼り付けます。

    ![TDJVb0pkWoxVPIxCThvct9Hpnae](https://zdoc-images.s3.us-west-2.amazonaws.com/tdjvb0pkwoxvpixcthvct9hpnae.png "TDJVb0pkWoxVPIxCThvct9Hpnae")

1. **Virtual network** と **Subnet** で適切な値を選択し、このタブのその他の設定はデフォルトのままにします。

    ![SNdZbzo0EoP7PYxg1z4clUijnQg](https://zdoc-images.s3.us-west-2.amazonaws.com/sndzbzo0eop7pyxg1z4cluijnqg.png "SNdZbzo0EoP7PYxg1z4clUijnQg")

1. **Review + create** タブに到達するまで **Next** をクリックします。検証に合格したら、**Create** をクリックしてプライベートエンドポイントを作成します。

    ![FJ95b4S4voMavqxFWEac3JdinAc](https://zdoc-images.s3.us-west-2.amazonaws.com/fj95b4s4vomavqxfweac3jdinac.png "FJ95b4S4voMavqxFWEac3JdinAc")

1. デプロイが成功すると、次のように表示されます。

    ![QNHubedZWoJFe7xkX5ac5TOInzg](https://zdoc-images.s3.us-west-2.amazonaws.com/qnhubedzwojfe7xkx5ac5toinzg.png "QNHubedZWoJFe7xkX5ac5TOInzg")

1. **Go to resource** をクリックし、作成したプライベートエンドポイントの概要ページを確認します。

1. **Overview** ページの右上隅にある **JSON View** をクリックします。**Connection Status** が **Pending** と表示されている点に注意してください。

    ![YYrobZKr4oFJJ8xNRYicL2PZnde](https://zdoc-images.s3.us-west-2.amazonaws.com/yyrobzkr4ofjj8xnryicl2pznde.png "YYrobZKr4oFJJ8xNRYicL2PZnde")

    **Resource JSON** パネルで、`name` と `properties.resourceGuid` の値をコピーします。エンドポイント ID は、これら 2 つの値をピリオド（`.`）で結合した値です。

    ![Vm7pbEGggo2tx6xirE3c9ZyRnSg](https://zdoc-images.s3.us-west-2.amazonaws.com/vm7pbegggo2tx6xire3c9zyrnsg.png "Vm7pbEGggo2tx6xirE3c9ZyRnSg")

    たとえば、キー `name` の値は `zilliz`、キー `properties.resourceGuid` の値は `d73e9b55-7b9c-4f8d-8f0a-40e737f1ccbf` です。プライベートエンドポイント ID は `zilliz.d73e9b55-7b9c-4f8d-8f0a-40e737f1ccbf` になります。

</Procedures>

### ステップ 4: エンドポイントを承認する\{#step-4-authorize-your-endpoint}

Azure コンソールから取得したエンドポイント ID を、Zilliz Cloud の **Endpoint ID** ボックスに貼り付け、**Create** をクリックします。

## プライベートリンクを取得する\{#obtain-a-private-link}

送信した上記の属性が検証および承認されると、Zilliz Cloud はこのエンドポイントにプライベートリンクを割り当てます。この処理には約 5 分かかります。

プライベートリンクの準備が完了すると、Zilliz Cloud の **Private Link** ページで確認できます。

## DNS を設定する\{#set-up-dns}

Zilliz Cloud によって割り当てられたプライベートリンクを介してクラスターにアクセスするには、DNS を設定する必要があります。

### ステップ 1: Azure portal でプライベート DNS ゾーンを作成する\{#step-1-create-a-private-dns-zone-on-the-azure-portal}

<Procedures>

1. 作成したプライベートエンドポイントの **Overview** ページで、**Settings** > **DNS configuration** を選択し、プライベートエンドポイントとともに作成されたネットワークインターフェースの **IP address** をコピーします。

    ![GC9jbsUp2oXgCZxkojbcrmJanJb](https://zdoc-images.s3.us-west-2.amazonaws.com/gc9jbsup2oxgczxkojbcrmjanjb.png "GC9jbsUp2oXgCZxkojbcrmJanJb")

    上のスクリーンショットに示されている値の例は **10.0.0.4.** です。

1. [Create a Private DNS zone](https://portal.azure.com/#view/HubsExtension/BrowseResource/resourceType/Microsoft.Network%2FprivateDnsZones) に移動し、**+ Create** をクリックして処理を開始します。

1. **Basics** タブで、上で使用したサブスクリプションとリソースグループを選択し、Zilliz Cloud コンソールからコピーした Private Link URI を **Instance details** > **Name** に貼り付けます。次に **Review create** をクリックします。

    ![QweWbLRSioY9Cix8nMUc0Q75n1e](https://zdoc-images.s3.us-west-2.amazonaws.com/qwewblrsioy9cix8nmuc0q75n1e.png "QweWbLRSioY9Cix8nMUc0Q75n1e")

1. 検証に合格したら、Create をクリックして処理を開始します。

    ![LsmabNzrwoz9lvxJpKac2gEdnGG](https://zdoc-images.s3.us-west-2.amazonaws.com/lsmabnzrwoz9lvxjpkac2gedngg.png "LsmabNzrwoz9lvxJpKac2gEdnGG")

1. デプロイが成功すると、次のように表示されます。

    ![LGB3bC80FoQnXIxx527cVkTMnAe](https://zdoc-images.s3.us-west-2.amazonaws.com/lgb3bc80foqnxixx527cvktmnae.png "LGB3bC80FoQnXIxx527cVkTMnAe")

1. **Go to resource** をクリックして、作成したプライベート DNS ゾーンの **Overview** ページを表示します。

    ![M401b0RiNoauaHxbBH6crLXlnXc](https://zdoc-images.s3.us-west-2.amazonaws.com/m401b0rinoauahxbbh6crlxlnxc.png "M401b0RiNoauaHxbBH6crLXlnXc")

</Procedures>

### ステップ 2: プライベート DNS ゾーンを仮想ネットワークにリンクする\{#step-2-link-the-private-dns-zone-to-your-virtual-network}

<Procedures>

1. 作成したプライベート DNS ゾーンの Overview ページで、左側のナビゲーションペインから **Settings** > **DNS Management** を選択します。

1. **+ Add** をクリックします。**Add virtual network link** ダイアログボックスで、**Link name** を入力し、上で使用した **Subscription** と **Virtual network** を選択します。**Configuration** セクションでは、**Enable auto registration** も選択します。

    ![KQZ2bvbbUodBlAxV98ccbrwxnWg](https://zdoc-images.s3.us-west-2.amazonaws.com/kqz2bvbbuodblaxv98ccbrwxnwg.png "KQZ2bvbbUodBlAxV98ccbrwxnWg")

    すべてが想定どおりに設定されたら、**OK** をクリックして続行します。作成した仮想ネットワークリンクのリンクステータスは、デプロイが成功すると **Completed** に変わります。

    ![R84pbAxcKo24pDxQvlKcyxV7n4b](https://zdoc-images.s3.us-west-2.amazonaws.com/r84pbaxcko24pdxqvlkcyxv7n4b.png "R84pbAxcKo24pDxQvlKcyxV7n4b")

1. 左側のナビゲーションペインで **Overview** をクリックし、プライベート DNS ゾーンの **Overview** ページに戻ります。

    ![S4bTb3ICwoWnlgxqSFrcYwEInvh](https://zdoc-images.s3.us-west-2.amazonaws.com/s4btb3icwownlgxqsfrcyweinvh.png "S4bTb3ICwoWnlgxqSFrcYwEInvh")

1. **+ Record set** をクリックします。**Add record set** ダイアログボックスで、**Name** にクラスター ID の末尾へ `-privatelink` を付けた値を入力し、**Type** で **A - Address record** を選択し、**TTL** を **10 Minutes** に設定します。一覧に表示された IP アドレスが、控えておいたものであることを確認します。

    ![DtFQb18jloG9JDxYg0AcSlRsn75](https://zdoc-images.s3.us-west-2.amazonaws.com/dtfqb18jlog9jdxyg0acslrsn75.png "DtFQb18jloG9JDxYg0AcSlRsn75")

    **OK** をクリックしてレコードセットを保存します。

    ![YWSZbd4qEoAW64xf9gHcamC8nyd](https://zdoc-images.s3.us-west-2.amazonaws.com/ywszbd4qeoaw64xf9ghcamc8nyd.png "YWSZbd4qEoAW64xf9gHcamC8nyd")

1. Azure portal で作成したプライベートエンドポイントの Overview ページに戻ると、プライベートエンドポイントの **Connection Status** が **Pending** から **Approved** に変わっていることがわかります。

    ![CqAEbOjDUogQGdxl3gjclaPAn1e](https://zdoc-images.s3.us-west-2.amazonaws.com/cqaebojduogqgdxl3gjclapan1e.png "CqAEbOjDUogQGdxl3gjclaPAn1e")

    これで、Azure 仮想ネットワーク内のリソースから Zilliz Cloud クラスターにプライベートにアクセスできるようになります。

</Procedures>

## クラスターへのインターネットアクセスを管理する\{#manage-internet-access-to-your-clusters}

プライベートエンドポイントを構成した後、プロジェクトへのインターネットアクセスを制限するために、クラスターのパブリックエンドポイントを無効にすることを選択できます。パブリックエンドポイントを無効にすると、ユーザーはプライベートリンクを使用してのみクラスターに接続できるようになります。

パブリックエンドポイントを無効にするには、次の手順を実行します。

<Procedures>

1. 対象クラスターの **クラスター Details** ページに移動します。

1. **Connection** セクションに移動します。

1. クラスターのパブリックエンドポイントの横にある設定アイコンをクリックします。

1. 情報を読み、**Disable Public Endpoint** ダイアログボックスで **Disable** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- プライベートエンドポイントは [data plane](/reference/restful/data-plane-v2) アクセスにのみ影響します。[Control plane](/reference/restful/control-plane-v2) には引き続きパブリックインターネット経由でアクセスできます。

- パブリックエンドポイントを再度有効にした後、パブリックエンドポイントにアクセスできるようになるまで、ローカル DNS キャッシュが期限切れになるのを待つ必要がある場合があります。

</Admonition>

![パブリックエンドポイントの無効化](https://zdoc-images.s3.us-west-2.amazonaws.com/disablepublicendpoint.png "disable_public_endpoint")

## FAQ\{#faq}

### 既存のクラスターに対してプライベートエンドポイントを作成できますか？\{#can-i-create-a-private-endpoint-for-an-existing-cluster}

はい。プライベートエンドポイントを作成すると、同じリージョンおよびプロジェクトに存在する既存および今後作成されるすべての Dedicated（Enterprise）クラスターに対して有効になります。必要な作業は、クラスターごとに異なる DNS レコードを追加することだけです。
