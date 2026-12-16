---
title: "Microsoft Azure での BYOC-I のデプロイ | BYOC"
slug: /deploy-byoc-i-azure
beta: CONTACT SALES
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Microsoft Azure 仮想ネットワーク内で BYOC エージェントを使用して Bring-Your-Own-Cloud（BYOC）データプレーンをデプロイする方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-deploy-byoc-i-azure
sidebar_label: "Microsoft Azure での BYOC-I のデプロイ"
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/deploy-byoc-i-azure/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';
import DocCardList from '@theme/DocCardList';

# Microsoft Azure での BYOC-I のデプロイ

このページでは、Microsoft Azure 仮想ネットワーク内で BYOC エージェントを使用して Bring-Your-Own-Cloud（BYOC）データプレーンをデプロイする方法について説明します。

<Admonition type="info" title="Notes">

- Zilliz BYOC は現在、**General Availability** で提供されています。アクセスおよび実装の詳細については、[Zilliz Cloud サポート](https://zilliz.com/contact-sales) までお問い合わせください。

- このガイドでは、Microsoft Azure コンソールで必要なリソースを作成する方法を手順を追って説明します。Terraform スクリプトを使用してインフラストラクチャをプロビジョニングする場合は、[Terraform Provider](./terraform-provider) を参照してください。

</Admonition>

<Admonition type="info" title="Note">

各クラスターのストレージを分離するには、Terraform プロバイダーを使用して、作成時に事前作成済みの Azure ストレージコンテナーをクラスターにバインドできます。詳細については、[カスタムバケットの使用](./use-custom-bucket-azure) を参照してください。

</Admonition>

## 事前準備\{#prerequisites}

以下を満たしていることを確認してください。

- BYOC-I 組織のオーナーであること。

- [必要なアクセス許可](./deploy-byoc-i-aws#required-permissions) に記載されているアクセス許可が付与されていること。

## 対象リージョン\{#applicable-regions}

次の表に、Zilliz Cloud BYOC ソリューションがサポートする AWS クラウドリージョンを示します。Zilliz Cloud コンソールでお使いのクラウドリージョンが見つからない場合は、support@zilliz.com までお問い合わせください。

<table>
   <tr>
     <th><p><strong>大陸</strong></p></th>
     <th><p><strong>リージョン</strong></p></th>
     <th><p><strong>ロケーション</strong></p></th>
   </tr>
   <tr>
     <td rowspan="3"><p>北米</p></td>
     <td><p>East US</p></td>
     <td><p>米国バージニア州</p></td>
   </tr>
   <tr>
     <td><p>East US 2</p></td>
     <td><p>米国バージニア州</p></td>
   </tr>
   <tr>
     <td><p>Central US</p></td>
     <td><p>米国アイオワ州</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p>ヨーロッパ</p></td>
     <td><p>Germany West Central</p></td>
     <td><p>ドイツ・フランクフルト</p></td>
   </tr>
   <tr>
     <td><p>North Europe</p></td>
     <td><p>アイルランド</p></td>
   </tr>
   <tr>
     <td><p>アジア</p></td>
     <td><p>Central India</p></td>
     <td><p>インド・プネー</p></td>
   </tr>
</table>

## 手順\{#procedures}

### ステップ 1: デプロイ環境を準備する\{#step-1-prepare-the-deployment-environment}

デプロイ環境とは、Terraform 設定ファイルを実行し、BYOC-I プロジェクトのデータプレーンをデプロイするように構成された、ローカルマシン、仮想マシン（VM）、または CI/CD パイプラインです。このステップでは、以下を行う必要があります。

- **Microsoft Azure の認証情報を設定します。**

    Microsoft Azure の認証情報には、サブスクリプション ID とリソースグループ名が含まれます。

    **Azure Portal（UI）**

    - **Subscription ID:**

        ![UCcVbQX7boMNMLxoiK8ccyM9ngd](https://zdoc-images.s3.us-west-2.amazonaws.com/uccvbqx7bomnmlxoik8ccym9ngd.png "UCcVbQX7boMNMLxoiK8ccyM9ngd")

        <Procedures>

        1. 画面上部の検索バーまたはホームページから **Subscriptions** に移動します。

        1. サブスクリプションを選択します。

        1. Overview ページの **Essentials** セクションで `Subscription ID` を確認します。

        </Procedures>

    - **Resource Group Name:**

        リソースグループは、Azure ソリューションの関連リソースを格納するコンテナーです。

        ![HY2ybEyBHoOrwTxvvsxcvBDFnOe](https://zdoc-images.s3.us-west-2.amazonaws.com/hy2ybeybhoorwtxvvsxcvbdfnoe.png "HY2ybEyBHoOrwTxvvsxcvBDFnOe")

        <Procedures>

        1. 左側のメニューで **Resource groups** に移動します。

        1. 名前は **Name** 列に表示されます。

            表示されていない場合は、リソースグループを作成して Zilliz Cloud に指定する必要があります。後で Terraform スクリプトを実行すると、仮想マシン（VM）、仮想ネットワーク（VNet）、Azure Kubernetes Service（AKS）クラスターを含む、必要なすべてのリソースがリソースグループに追加されます。

        </Procedures>

- **アクセス制御（IAM）のアクセス許可を追加します。**

    Terraform スクリプトを実行するロールに **Contributor** および **User Access Administrator** のアクセス許可を割り当てます。

    ![P0NbbtVyTofpGmxtk1jcpQYsnTe](https://zdoc-images.s3.us-west-2.amazonaws.com/p0nbbtvytofpgmxtk1jcpqysnte.png "P0NbbtVyTofpGmxtk1jcpQYsnTe")

    <Procedures>

    1. 左側のメニューで **Access control (IAM)** に移動します。

    1. **+ Add** をクリックし、ドロップダウンリストで **Add role assignment** を選択します。

    1. **Role** タブで **Privileged administrator roles** をクリックし、**Contributor** でフィルターして、**Next** をクリックします。

    1. **Members** タブの **Assign access to** で **User, group, or service principal** または **Managed entity** を選択し、**+ Select members** をクリックします。

        Terraform スクリプトの実行にユーザー、グループ、またはサービスプリンシパルを使用する場合は、**User, group, or service principal** を選択します。それ以外の場合は、**Managed entity** を選択します。

    1. **Next** をクリックし、設定を確認して、**Review + assign** をクリックして保存します。

    1. **User Access Administrator** ロールについて、上記のステップを繰り返します。

    </Procedures>

- **最新の Terraform バイナリをインストールします。**

    Terraform のインストールの詳細については、[こちらのドキュメント](https://developer.hashicorp.com/terraform/install?product_intent=terraform) を参照してください。

### ステップ 2: プロジェクトを作成する\{#step-2-create-a-project}

BYOC-I 組織内で **Create Project** ボタンをクリックしてデプロイを開始します。表示されるダイアログボックスで **Zilliz BYOC Project Name** を設定し、**Create and Next** をクリックします。

プロジェクトはこのステップの最後に作成され、**Deploy Data Plane** ダイアログボックスにリダイレクトされます。

![Wc5KwW4BihKe17beYFccNdb3nCf](https://zdoc-images.s3.us-west-2.amazonaws.com/Wc5KwW4BihKe17beYFccNdb3nCf.png)

### ステップ 3: データプレーンを準備する\{#step-3-prepare-the-data-plane}

<Procedures>

1. **Data Plane Name** と **Cloud Region** を設定し、**Next** をクリックします。

    **Cancel** をクリックするとデータプレーンのデプロイを停止します。ただし、上で作成したプロジェクトは引き続き利用可能です。プロジェクト内でデータプレーンのデプロイはいつでも開始でき、1 つのプロジェクトに複数のデータプレーンを追加できます。

    ![M8EWwH1WJhTkVBbyJLOcWEDjnqN](https://zdoc-images.s3.us-west-2.amazonaws.com/M8EWwH1WJhTkVBbyJLOcWEDjnqN.png)

1. **Azure Private Service Connect** を有効にするかどうかを決定します。

    このオプションを使用すると、現在のプロジェクト内のクラスターにプライベート接続できます。このオプションを有効にする場合は、プライベート接続用の VPC Endpoint を作成する必要があります。

1. [ステップ 1](./deploy-byoc-i-azure#step-1-prepare-the-deployment-environment) で取得した Azure の **Subscription ID** と **Resource Group Name** を入力します。

1. **Architecture** で、アプリケーションに適したアーキテクチャタイプを選択します。

    これは、使用する Zilliz BYOC イメージのアーキテクチャタイプを決定します。使用可能なオプションは **X86** と **ARM** です。

1.  **Resource Settings** では、次の設定を行います。

    1. **Auto-scaling** を有効または無効にして、プロジェクトのワークロードに基づいて Zilliz Cloud が定義された範囲内で VM インスタンス数を自動調整できるようにし、リソースを効率的に使用できるようにします。

    1. **Initial Project Size** を構成します。

        BYOC プロジェクトでは、クエリノード、インデックスサービス、Milvus コンポーネント、および依存関係で異なるタイプの VM インスタンスを使用します。これらのサービスおよびコンポーネントごとに、インスタンスタイプと台数を個別に設定できます。

        **Auto-scaling** が無効な場合は、対応する **Count** フィールドで各プロジェクトコンポーネントに必要な VM インスタンス数を指定するだけです。

        ![FadSbNEHcoYEnpxwPvac0NRFnfc](https://zdoc-images.s3.us-west-2.amazonaws.com/fadsbnehcoyenpxwpvac0nrfnfc.png "FadSbNEHcoYEnpxwPvac0NRFnfc")

        **Auto-scaling** を有効にすると、対応する **Min** フィールドと **Max** フィールドを設定して、実際のプロジェクトワークロードに基づいて Zilliz Cloud が VM インスタンス数を自動スケールする範囲を指定する必要があります。

        ![TJabbA8vToK83uxZASwcKtoBnof](https://zdoc-images.s3.us-west-2.amazonaws.com/tjabba8vtok83uxzaswcktobnof.png "TJabbA8vToK83uxZASwcKtoBnof")

        リソース設定を容易にするため、4 つの事前定義済みプロジェクトサイズオプションがあります。次の表は、これらのプロジェクトサイズオプションと、プロジェクト内で作成できるクラスター数、および各クラスターに含めることができるエンティティ数の対応を示しています。

        <table>
           <tr>
             <th rowspan="2"><p>サイズ</p></th>
             <th rowspan="2"><p>最大クラスター数</p></th>
             <th colspan="3"><p>最大エンティティ数（100 万単位）</p></th>
           </tr>
           <tr>
             <td><p>Performance-optimized CU</p></td>
             <td><p>Capacity-optimized CU</p></td>
             <td><p>Tiered-storage CU</p></td>
           </tr>
           <tr>
             <td><p>Small</p></td>
             <td><p>8～16 CU のクラスター 3つ</p></td>
             <td><p>16～32</p></td>
             <td><p>64～128</p></td>
             <td><p>320～640</p></td>
           </tr>
           <tr>
             <td><p>Medium</p></td>
             <td><p>16～64 CU のクラスター 7つ</p></td>
             <td><p>32～128</p></td>
             <td><p>128～512</p></td>
             <td><p>640～2,600</p></td>
           </tr>
           <tr>
             <td><p>Large</p></td>
             <td><p>64～192 CU のクラスター 12つ</p></td>
             <td><p>128～384</p></td>
             <td><p>512～1,500</p></td>
             <td><p>2,600～7,700</p></td>
           </tr>
           <tr>
             <td><p>X-Large</p></td>
             <td><p>192～576 CU のクラスター 17つ</p></td>
             <td><p>384～1,200</p></td>
             <td><p>1,500～4,600</p></td>
             <td><p>7,700～23,000</p></td>
           </tr>
        </table>

        **Initial Project Size** で **Custom** を選択し、すべてのデータプレーンコンポーネントの VM インスタンスタイプと台数を調整することで、設定をカスタマイズすることもできます。ご希望の VM インスタンスタイプが一覧にない場合は、追加のサポートについて [Zilliz サポート](https://zilliz.com/contact) までお問い合わせください。

    1. **Tiered Query Node** を有効にするかどうかを決定します。

        このオプションは、階層型ストレージクラスターを作成できるかどうかを決定します。このオプションを選択すると、階層型クエリノードのインスタンスタイプと台数を設定できます。

        ![KM0vbGKTwoy1EcxitHWc2NNgnqf](https://zdoc-images.s3.us-west-2.amazonaws.com/km0vbgktwoy1ecxithwc2nngnqf.png "KM0vbGKTwoy1EcxitHWc2NNgnqf")

        <Admonition type="info" title="Notes">

        - **Project Size** での選択は、**Tiered Storage Node** の設定に影響しません。

        - **Auto-scaling** が無効な場合、**Default Query Node** の数と **Tiered Query Node** の数の合計は正の整数である必要があります。

        - **Auto-scaling** が有効な場合、**Default Query Node** と **Tiered Query Node** の両方の **Min** 値の合計は正の整数である必要があります。

        </Admonition>

1. **Next** をクリックします。

</Procedures>

### ステップ 4: データプレーンをデプロイする\{#step-4-deploy-the-data-plane}

ダイアログに表示される手順に従って、現在作成したプロジェクトのデータプレーンをデプロイします。

![Y4d8bXQCPozQomxI0YAcPpfwnZe](https://zdoc-images.s3.us-west-2.amazonaws.com/y4d8bxqcpozqomxi0yacppfwnze.png "Y4d8bXQCPozQomxI0YAcPpfwnZe")

上記の Terraform スクリプトの実行方法の詳細については、[Zilliz Cloud BYOC-I Project Setup Guide](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs/guides/create-a-byoc-i-project) を参照してください。

プロジェクトのデータプレーンをデプロイしてクラスターを作成したら、直接 VPC アクセスまたは Azure Private Link 経由でこれらのクラスターに接続できます。詳細については、[BYOC クラスターへの接続](./prepare-for-cluster-connection) を参照してください。

## データプレーンの管理\{#manage-dataplanes}

![IqvEwsg5ah4UaAb56tmcbOOlnIR](https://zdoc-images.s3.us-west-2.amazonaws.com/IqvEwsg5ah4UaAb56tmcbOOlnIR.png)

### Undeploy タグが付いたデータプレーン\{#data-planes-with-an-undeploy-tag}

プロジェクトカードの右隅にあるステータスタグが **Undeploy** と表示されている場合は、プロジェクトカードの **Deploy Data Plane** ボタンをクリックすると、いつでも再度開くことができます。プロジェクトの名前変更または削除を行うには、プロジェクトカードの **...** ボタンをクリックし、ドロップダウンメニューから **Rename** または **Delete** を選択します。

### Deploying タグが付いたデータプレーン\{#data-planes-with-a-deploying-tag}

デプロイ環境を準備し、表示されたコマンドを実行したら、BYOC エージェントがアクティブになるまで待つ必要があります。プロジェクトカードのステータスタグが **Deploying** と表示され、進捗率が表示されている間は、データプレーンが配置されるまでプロジェクトの名前変更や削除はできません。

### Running タグが付いたデータプレーン\{#data-plans-with-a-running-tag}

プロジェクトカードのステータスタグが **Running** と表示されたら、プロジェクト内でクラスターの作成を開始できます。実行中のプロジェクトの名前を変更または削除するには、プロジェクト内にクラスターがないことを確認してください。

## テクニカルサポートアクセス\{#technical-support-access}

トラブルシューティングおよびメンテナンス操作を支援するため、Zilliz Cloud はデフォルトでテクニカルサポートがプロジェクトのデータプレーンにアクセスできるようにしています。ガバナンスおよびセキュリティ要件を満たすために、このアクセスを無効にすることもできます。

次の手順は、Zilliz Cloud テクニカルサポートから特定された問題について連絡を受けた際に、無効にしていたテクニカルサポートアクセスを再度有効にする方法を示しています。

<Procedures>

1. Zilliz Cloud がデータプレーンの問題を特定し、テクニカルサポートアクセスを無効にしている場合、当社からその問題について通知し、テクニカルサポートアクセスを申請します。

1. 対象のデータプレーンを見つけ、データプレーンカードの右下隅にある **...** をクリックし、ドロップダウンリストから **Technical Support Access** をクリックします。

    ![TKIEwRBp0hpQL5btdvwccQGKngZ](https://zdoc-images.s3.us-west-2.amazonaws.com/TKIEwRBp0hpQL5btdvwccQGKngZ.png)

1. 表示されるダイアログボックスで、**Technical Support Access** をオンにします。

    ![SLmCwHdrNhJiw3bzf9kc5gB4nAb](https://zdoc-images.s3.us-west-2.amazonaws.com/SLmCwHdrNhJiw3bzf9kc5gB4nAb.png)

1. アクセスを申請する理由に関する情報と、Zilliz Cloud によって割り当てられた問題オーナーの ID が表示されます。**Expected Duration** でアクセスの有効期間を決定し、**Description** に任意の要件を入力できます。すべて設定したら、**Save** をクリックします。

    ![D8X5w8TZQhkN51bpoqHc09o0nue](https://zdoc-images.s3.us-west-2.amazonaws.com/D8X5w8TZQhkN51bpoqHc09o0nue.png)

1. トラブルシューティング中にダイアログボックスを開くと、このアクセスの終了時刻が表示されます。テクニカルサポートアクセスは、期限が切れるか明示的に無効にすると、再び無効になります。

    ![HL1OwXlTihXk9PbzvjbchIp0n3f](https://zdoc-images.s3.us-west-2.amazonaws.com/HL1OwXlTihXk9PbzvjbchIp0n3f.png)

</Procedures>




<DocCardList />
