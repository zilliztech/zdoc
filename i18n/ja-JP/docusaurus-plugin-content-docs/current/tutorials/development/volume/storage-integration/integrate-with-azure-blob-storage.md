---
title: "Azure Blob Storage と統合する | Cloud"
slug: /integrate-with-azure-blob-storage
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、Azure Blob Storage と統合して、バックアップファイルや監査ログを指定したコンテナにエクスポートできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-azure-blob-storage
sidebar_label: "Azure Blob Storage"
sidebar_position: 3
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-azure-blob-storage/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Azure Blob Storage と統合する


Zilliz Cloud では、<a href="https://azure.microsoft.com/en-us/products/storage/blobs">Azure Blob Storage</a> と統合して、バックアップファイルや監査ログを指定したコンテナにエクスポートできます。

次の図は、Zilliz Cloud と Azure Portal で必要な手順を示しています。

![EFqDwDiAIhoOPXbvLBDcO7DrnJd](https://zdoc-images.s3.us-west-2.amazonaws.com/EFqDwDiAIhoOPXbvLBDcO7DrnJd.png)

## 事前準備\{#before-you-start}

- Zilliz Cloud を Azure Blob と統合するには、プロジェクトに対する **Organization Owner** または **Project Admin** のアクセス権が必要です。必要な権限がない場合は、Zilliz Cloud の管理者にお問い合わせください。

- Azure Portal への管理者アクセス権を持っていること。

## ステップ 1: Zilliz Cloud で統合を開始する\{#step-1-start-integration-on-zilliz-cloud}

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. プロジェクトページで、左側のナビゲーションペインから **Integrations** に移動します。

1. **Azure Blob Storage** セクションで、**+ Integration** をクリックします。

    ![Pxw7bG0keosOCDxfVdmcCC1rnBg](https://zdoc-images.s3.us-west-2.amazonaws.com/pxw7bg0keosocdxfvdmccc1rnbg.png "Pxw7bG0keosOCDxfVdmcCC1rnBg")

1. 表示されるダイアログボックスで、**Basic Settings** を入力します。

    - **Integration Name**: この統合の一意の名前（例: `container_for_backup`）。

    - **Integration Description** *（任意）*: この統合の説明（例: `for backupfile export`）。

    - **Bucket Permission**: この統合に必要なアクセスモードを選択します。

        - **Read only**: Zilliz Cloud がコンテナからデータを読み取ることのみを許可します。統合を外部テーブルやその他の読み取り専用のシナリオで使用する場合は、このモードを選択します。

        - **Read write**: Zilliz Cloud がコンテナの読み取りと書き込みを行うことを許可します。バックアップをエクスポートしたり、監査ログをコンテナに書き込んだりする場合は、このモードを選択します。

    次に、**Next** をクリックして続行します。

</Procedures>

## ステップ 2: Azure Portal でコンテナを作成する\{#step-2-create-a-container-on-azure-portal}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) にログインします。

1. 検索バーに **Storage accounts** と入力し、そのオプションを選択します。

    ![integrate-with-azure-blob-1](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-1.png "integrate-with-azure-blob-1")

1. **Storage accounts** ページで、既存のストレージアカウントを選択するか、**+ Create** をクリックして新しいアカウントを作成します。**Note:** ストレージアカウントは、Zilliz Cloud クラスターと同じリージョンに存在する必要があります。

    ![integrate-with-azure-blob-2](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-2.png "integrate-with-azure-blob-2")

1. ストレージアカウントの詳細ページで、**Data Storage** > **Containers** に移動し、**+ Container** をクリックします。

    ![S3Evbdfp1o5JWnxhCkEcUZktnme](https://zdoc-images.s3.us-west-2.amazonaws.com/s3evbdfp1o5jwnxhckecuzktnme.png "S3Evbdfp1o5JWnxhCkEcUZktnme")

1. 表示されるパネルで、コンテナ名を入力します。このコンテナ名は Zilliz Cloud コンソールで必要になるため、控えておいてください。

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、**Create Azure Blob Storage Container** ステップで設定を完了します。

    - **Zilliz Cloud クラスター Region**: Zilliz Cloud クラスターが存在するクラウドリージョンを選択します。

    - **Storage Account Name**: Azure ストレージアカウント名を入力します。

    - **Container Name**: 作成したコンテナの名前を入力します。

    次に、**Next** をクリックして続行します。

    ![integrate-with-azure-blob-3](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-3.png "integrate-with-azure-blob-3")

</Procedures>

## ステップ 3: アプリケーションを登録して認証情報を追加する\{#step-3-register-an-application-and-add-credential}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) に戻り、**App registrations** を検索して選択します。

    ![integrate-with-azure-blob-4](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-4.png "integrate-with-azure-blob-4")

1. **Application registrations** ページで、**+ New registration** をクリックします。

    ![integrate-with-azure-blob-5](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-5.png "integrate-with-azure-blob-5")

1. **Register an application** パネルで、アプリケーションの名前を入力し、他のフィールドはデフォルト設定のままにして、**Register** をクリックします。

    ![RLaubwh94oRrLqxf8R4cd3xvnPg](https://zdoc-images.s3.us-west-2.amazonaws.com/rlaubwh94orrlqxf8r4cd3xvnpg.png "RLaubwh94oRrLqxf8R4cd3xvnPg")

1. アプリケーションの **Overview** ページで、**Application (client) ID** と **Directory (tenant) ID** をコピーします。これらの値は Zilliz Cloud コンソールで必要になります。

    ![Dgwnbb77ToK38Vx8WHdcN2ylnSh](https://zdoc-images.s3.us-west-2.amazonaws.com/dgwnbb77tok38vx8whdcn2ylnsh.png "Dgwnbb77ToK38Vx8WHdcN2ylnSh")

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、**Register a New Application** ステップで、コピーした **Application (client) ID** と **Directory (tenant) ID** を入力します。

    また、Zilliz Cloud から提供される **Cluster Issuer URL**（クラスターの発行元 URL）、**Service Name**、**Service Account Name** も控えておいてください。これらの値は Azure Portal で必要になります。

1. [Azure Portal](https://portal.azure.com/#home) のアプリケーションページに戻ります。**Manage** > **Certificates & secrets** > **Federated credentials** に移動し、**Add credential** をクリックします。

    ![UGgmb9dKnoPlk9xtrFvcDl3Dnfd](https://zdoc-images.s3.us-west-2.amazonaws.com/uggmb9dknoplk9xtrfvcdl3dnfd.png "UGgmb9dKnoPlk9xtrFvcDl3Dnfd")

1. **Add a credential** パネルで、認証情報の設定を行います。

    - **Federated credential scenario**: **Kubernetes accessing Azure resources** を選択します。

    - **Cluster issuer URL**: Zilliz Cloud から提供されたクラスターの発行元 URL を入力します。

    - **Namespace**: **milvus-tool** に設定します。

    - **Service account name**: **milvus-bucket** に設定します。

    - **Name**: 任意の名前を入力します（例: わかりやすくするために **zilliz** を含めます）。

    - **Audience**: デフォルト値を使用します。

    次に、**Add** をクリックして認証情報を保存します。

    ![integrate-with-azure-blob-7](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-7.png "integrate-with-azure-blob-7")

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) に戻り、**Next** をクリックして続行します。

</Procedures>

## ステップ 4: ストレージアカウントのロール割り当てを追加する\{#step-4-add-storage-account-role-assignment}

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) で、**Access Control (IAM)** > **+ Add** > **Add role assignment** に移動します。

    ![integrate-with-azure-blob-6](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-6.png "integrate-with-azure-blob-6")

1. **Job function roles** タブで、**Storage Blob Delegator** ロールを選択します。

    ![BZ2lbDBZdoGylqxA0zwcsCvNnme](https://zdoc-images.s3.us-west-2.amazonaws.com/bz2lbdbzdogylqxa0zwcscvnnme.png "BZ2lbDBZdoGylqxA0zwcsCvNnme")

1. **Members** タブで、ロールを割り当てる登録済みのアプリケーションを選択します。

    ![SbSgbe9tzo45z3xtKLicm64ingc](https://zdoc-images.s3.us-west-2.amazonaws.com/sbsgbe9tzo45z3xtklicm64ingc.png "SbSgbe9tzo45z3xtKLicm64ingc")

1. **Review + assign** タブで、**Review + assign** をクリックして確認します。

</Procedures>

## ステップ 5: コンテナのロール割り当てを追加する\{#step-5-add-container-role-assignment}

[ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で選択した **Bucket Permission** に基づいて、登録済みのアプリケーションに、対応するコンテナスコープのロールを割り当てます。

<Procedures>

1. [Azure Portal](https://portal.azure.com/#home) で、[ステップ 2](./integrate-with-azure-blob-storage#step-2-create-a-container-on-azure-portal) で作成したコンテナを含むストレージアカウントに移動します。

1. **Data storage** の下の **Containers** に移動し、対象のコンテナを選択します。

1. 左側のナビゲーションペインから **Access Control (IAM)** を選択し、**+ Add** > **Add role assignment** をクリックします。

1. **Job function roles** タブで、[ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で選択したアクセスモードに応じて、次のいずれかのロールを選択します。

    - [ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で **Read only** を選択した場合は、**Storage Blob Data Reader** を選択します。

    - [ステップ 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud) で **Read write** を選択した場合は、**Storage Blob Data Contributor** を選択します。

    ![NsGcbvXTvojt4OxAnBGcqKNhnad](https://zdoc-images.s3.us-west-2.amazonaws.com/nsgcbvxtvojt4oxanbgcqknhnad.png "NsGcbvXTvojt4OxAnBGcqKNhnad")

1. **Members** タブで、ロールを割り当てる登録済みのアプリケーションを選択します。

1. **Review + assign** タブで、**Review + assign** をクリックして確認します。

</Procedures>

## ステップ 6: 統合を検証して作成する\{#step-6-validate-and-create-integration}

<Procedures>

1. コンテナとロールの割り当て設定が有効であることを確認するには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/login) で **Validate Integration** をクリックします。

    <Admonition type="info" title="Notes">

    検証は、Azure のロール割り当ての反映に時間がかかるため、完了するまでに最大で約 10 分かかる場合があります。

    </Admonition>

1. 検証が成功したら、**Create** をクリックして統合を確定します。

</Procedures>

Azure Blob Storage と Zilliz Cloud の統合が完了し、バックアップファイルをエクスポートできるようになりました。詳細については、[Export Backup Files](/docs/export-backup-files) を参照してください。

## プログラムでストレージ統合を作成する\{#create-storage-integration-programmatically}

Zilliz Cloud コンソールでの操作に代えて、プログラムからストレージ統合を作成することもできます。

<Procedures>

1. コンテナを作成します。

    詳細については、上記の [Azure Portal でコンテナを作成する](./integrate-with-gcp#step-3-create-a-bucket-in-google-admin-console) または [Create Container](https://learn.microsoft.com/en-us/rest/api/storageservices/create-container?tabs=microsoft-entra-id) API ドキュメントを参照してください。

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

    上記のリクエストにより、GCP 管理コンソールで権限とロールを作成するために必要な認証情報が生成されます。

    レスポンスの例は以下の通りです。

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

1. 返された `clusterIssuerUrl`、`namespace`、`serviceAccountName` を使用して、アプリケーションを登録し、認証情報を追加します。

    詳細については、[アプリケーションを登録して認証情報を追加する](./integrate-with-azure-blob-storage#step-3-register-an-application-and-add-credential) を参照してください。

1. 取得した認証情報を検証します。

    リクエストでは、`externalCred.accountName` にポータルに表示される Azure ストレージアカウント名を設定し、`externalCred.clientId` と `externalCred.tenantId` には、アプリケーションの登録時に控えた値を設定します。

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

    検証が成功した場合のレスポンスは以下の通りです。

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

1. ストレージ統合を作成します。

    このリクエストは、`description` が追加されている点を除き、検証リクエストとほとんどのパラメーターを共有します。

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

    レスポンスは以下の通りです。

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

## 統合を管理する\{#manage-integrations}

統合を追加すると、必要に応じてその詳細を表示したり、統合を削除したりできます。

![DN2GbaT6momqNzxZeLwc0fe2nuh](https://zdoc-images.s3.us-west-2.amazonaws.com/dn2gbat6momqnzxzelwc0fe2nuh.png "DN2GbaT6momqNzxZeLwc0fe2nuh")

<Procedures>

1. プロジェクトページで、左側のナビゲーションペインから **Integrations** に移動します。

1. 対象の統合をクリックし、**Actions** の下にある **...** をクリックします。

1. **View Details** または **Remove** をクリックします。

</Procedures>

### 統合 ID を取得する\{#obtain-the-integration-id}

RESTful API を使用して、Zilliz Cloud と統合された AWS S3 バケットのいずれかにバックアップファイルをエクスポートする必要がある場合は、**View Details** をクリックして統合の詳細を表示し、その統合 ID をコピーします。

または、次のコマンドを実行して統合 ID を取得することもできます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations?projectId=proj-xxxxxxxxxxxxxxxxxxxxxx" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

レスポンスは以下の通りです。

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

### 統合の詳細を表示する\{#view-integration-details}

次のコマンドを使用して、統合の詳細を表示できます。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

レスポンスは以下の通りです。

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

### ストレージ統合を削除する\{#delete-storage-integration}

Zilliz Cloud コンソールで **Remove** をクリックする代わりに、次のコマンドを使用して不要なストレージ統合を削除できます。

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request DELETE \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

レスポンスは以下の通りです。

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

    統合の検証に失敗した場合は、次の点を確認してください。

    - Azure ストレージアカウントと Zilliz Cloud クラスターのリージョンが一致していること。

    - すべてのアプリケーション ID、テナント ID、および認証情報の詳細が正しいこと。

- **権限の問題:**

    - Zilliz Cloud と Azure Portal の両方で、必要な権限があることを確認してください。

    - ロールを構成した直後に **AuthorizationPermissionMismatch** または同様の権限エラーが発生した場合は、待機して再試行してください。Azure のロール割り当ての反映には最大 10 分かかることがあり、管理グループのスコープが関与するまれなケースでは、反映に最大 12 時間かかることがあります。

