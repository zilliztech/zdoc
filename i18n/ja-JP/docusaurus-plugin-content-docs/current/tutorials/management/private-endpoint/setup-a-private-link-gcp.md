---
title: "Private Service Connect（GCP）を設定する | Cloud"
slug: /setup-a-private-link-gcp
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、Zilliz Cloud クラスターから異なる GCP VPC でホストされているサービスへのプライベートリンクを設定する手順について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-setup-a-private-link-gcp
sidebar_label: "Private Service Connect（GCP）を設定する"
sidebar_position: 45
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/setup-a-private-link-gcp/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Private Service Connect（GCP）を設定する

このガイドでは、Zilliz Cloud クラスターから異なる GCP VPC でホストされているサービスへのプライベートリンクを設定する手順について説明します。

プライベートリンクはプロジェクトレベルで設定され、このプロジェクト内の同じクラウドプロバイダーとリージョンにデプロイされているすべての **Dedicated** ベクトルデータベースと **Lake-Search** クラスターに適用されます。

<Admonition type="info" title="Note">

1 プロジェクトあたり最大 10 個のプライベートエンドポイントを作成できます。

</Admonition>

Zilliz Cloud では、プライベートエンドポイントの作成と使用に対して料金は発生しません。ただし、クラウドプロバイダーは、Zilliz Cloud にアクセスするために作成する各エンドポイントについて[料金を請求する場合](https://aws.amazon.com/privatelink/pricing/)があります。

## 事前準備\{#before-you-start}

次の条件を満たしていることを確認してください。

- サービスと Zilliz Cloud クラスターが異なるリージョンにあり、Private Service Connect エンドポイントを介してサービスからクラスターにアクセスする場合は、エンドポイントの作成時にそのエンドポイントのグローバルアクセスを有効にする必要があること。

## プライベートエンドポイントを作成する\{#create-private-endpoint}

Zilliz Cloud では、プライベートエンドポイントを追加できる直感的な Web コンソールを提供しています。対象のプロジェクトに移動し、左側のナビゲーションで **Network > Private Endpoint** をクリックします。**+ Private Endpoint** をクリックします。

![Yz5Cb5PMooxAIExRkEvcoBr9noc](https://zdoc-images.s3.us-west-2.amazonaws.com/yz5cb5pmooxaiexrkevcobr9noc.png "Yz5Cb5PMooxAIExRkEvcoBr9noc")

### クラウドプロバイダーとリージョンを選択する\{#select-a-cloud-provider-and-region}

GCP リージョンにデプロイされたクラスターのプライベートエンドポイントを作成するには、**Cloud Provider** ドロップダウンリストから **GCP** を選択します。**Region** で、プライベートにアクセスする対象のクラスターが配置されているリージョンを選択します。**Next** をクリックします。

利用可能なクラウドプロバイダーとリージョンの詳細については、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。

![F8jBbJcdnoqMBBxMQZZcJfvKnny](https://zdoc-images.s3.us-west-2.amazonaws.com/f8jbbjcdnoqmbbxmqzzcjfvknny.png "F8jBbJcdnoqMBBxMQZZcJfvKnny")

### エンドポイントを作成する\{#create-an-endpoint}

Google Cloud ダッシュボード（**via UI Console**）または gCloud CLI（**via CLI**）のいずれかでエンドポイントを作成できます。以下の手順を実行する前に、VPC をすでに作成し、Zilliz Cloud に接続する必要があるサービスをその VPC 内で実行していることを確認してください。

#### UI コンソールを使用する\{#via-ui-console}

![CicmbETm0oALKkxGh3Xc2wz0nVa](https://zdoc-images.s3.us-west-2.amazonaws.com/cicmbetm0oalkkxgh3xc2wz0nva.png "CicmbETm0oALKkxGh3Xc2wz0nVa")

Zilliz Cloud コンソールで **Copy and Go** をクリックして GCP の Private Service Connect リストを開き、以下の手順に従ってエンドポイントを作成します。

<Procedures>

1. 開いた [Private Service Connect](https://console.cloud.google.com/net-services/psc) ページで、**+ Connect endpoint** をクリックします。

1. **Target** で **Published service** を選択します。

1. **Target Service** には、Zilliz Cloud コンソールからコピーしたものを貼り付けます。

1. **Endpoint name** に、エンドポイントに使用する名前を入力します。

1. エンドポイントの **Network** を選択します。Zilliz Cloud クラスターに接続する必要があるサービスは、指定した VPC 内で実行されている必要があります。

1. エンドポイントの **Subnetwork** を選択します。

1. エンドポイントの **IP address** を選択するか、新規に作成します。

1. サービスと対象の Zilliz Cloud クラスターが異なるリージョンにあり、Private Service Connect エンドポイントを介してサービスからクラスターにアクセスする場合は、エンドポイントの **Enable global access** を選択します。

1. ドロップダウンリストから **Namespace** を選択するか、新しい名前空間を作成します。

1. **Add endpoint** をクリックします。

1. エンドポイント名をコピーし、Zilliz Cloud コンソールに戻ります。

</Procedures>

#### CLI 経由\{#via-cli}

![OurbbN4HdodjSNx9ph2cWTwWnIc](https://zdoc-images.s3.us-west-2.amazonaws.com/ourbbn4hdodjsnx9ph2cwtwwnic.png "OurbbN4HdodjSNx9ph2cWTwWnIc")

<Procedures>

1. **Via CLI** タブに切り替えます。

1. **Project ID** を入力します。

    Google Cloud プロジェクト ID を取得するには、次の手順を実行します。

    1. [Google Cloud Dashboard](https://console.cloud.google.com/home/dashboard) を開きます。

    1. 目的のプロジェクト ID を見つけ、その ID をコピーします。

    1. この ID を Zilliz Cloud の Google Cloud Project ID に入力します。

1. **VPC Name** を入力します。

    VPC エンドポイントを作成する前に、GCP コンソールに VPC が必要です。VPC を表示するには、次の手順を実行します。

    1. [Google Cloud VPC Dashboard](https://console.cloud.google.com/networking/networks/list) を開きます。

    1. ナビゲーションペインで **VPC networks** を選択します。

    1. 目的の VPC を見つけ、その名前をコピーします。

    1. この名前を Zilliz Cloud の **VPC Name** に入力します。

    VPC ネットワークを作成するには、[VPC ネットワークの作成と管理](https://cloud.google.com/vpc/docs/create-modify-vpc-networks) を参照してください。

1. **Subnet Name** を入力します。

    サブネットは VPC の区分です。作成するプライベートリンクと同じリージョンに存在するサブネットが必要です。サブネットを表示するには、次の手順を実行します。

    1. [VPC ネットワークリスト](https://console.cloud.google.com/networking/networks/list) を開きます。

    1. ナビゲーションペインで **VPC networks** を選択します。

    1. 目的の VPC の名前をクリックします。

    1. 目的のサブネットを見つけ、その名前をコピーします。

    1. この名前を Zilliz Cloud の **Subnet Name** に入力します。

1. **Private Service Connect Endpoint Prefix** を入力します。

    利便性のため、**Private Service Connect Endpoint prefix** にエンドポイントプレフィックスを設定する必要があります。これにより、作成するすべての転送ルールにこのプレフィックスが付きます。

1. コードブロックのコピーアイコンをクリックし、Google Cloud コンソールに移動します。

    上部のナビゲーションで Google Cloud Cloud Shell を起動します。Zilliz Cloud からコピーした CLI コマンドを Cloud Shell で実行します。

    ![vpc_networks_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/vpcnetworksgcp.png "vpc_networks_gcp")

    エンドポイントが作成されたら、[Google Cloud Private Service Connect ページ](https://console.cloud.google.com/net-services/psc/list/consumers) に移動し、作成したエンドポイントの名前をコピーします。

</Procedures>

### エンドポイントを承認する\{#authorize-your-endpoint}

Google Cloud コンソールから取得したエンドポイント ID とプロジェクト ID を、Zilliz Cloud の **Endpoint ID** ボックスと **Project ID** ボックスにそれぞれ貼り付けます。**Create** をクリックします。

![VOy4blyfmoi7RLxO0GWcXmzDnFe](https://zdoc-images.s3.us-west-2.amazonaws.com/voy4blyfmoi7rlxo0gwcxmzdnfe.png "VOy4blyfmoi7RLxO0GWcXmzDnFe")

## プライベートリンクを取得する\{#obtain-a-private-link}

送信済みの上記の属性が検証され、承認されると、Zilliz Cloud はこのエンドポイントにプライベートリンクを割り当てます。この処理には約 5 分かかります。

プライベートリンクの準備ができたら、Zilliz Cloud の **Private Link** ページで確認できます。

## ファイアウォールルールと DNS レコードを設定する\{#set-up-firewall-rules-and-a-dns-record}

Zilliz Cloud によって割り当てられたプライベートリンク経由でクラスターにアクセスするには、プライベートリンクを VPC エンドポイントの DNS 名に解決する CNAME レコードを DNS ゾーンに作成する必要があります。

### ファイアウォールルールを作成する\{#create-firewall-rules}

マネージドクラスターへのプライベートアクセスを許可するには、適切なファイアウォールルールを追加します。次のスニペットは、TCP ポート 22 を介したトラフィックを許可する方法を示しています。**`VPC_NAME`** を VPC の名前に設定する必要があることに注意してください。

```bash
VPC_NAME={{vpc-name}};

gcloud compute firewall-rules create psclab-iap-consumer --network $VPC_NAME --allow tcp:22 --source-ranges=35.235.240.0/20 --enable-logging
```

### Cloud DNS を使用してホストゾーンを作成する\{#create-a-hosted-zone-using-cloud-dns}

GCP コンソールで [Cloud DNS](https://console.cloud.google.com/net-services/dns/zones) に移動し、DNS ゾーンを作成します。

![V0XRbvlgLoHRPexZSzEcFB5rn17](https://zdoc-images.s3.us-west-2.amazonaws.com/v0xrbvlglohrpexzszecfb5rn17.png "V0XRbvlgLoHRPexZSzEcFB5rn17")

<Procedures>

1. **Zone type** で **Private** を選択します。

1. **Zone name** を `zilliz-privatelink-zone` または任意の他の値に設定します。

1. **DNS name** を手順 7 で取得したプライベートリンクに設定します。

    有効な DNS 名は `in01-xxxxxxxxxxxxxxx.gcp-us-west1.vectordb.zillizcloud.com` のようになります。

1. **Networks** で適切な VPC ネットワークを選択します。

1. **CREATE** をクリックします。

</Procedures>

### ホストゾーンにレコードを作成する\{#create-a-record-in-the-hosted-zone}

<Procedures>

1. 上で作成したゾーンで、**RECORD SETS** タブの **ADD STANDARD** をクリックします。

1. **Create record set** ページで、デフォルト設定を使用して **A** レコードを作成します。

    ![Zys4bZxploNNTex5h2OcGGwnnYd](https://zdoc-images.s3.us-west-2.amazonaws.com/zys4bzxplonntex5h2ocggwnnyd.png "Zys4bZxploNNTex5h2OcGGwnnYd")

1. **IPv4 Address** で **SELECT IP ADDRESS** をクリックし、エンドポイントの IP アドレスを選択します。

    ![Uh1sbVdLSok8N6xyRMhcildDn7f](https://zdoc-images.s3.us-west-2.amazonaws.com/uh1sbvdlsok8n6xyrmhcilddn7f.png "Uh1sbVdLSok8N6xyRMhcildDn7f")

1. **CREATE** をクリックします。

</Procedures>

## クラスターへのインターネットアクセスを管理する\{#manage-internet-access-to-your-clusters}

プライベートエンドポイントを構成した後、クラスターのパブリックエンドポイントを無効にして、プロジェクトへのインターネットアクセスを制限できます。パブリックエンドポイントを無効にすると、ユーザーはプライベートリンクを使用してのみクラスターに接続できます。

パブリックエンドポイントを無効にするには、次の手順を実行します。

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Connection** セクションに移動します。

1. クラスターのパブリックエンドポイントの横にある構成アイコンをクリックします。

1. 情報を読み、**Disable Public Endpoint** ダイアログボックスで **Disable** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- プライベートエンドポイントは [data plane](/reference/restful/data-plane-v2) へのアクセスにのみ影響します。[control plane](/reference/restful/control-plane-v2) には引き続きパブリックインターネット経由でアクセスできます。

- パブリックエンドポイントを再度有効化した後、パブリックエンドポイントにアクセスする前に、ローカル DNS キャッシュが期限切れになるまで待つ必要がある場合があります。

</Admonition>

![disable_public_endpoint](https://zdoc-images.s3.us-west-2.amazonaws.com/disablepublicendpoint.png "disable_public_endpoint")

## FAQ\{#faq}

### GCP でプライベートリンクに ping を実行すると、常に `Name or service not known` と報告されるのはなぜですか？\{#why-does-it-always-report-name-or-service-not-known-when-i-ping-the-private-link-on-gcp}

DNS 設定を確認するには、[ファイアウォールルールと DNS レコードを設定する](./setup-a-private-link-gcp#set-up-firewall-rules-and-a-dns-record) を参照してください。

- 構成が正しい場合、プライベートリンクに ping を実行すると、次のように表示されます。

    ![private_link_gcp_ts_01](https://zdoc-images.s3.us-west-2.amazonaws.com/privatelinkgcpts01.png "private_link_gcp_ts_01")

- 構成が正しくない場合、プライベートリンクに ping を実行すると、次のように表示される場合があります。

    ![private_link_gcp_ts_02](https://zdoc-images.s3.us-west-2.amazonaws.com/privatelinkgcpts02.png "private_link_gcp_ts_02")

### 既存のクラスター用にプライベートエンドポイントを作成できますか？\{#can-i-create-a-private-endpoint-for-an-existing-cluster}

はい。プライベートエンドポイントを作成すると、同じリージョンとプロジェクト内に存在する既存および将来のすべての **Dedicated (Enterprise)** クラスターに適用されます。必要な作業は、クラスターごとに異なる DNS レコードを追加することだけです。
