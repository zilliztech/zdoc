---
title: "PrivateLink（AWS）を設定する | Cloud"
slug: /setup-a-private-link-aws
sidebar_label: "PrivateLink（AWS）を設定する"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud クラスターから異なる AWS VPC でホストされているサービスへのプライベートリンクを設定する手順を説明します。 | Cloud"
type: origin
token: GBY6wbUmwi9lLjkXSuKccODgnne
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# PrivateLink（AWS）を設定する

このガイドでは、Zilliz Cloud クラスターから、異なる AWS VPC でホストされているサービスへのプライベートリンクを設定する手順を説明します。

プライベートリンクはプロジェクトレベルで設定され、このプロジェクト内で同じクラウドプロバイダーおよびリージョンにデプロイされているすべての **Dedicated** ベクトルデータベースと **Lake-Search** クラスターに有効です。

<Admonition type="info" title="Note">

プロジェクトごとに最大 10 個のプライベートエンドポイントを作成できます。

</Admonition>

Zilliz Cloud では、プライベートエンドポイントの作成と使用に料金はかかりません。ただし、クラウドプロバイダーによっては、Zilliz Cloud にアクセスするために作成する各エンドポイントに対して[料金が発生する](https://aws.amazon.com/privatelink/pricing/)場合があります。

## 事前準備\{#before-you-start}

以下を満たしていることを確認してください。

- サービスと Zilliz Cloud クラスターが異なるリージョンにあり、サービスが AWS PrivateLink 経由でクラスターにアクセスする必要がある場合は、[チケットを送信](https://support.zilliz.com/hc/en-us/requests/new)し、当社によるリクエストの処理を依頼すること。

## プライベートエンドポイントを作成する\{#create-private-endpoint}

Zilliz Cloud では、直感的な Web コンソールを使用してプライベートエンドポイントを追加できます。対象のプロジェクトに移動し、左側のナビゲーションで **Network > Private Endpoint** をクリックします。**+ Private Endpoint** をクリックします。

![I02ibsAgioWpuLxwzHDcp1c2nge](https://zdoc-images.s3.us-west-2.amazonaws.com/i02ibsagiowpulxwzhdcp1c2nge.png "I02ibsAgioWpuLxwzHDcp1c2nge")

### ステップ 1: クラウドプロバイダーとリージョンを選択する\{#step-1-select-a-cloud-provider-and-region}

AWS リージョンにデプロイされたクラスターのプライベートエンドポイントを作成するには、**Cloud Provider** ドロップダウンリストから **AWS** を選択します。**Region** で、プライベートにアクセスするクラスターが配置されているリージョンを選択します。**Next** をクリックします。

利用可能なクラウドプロバイダーとリージョンの詳細については、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

![NxuFbXh41oA53VxB4sPcfR9snVg](https://zdoc-images.s3.us-west-2.amazonaws.com/nxufbxh41oa53vxb4spcfr9snvg.png "NxuFbXh41oA53VxB4sPcfR9snVg")

### ステップ 2: エンドポイントを作成する\{#step-2-create-an-endpoint}

このステップは、UI コンソールまたは CLI のいずれかを使用して、クラウドプロバイダーのコンソールで完了する必要があります。

- **Via UI console**

    ![AJlTbcoxNoXKBIxAxz6cYrkBnrc](https://zdoc-images.s3.us-west-2.amazonaws.com/ajltbcoxnoxkbixaxz6cyrkbnrc.png "AJlTbcoxNoXKBIxAxz6cYrkBnrc")

    <Procedures>

    1. **Via UI Console** タブに切り替え、**Service Name** をコピーします。

    1. AWS コンソールに移動し、右上隅でサービスが実行されているリージョンを選択します。左側のナビゲーションで **Endpoints** をクリックします。**Create Endpoint** をクリックします。

        <Admonition type="info" title="Notes">

        Zilliz Cloud クラスターへのアクセスが必要なサービスが配置されているリージョンを常に使用してください。
        
        - サービスが Zilliz Cloud クラスターと同一のリージョンで実行されている場合は、そのリージョンを使用します。
        
        - サービスが Zilliz Cloud クラスターをホストしているリージョンと異なるリージョンで実行されている場合は、サービスが実行されているリージョンを使用します。

        </Admonition>

        ![setup_private_link_window_aws](https://zdoc-images.s3.us-west-2.amazonaws.com/setupprivatelinkwindowaws.png "setup_private_link_window_aws")

    1. **Create Endpoint** ページで、エンドポイントの **Type** として **Endpoint services that use NLBs and GWLBs** を選択します。

        ![create_endpoint_type_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/createendpointtypegcp.png "create_endpoint_type_gcp")

    1. **Service Settings** で、Zilliz Cloud Web コンソールからコピーした **Service Name** を **Service Name** フィールドに貼り付けます。**Verify service** をクリックします。

        ![enter_service_name_gcp](https://zdoc-images.s3.us-west-2.amazonaws.com/enterservicenamegcp.png "enter_service_name_gcp")

        <Admonition type="info" title="Notes">

        サービスが Zilliz Cloud クラスターのホストされているリージョンと異なるリージョンで動作している場合は、**Enable Cross Region endpoint** を選択し、Zilliz Cloud クラスターが実行されているリージョンを選択してください。**Verify service** をクリックします。
        
        次の図では、Zilliz Cloud クラスターが **Europe (Frankfurt)** で実行されており、サービスが別のリージョンで実行されていることを前提としています。
        
        ![NX2AbfqBfokf1axbn4LchJfZnqS](https://zdoc-images.s3.us-west-2.amazonaws.com/nx2abfqbfokf1axbn4lchjfznqs.png "NX2AbfqBfokf1axbn4LchJfZnqS")

        </Admonition>

    1. サービス名が確認されたら、まずサブネットとセキュリティグループを構成し、**Create** をクリックします。

    1. エンドポイントが正常に作成されたら、Endpoint ID（"vpce-" で始まる）をコピーします。

    </Procedures>

- **Via CLI**

    ![TzQdb9ReToZlkTxGRVZcCdUbnOe](https://zdoc-images.s3.us-west-2.amazonaws.com/tzqdb9retozlktxgrvzccdubnoe.png "TzQdb9ReToZlkTxGRVZcCdUbnOe")

    <Procedures>

    1. **Via CLI** タブに切り替えます。

    1. **VPC ID** を入力します。

        VPC を表示するには、[Amazon VPC コンソール](https://console.aws.amazon.com/vpc/) に移動します。ナビゲーションペインで **Your VPCs** を選択します。目的の VPC を見つけて、その ID をコピーします。Zilliz Cloud の **VPC ID** にこの ID を入力します。

        VPC を作成するには、[VPC の作成](https://docs.aws.amazon.com/vpc/latest/userguide/working-with-vpcs.html#Create-VPC) を参照してください。

    1. **Subnet IDs** を入力します。

        サブネットは VPC の分割単位です。作成するプライベートエンドポイントと同じリージョンにあるサブネットが必要です。サブネットを表示するには、[Amazon VPC コンソール](https://console.aws.amazon.com/vpc/) に移動します。現在のリージョンを、プライベートリンクの作成用に指定されたリージョンに変更します。ナビゲーションペインで **Subnets** を選択します。目的のサブネットを見つけて、その ID をコピーします。Zilliz Cloud の **Subnet IDs** にこの ID を入力します。

        サブネットを作成するには、[VPC 内にサブネットを作成する](https://docs.aws.amazon.com/vpc/latest/userguide/working-with-subnets.html#create-subnets) を参照してください。

    1. コードブロックのコピーアイコンをクリックし、AWS コンソールに移動します。

        上部のナビゲーションで AWS CloudShell を起動します。CloudShell で、Zilliz Cloud からコピーした CLI コマンドを実行します。

        ![setup_private_link_aws_cloud_shell](https://zdoc-images.s3.us-west-2.amazonaws.com/setupprivatelinkawscloudshell.png "setup_private_link_aws_cloud_shell")

        返されるメッセージは以下の通りです。

        ```json
        {
            "VpcEndpoint": {
                # Copy this and fill it in "Your VPC Private Link ID"
                "VpcEndpointId": "vpce-0ce90d01341533a5c",
                "VpcEndpointType": "Interface",
                ...
                "DnsEntries": [
                    {
                        # Copy this one and use it as "VPCE_DNS" in the next step.
                        "DnsName": "vpce-0ce90d01341533a5c-ngbqfdnj.vpce-svc-0b62964bfd0edfb74.us-west-2.vpce.amazonaws.com",
                        "HostedZoneId": "Z1YSA3EXCYUU9Z"
                    },
                    {
                        "DnsName": "vpce-0ce90d01341533a5c-ngbqfdnj-us-west-2a.vpce-svc-0b62964bfd0edfb74.us-west-2.vpce.amazonaws.com",
                        "HostedZoneId": "Z1YSA3EXCYUU9Z"
                    }
                ]
        }
        ```

        返されたメッセージで、作成された VPC エンドポイントの VpcEndpointId（"vpce-" で始まる）をコピーします。

    </Procedures>

### ステップ 3: エンドポイントを認可する\{#step-3-authorize-your-endpoint}

AWS コンソールから取得したエンドポイント ID を、Zilliz Cloud の **Endpoint ID** ボックスに貼り付けます。**Create** をクリックします。

![setup_private_link_aws_authorize_endpoint](https://zdoc-images.s3.us-west-2.amazonaws.com/setupprivatelinkawsauthorizeendpoint.png "setup_private_link_aws_authorize_endpoint")

## プライベートリンクを取得する\{#obtain-a-private-link}

送信した VPC エンドポイントを確認して承認すると、Zilliz Cloud はこのエンドポイントにプライベートリンクを割り当てます。この処理には約 5 分かかります。

プライベートリンクの準備ができたら、Zilliz Cloud の **Private Link** ページで確認できます。

## DNS レコードを設定する\{#set-up-a-dns-record}

Zilliz Cloud によって割り当てられたプライベートリンク経由でクラスターにアクセスするには、DNS ゾーンに CNAME レコードを作成して、プライベートリンクを VPC エンドポイントの DNS 名に解決する必要があります。

- **Amazon Route 53 を使用してホストゾーンを作成する**

    Amazon Route 53 は Web ベースの DNS サービスです。DNS レコードを追加できるように、ホストゾーンを作成します。

    ![A1zxblLRPo96Kvx0zzccZ485nGb](https://zdoc-images.s3.us-west-2.amazonaws.com/a1zxbllrpo96kvx0zzccz485ngb.png "A1zxblLRPo96Kvx0zzccZ485nGb")

    <Procedures>

    1. AWS アカウントにログインし、[Hosted zones](https://us-east-1.console.aws.amazon.com/route53/v2/hostedzones#) に移動します。

    1. **Create hosted zone** をクリックします。

    1. **Hosted zone configuration** セクションで、次のパラメーターを設定します。

        <table>
           <tr>
             <th><p><strong>パラメーター名</strong></p></th>
             <th><p><strong>パラメーターの説明</strong></p></th>
           </tr>
           <tr>
             <td><p><strong>Domain name</strong></p></td>
             <td><ul><li><p>サービングクラスター：対象のサービングクラスターに対して Zilliz Cloud が割り当てたプライベートリンク。</p></li><li><p>Lake-Search：サービスのプロジェクトエンドポイント。</p></li></ul></td>
           </tr>
           <tr>
             <td><p><strong>Description</strong></p></td>
             <td><p>ホストゾーンを区別するために使用する説明。</p></td>
           </tr>
           <tr>
             <td><p><strong>Type</strong></p></td>
             <td><p><strong>Private hosted zone</strong> を選択します。</p></td>
           </tr>
        </table>

    1. VPCs to associate with the hosted zone セクションで、VPC ID を追加してホストゾーンに関連付けます。

    </Procedures>

- **ホストゾーンにエイリアスレコードを作成する**

    エイリアスレコードは、エイリアス名を実際の（正規の）ドメイン名にマッピングするタイプの DNS レコードです。Zilliz Cloud によって割り当てられたプライベートリンクを VPC エンドポイントの DNS 名にマッピングするエイリアスレコードを作成します。これにより、プライベートリンクを使用してクラスターにプライベートにアクセスできます。

    ![VoCsbJtTDo1glVx0vtGcqWPRnEd](https://zdoc-images.s3.us-west-2.amazonaws.com/vocsbjttdo1glvx0vtgcqwprned.png "VoCsbJtTDo1glVx0vtGcqWPRnEd")

    <Procedures>

    1. 作成したホストゾーンで、**Create record** をクリックします。

    1. **Create record** ページで **Alias** をオンにし、Route traffic to を次のように選択します。

        1. 最初のドロップダウンリストで **Alias to VPC endpoint** を選択します。

        1. 2 番目のドロップダウンリストでクラウドリージョンを選択します。

        1. 上記で作成した VPC エンドポイントの DNS 名を入力します。

    1. **Create records** をクリックします。

    </Procedures>

## クラスターへのインターネットアクセスを管理する\{#manage-internet-access-to-your-clusters}

プライベートエンドポイントを設定した後、クラスターのパブリックエンドポイントを無効にして、プロジェクトへのインターネットアクセスを制限できます。パブリックエンドポイントを無効にすると、ユーザーはプライベートリンクを使用してのみクラスターに接続できます。

パブリックエンドポイントを無効にするには：

<Procedures>

1. 対象のクラスターの **クラスター Details** ページに移動します。

1. **Connect** セクションに移動します。

1. クラスターのパブリックエンドポイントの横にある構成アイコンをクリックします。

1. 情報を確認し、**Disable Public Endpoint** ダイアログボックスで **Disable** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- プライベートエンドポイントは、[データプレーン](/reference/restful/data-plane-v2) へのアクセスのみに影響します。[コントロールプレーン](/reference/restful/control-plane-v2) には、引き続きパブリックインターネット経由でアクセスできます。

- パブリックエンドポイントを再度有効にした後、パブリックエンドポイントにアクセスできるようになるまで、ローカル DNS キャッシュが期限切れになるのを待つ必要がある場合があります。

</Admonition>

![disable_public_endpoint](https://zdoc-images.s3.us-west-2.amazonaws.com/disablepublicendpoint.png "disable_public_endpoint")

## よくある質問\{#faq}

### AWS のプライベートリンクに接続すると、常にタイムアウトが報告されるのはなぜですか？\{#why-does-it-always-report-a-timeout-when-connecting-to-the-private-link-on-aws}

タイムアウトは通常、次の理由で発生します：

- プライベート DNS レコードが存在しない。

    DNS レコードが存在する場合は、次のようにプライベートリンクに ping を実行できます：

    ![QOanbDGrYovMXHxczXmcCbUcnsc](https://zdoc-images.s3.us-west-2.amazonaws.com/qoanbdgryovmxhxczxmccbucnsc.png "QOanbDGrYovMXHxczXmcCbUcnsc")

    <Admonition type="info" title="Notes">

    ping リクエストの出力で VPC エンドポイントの IP アドレスが正しく解決されていれば、DNS レコードは機能しています。

    </Admonition>

    次のように表示される場合は、[DNS レコードを設定](./setup-a-private-link-aws#set-up-a-dns-record) する必要があります。

    ![X5ahblpw1oRxp8xKR3OczuD9nFf](https://zdoc-images.s3.us-west-2.amazonaws.com/x5ahblpw1orxp8xkr3oczud9nff.png "X5ahblpw1oRxp8xKR3OczuD9nFf")

- セキュリティグループのルールが存在しないか、無効です。

    AWS コンソールで、EC2 インスタンスから VPC エンドポイントへのトラフィックに対するセキュリティグループのルールを適切に設定する必要があります。VPC 内の適切なセキュリティグループでは、プライベートリンクの末尾に付加されたポートで、EC2 インスタンスからのインバウンドアクセスを許可する必要があります。

    `curl` コマンドを使用して、プライベートリンクの接続をテストできます。通常の場合は、400 レスポンスが返されます。

    ![ERtlbR2v7oA3Q4xXRlccM3VhnNc](https://zdoc-images.s3.us-west-2.amazonaws.com/ertlbr2v7oa3q4xxrlccm3vhnnc.png "ERtlbR2v7oA3Q4xXRlccM3VhnNc")

    次のスクリーンショットのように `curl` コマンドが応答せずにハングする場合は、[Create a VPC endpoint](https://docs.amazonaws.cn/en_us/vpc/latest/privatelink/create-interface-endpoint.html) のステップ 9 を参照して、適切なセキュリティグループルールを設定する必要があります。

    ![KHj0bEy7ZojM6axnR0ocg1LPnue](https://zdoc-images.s3.us-west-2.amazonaws.com/khj0bey7zojm6axnr0ocg1lpnue.png "KHj0bEy7ZojM6axnR0ocg1LPnue")

    <Admonition type="info" title="Notes">

    2つのセキュリティグループを構成する必要があります。1つは EC2 インスタンス用で、プライベートリンクに関連付けられたポートでのトラフィックを許可する必要があります。もう1つは VPC エンドポイント用で、EC2 インスタンスの IP アドレスからのトラフィックを許可し、指定されたポート番号を対象とする必要があります。

    </Admonition>

### 既存のクラスターのプライベートエンドポイントを作成できますか？\{#can-i-create-a-private-endpoint-for-an-existing-cluster}

はい。プライベートエンドポイントを作成すると、同じリージョンおよびプロジェクトにある既存および将来のすべての Dedicated (Enterprise) クラスターに有効になります。必要なのは、クラスターごとに異なる DNS レコードを追加することだけです。
