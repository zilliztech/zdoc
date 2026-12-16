---
title: "Azure Blob Storage との連携 | Cloud"
slug: /integrate-with-azure-blob-storage
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、Azure Blob Storage と連携して、バックアップファイルや監査ログを指定したコンテナーにエクスポートできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-azure-blob-storage
sidebar_label: "Azure Blob Storage"
sidebar_position: 83
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-azure-blob-storage/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Azure Blob Storage との連携


Zilliz Cloud では、<a href="https://azure.microsoft.com/en-us/products/storage/blobs">Azure Blob Storage</a> と連携して、バックアップファイルや監査ログを指定したコンテナーにエクスポートできます。

次の図は、Zilliz Cloud と Azure Portal で必要な手順を示しています。

![EFqDwDiAIhoOPXbvLBDcO7DrnJd](https://zdoc-images.s3.us-west-2.amazonaws.com/EFqDwDiAIhoOPXbvLBDcO7DrnJd.png)

## 事前準備\{#before-you-start}

- Zilliz Cloud と Azure Blob を連携するには、プロジェクトに対する **Organization Owner** または **Project Admin** のアクセス権を持っていること。必要な権限がない場合は、Zilliz Cloud 管理者にお問い合わせください。

- Azure Portal への管理者アクセス権を持っていること。

## ステップ 1: Zilliz Cloud で連携を開始する\{#step-1-start-integration-on-zilliz-cloud}

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. プロジェクトページで、左側のナビゲーションペインから **Integrations** を選択します。

1. **Azure Blob Storage** セクションで、**+ Integration** をクリックします。

    ![Pxw7bG0keosOCDxfVdmcCC1rnBg](https://zdoc-images.s3.us-west-2.amazonaws.com/pxw7bg0keosocdxfvdmccc1rnbg.png "Pxw7bG0keosOCDxfVdmcCC1rnBg")

1. 表示されたダイアログボックスで、**Basic Settings** を完了します。

    - **Integration Name**: この連携の一意の名前です（例: `container_for_backup`）。

    - **Integration Description** *（任意）*: この連携の説明です（例: `for backupfile export`）。

    - **Bucket Permission**: この連携に必要なアクセスモードを選択します。

        - **Read only**: Zilliz Cloud がコンテナーからデータを読み取ることのみを許可します。連携を外部テーブルやその他の読み取り専用のシナリオで使用する場合は、このモードを選択します。

        - **Read write**: Zilliz Cloud がコンテナーからの読み取りとコンテナーへの書き込みを行うことを許可します。バックアップをエクスポートする場合、または監査ログをコンテナーに書き込む場合は、このモードを選択します。

    次に、**Next** をクリックして続行します。

</Procedures>

## ステップ 2: Azure Portal でコンテナーを作成する\{#step-2-create-a-container-on-azure-portal}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) にログインします。

1. 検索バーに **Storage accounts** と入力し、そのオプションを選択します。

    ![integrate-with-azure-blob-1](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-1.png "integrate-with-azure-blob-1")

1. **Storage accounts** ページで、既存のストレージアカウントを選択するか、**+ Create** をクリックして新しいストレージアカウントを作成します。**Note:** ストレージアカウントは、Zilliz Cloud クラスターと同じリージョンにある必要があります。

    ![integrate-with-azure-blob-2](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-2.png "integrate-with-azure-blob-2")

1. ストレージアカウントの詳細ページで、**Data Storage** > **Containers** に移動し、**+ Container** をクリックします。

    ![S3Evbdfp1o5JWnxhCkEcUZktnme](https://zdoc-images.s3.us-west-2.amazonaws.com/s3evbdfp1o5jwnxhckecuzktnme.png "S3Evbdfp1o5JWnxhCkEcUZktnme")

1. 表示されたパネルで、コンテナー名を入力します。このコンテナー名は Zilliz Cloud コンソールで必要になるため、メモしておいてください。

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、**Create Azure Blob Storage Container** ステップで設定を完了します。

    - **Zilliz Cloud クラスター Region**: Zilliz Cloud クラスターが存在するクラウドリージョンを選択します。

    - **Storage Account Name**: Azure ストレージアカウント名を入力します。

    - **Container Name**: 作成したコンテナーの名前を入力します。

    次に、**Next** をクリックして続行します。

    ![integrate-with-azure-blob-3](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-3.png "integrate-with-azure-blob-3")

</Procedures>

## ステップ 3: アプリケーションを登録して資格情報を追加する\{#step-3-register-an-application-and-add-credential}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) に戻り、**App registrations** を検索して選択します。

    ![integrate-with-azure-blob-4](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-4.png "integrate-with-azure-blob-4")

1. **Application registrations** ページで、**+ New registration** をクリックします。

    ![integrate-with-azure-blob-5](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-5.png "integrate-with-azure-blob-5")

1. **Register an application** パネルで、アプリケーションの名前を入力し、その他のフィールドは既定の設定のままにして、**Register** をクリックします。

    ![RLaubwh94oRrLqxf8R4cd3xvnPg](https://zdoc-images.s3.us-west-2.amazonaws.com/rlaubwh94orrlqxf8r4cd3xvnpg.png "RLaubwh94oRrLqxf8R4cd3xvnPg")

1. アプリケーションの **Overview** ページで、**Application (client) ID** と **Directory (tenant) ID** をコピーします。これらの値は Zilliz Cloud コンソールで必要になります。

    ![Dgwnbb77ToK38Vx8WHdcN2ylnSh](https://zdoc-images.s3.us-west-2.amazonaws.com/dgwnbb77tok38vx8whdcn2ylnsh.png "Dgwnbb77ToK38Vx8WHdcN2ylnSh")

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、コピーした **Application (client) ID** と **Directory (tenant) ID** を **Register a New Application** ステップで入力します。

    また、Zilliz Cloud から提供される **クラスター Issuer URL**、**Service Name**、**Service Account Name** をメモしておいてください。これらの値は Azure Portal で必要になります。

1. [Azure Portal](https://portal.azure.com/#home) のアプリケーションページに戻ります。**Manage** > **Certificates & secrets** > **Federated credentials** に移動し、**Add credential** をクリックします。

    ![UGgmb9dKnoPlk9xtrFvcDl3Dnfd](https://zdoc-images.s3.us-west-2.amazonaws.com/uggmb9dknoplk9xtrfvcdl3dnfd.png "UGgmb9dKnoPlk9xtrFvcDl3Dnfd")

1. **Add a credential** パネルで、資格情報の設定を構成します。

    - **Federated credential scenario**: **Kubernetes accessing Azure resources** を選択します。

    - **クラスター issuer URL**: Zilliz Cloud から提供された値を入力します。

    - **Namespace**: **milvus-tool** に設定します。

    - **Service account name**: **milvus-bucket** に設定します。

    - **Name**: カスタム名を入力します（例: 明確にするために **zilliz** を含めます）。

    - **Audience**: 既定値を使用します。

    次に、**Add** をクリックして資格情報を保存します。

    ![integrate-with-azure-blob-7](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-7.png "integrate-with-azure-blob-7")

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、**Next** をクリックして続行します。

</Procedures>

## ステップ 4: ストレージアカウントのロール割り当てを追加する\{#step-4-add-storage-account-role-assignment}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) で、**Access Control (IAM)** > **+ Add** > **Add role assignment** に移動します。

    ![integrate-with-azure-blob-6](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-6.png "integrate-with-azure-blob-6")

1. **Job function roles** タブで、**Storage Blob Delegator** ロールを選択します。

    ![BZ2lbDBZdoGylqxA0zwcsCvNnme](https://zdoc-images.s3.us-west-2.amazonaws.com/bz2lbdbzdogylqxa0zwcscvnnme.png "BZ2lbDBZdoGylqxA0zwcsCvNnme")

1. **Members** タブで、登録済みのアプリケーションを選択してロールを割り当てます。

    ![SbSgbe9tzo45z3xtKLicm64ingc](https://zdoc-images.s3.us-west-2.amazonaws.com/sbsgbe9tzo45z3xtklicm64ingc.png "SbSgbe9tzo45z3xtKLicm64ingc")

1. **Review + assign** タブで、**Review + assign** をクリックして確認します。

</Procedures>

## ステップ 5: コンテナーのロール割り当てを追加する\{#step-5-add-container-role-assignment}

[ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で選択した **Bucket Permission** に基づいて、登録済みのアプリケーションに対応するコンテナースコープのロールを割り当てます。

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) で、[ステップ 2](./integrate-with-azure-blob-storage#step-2-create-a-container-on-azure-portal) で作成したコンテナーを含むストレージアカウントに移動します。

1. **Data storage** の **Containers** に移動し、対象のコンテナーを選択します。

1. 左側のナビゲーションペインから **Access Control (IAM)** を選択し、**+ Add** > **Add role assignment** をクリックします。

1. **Job function roles** タブで、[ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で選択したアクセスモードに応じて、次のいずれかのロールを選択します。

    - [ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で **Read only** を選択した場合は、**Storage Blob Data Reader** を選択します。

    - [ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で **Read write** を選択した場合は、**Storage Blob Data Contributor** を選択します。

    ![NsGcbvXTvojt4OxAnBGcqKNhnad](https://zdoc-images.s3.us-west-2.amazonaws.com/nsgcbvxtvojt4oxanbgcqknhnad.png "NsGcbvXTvojt4OxAnBGcqKNhnad")

1. **Members** タブで、登録済みのアプリケーションを選択してロールを割り当てます。

1. **Review + assign** タブで、**Review + assign** をクリックして確認します。

</Procedures>

## ステップ 6: 連携を検証して作成する\{#step-6-validate-and-create-integration}

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) で、**Validate Integration** をクリックして、コンテナーとロール割り当ての設定が有効であることを確認します。

    <Admonition type="info" title="Notes">

    Azure のロール割り当てが反映されるまで時間がかかるため、検証の完了には最大で約 10 分かかる場合があります。

    </Admonition>

1. 検証が成功したら、**Create** をクリックして連携を確定します。

</Procedures>

Azure Blob Storage が Zilliz Cloud と連携され、バックアップファイルをエクスポートできるようになりました。詳細については、[バックアップファイルのエクスポート](/docs/export-backup-files) を参照してください。

## プログラムでストレージ連携を作成する\{#create-storage-integration-programmatically}

Zilliz Cloud コンソールで操作する代わりに、ストレージ連携をプログラムで作成することもできます。

<Procedures>

1. コンテナーを作成します。

    詳細については、上記の [Azure Portal でコンテナーを作成する](./integrate-with-gcp#step-3-create-a-bucket-in-google-admin-console) または [Create Container](https://learn.microsoft.com/en-us/rest/api/storageservices/create-container?tabs=microsoft-entra-id) API ドキュメントを参照してください。

1. 認証マテリアルを生成します。

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations/authorizationMaterials" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "az-eastus",
        "bucketName": "my-bucket"
    }'
    ```

    上記のリクエストは、GCP 管理コンソールで権限とロールを作成するために必要な資格情報を生成します。

    応答例は次のとおりです。

    ```bash
    {
        "code": 0,
        "data": {
            "credential": {
                "clusterIssuerUrl": "https://issuer.example.com/",
                "namespace": "milvus-tool",
                "serviceAccountName": "milvus-bucket"
            }
        }
    }
    ```

    パラメーターの説明の詳細については、[Generate Storage Integration Authorization Materials](/reference/restful/generate-storage-integration-authorization-materials-v2) を参照してください。

1. 返された `clusterIssuerUrl`、`namespace`、`serviceAccountName` を使用して、アプリケーションを登録し、資格情報を追加します。

    詳細については、[アプリケーションを登録して資格情報を追加する](./integrate-with-azure-blob-storage#step-3-register-an-application-and-add-credential) を参照してください。

1. 取得した資格情報を検証します。

    リクエストで、`externalCred.accountName` をポータルに表示される Azure ストレージアカウント名に設定し、`externalCred.clientId` と `externalCred.tenantId` を、アプリケーションの登録時にメモした値に設定します。

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations/validate" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "az-eastus",
        "bucketName": "my-bucket",
        "externalCred": {
            "accountName": "mystorageaccount",
            "clientId": "00000000-0000-0000-0000-000000000000",
            "tenantId": "11111111-1111-1111-1111-111111111111"
        }
    }'
    ```

    検証成功時の応答は次のとおりです。

    ```bash
    {
        "code": 0,
        "data": {
            "success": true,
            "message": ""
        }
    }
    ```

    パラメーターの説明の詳細については、[Validate Storage Integration](/reference/restful/validate-storage-integration-v2) を参照してください。

1. ストレージ連携を作成します。

    このリクエストは、`description` が追加される点を除き、検証リクエストと同じパラメーターの大半を共有します。

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/storageIntegrations" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "name": "analytics-azure",
        "description": "Azure container for external tables",
        "regionId": "az-eastus",
        "bucketName": "my-bucket",
        "externalCred": {
            "accountName": "mystorageaccount",
            "clientId": "00000000-0000-0000-0000-000000000000",
            "tenantId": "11111111-1111-1111-1111-111111111111"
        }
    }'
    ```

    応答は次の例のようになります。

    ```bash
    {
        "code": 0,
        "data": {
            "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
            "name": "analytics-azure"
        }
    }
    ```

    パラメーターの説明の詳細については、[Create Storage Integration](/reference/restful/create-storage-integration-v2) を参照してください。

</Procedures>

## 連携の管理\{#manage-integrations}

連携を追加した後、必要に応じてその詳細を表示したり、連携を削除したりできます。

![DN2GbaT6momqNzxZeLwc0fe2nuh](https://zdoc-images.s3.us-west-2.amazonaws.com/dn2gbat6momqnzxzelwc0fe2nuh.png "DN2GbaT6momqNzxZeLwc0fe2nuh")

<Procedures>

1. プロジェクトページで、左側のナビゲーションペインから **Integrations** を選択します。

1. 対象の連携をクリックし、**Actions** の下にある **...** をクリックします。

1. **View Details** または **Remove** をクリックします。

</Procedures>

### 連携 ID の取得\{#obtain-the-integration-id}

RESTful API を使用して、Zilliz Cloud と連携されているいずれかの AWS S3 バケットにバックアップファイルをエクスポートする必要がある場合は、**View Details** をクリックして連携の詳細を表示し、その連携 ID をコピーします。

または、次のコマンドを実行して連携 ID を取得することもできます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations?projectId=proj-xxxxxxxxxxxxxxxxxxxxxx" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

応答は次の例のようになります。

```bash
{
    "code": 0,
    "data": {
        "storageIntegrations": [
            {
                "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
                "name": "analytics-azure",
                "status": "ACTIVE",
                "message": "",
                "regionId": "az-eastus",
                "bucketName": "my-bucket"
            }
        ],
        "count": 1,
        "currentPage": 1,
        "pageSize": 10
    }
}
```

パラメーターの説明の詳細については、[List Storage Integrations](/reference/restful/list-storage-integrations-v2) を参照してください。

### 連携の詳細の表示\{#view-integration-details}

次のコマンドを使用して、連携の詳細を表示できます。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

応答は次の例のようになります。

```bash
{
    "code": 0,
    "data": {
        "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
        "name": "analytics-azure",
        "description": "Azure container for external tables",
        "status": "ACTIVE",
        "message": "",
        "regionId": "az-eastus",
        "bucketName": "my-bucket",
        "externalCred": {
            "accountName": "mystorageaccount",
            "clientId": "00000000-0000-0000-0000-000000000000",
            "tenantId": "11111111-1111-1111-1111-111111111111"
        },
        "createTime": "2024-07-30T16:49:50Z"
    }
}
```

パラメーターの説明の詳細については、[Describe Storage Integration](/reference/restful/describe-storage-integration-v2) を参照してください。

### ストレージ連携の削除\{#delete-storage-integration}

Zilliz Cloud コンソールで **Remove** をクリックする代わりに、次のコマンドを使用して不要なストレージ連携を削除できます。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request DELETE \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

応答は次の例のようになります。

```bash
{
    "code": 0,
    "data": {
        "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
        "name": "analytics-azure"
    }
}
```

パラメーターの説明の詳細については、[Delete Storage Integration](/reference/restful/delete-storage-integration-v2) を参照してください。

## トラブルシューティング\{#troubleshooting}

- **検証エラー:**

    連携の検証が失敗した場合は、次の点を確認してください。

    - Azure ストレージアカウントと Zilliz Cloud クラスターのリージョンが一致していること。

    - すべてのアプリケーション ID、テナント ID、資格情報の詳細が正しいこと。

- **権限の問題:**

    - Zilliz Cloud と Azure Portal の両方で必要な権限があることを確認してください。

    - ロールの構成直後に **AuthorizationPermissionMismatch** または同様の権限エラーが表示された場合は、待機してから再試行してください。Azure のロール割り当てが反映されるまで最大 10 分かかる場合があります。管理グループスコープが関係するまれなケースでは、反映に最大 12 時間かかることがあります。
