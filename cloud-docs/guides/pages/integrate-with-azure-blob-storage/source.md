---
title: "Integrate with Azure Blob Storage"
---

# Integrate with Azure Blob Storage

<include target="saas">

Zilliz Cloud allows you to integrate with <a href="https://azure.microsoft.com/en-us/products/storage/blobs">Azure Blob Storage</a> to export backup files or audit logs to designated containers.

The following digram illustrates the necessary steps on Zilliz Cloud and Azure Portal.

![EFqDwDiAIhoOPXbvLBDcO7DrnJd](https://zdoc-images.s3.us-west-2.amazonaws.com/EFqDwDiAIhoOPXbvLBDcO7DrnJd.png)

## Before you start

- To integrate Zilliz Cloud with Azure Blob, you must have **Organization Owner** or **Project Admin** access to the project. If you do not have necessary permissions, contact your Zilliz Cloud administrator.

- You have administrative access to the Azure Portal.

## Step 1: Start integration on Zilliz Cloud

<Procedures>

1. Log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login).

1. On your project page, navigate to **Integrations** from the left-side navigation pane.

1. Under the **Azure Blob Storage** section, click **+ Integration**.

    ![Pxw7bG0keosOCDxfVdmcCC1rnBg](https://zdoc-images.s3.us-west-2.amazonaws.com/pxw7bg0keosocdxfvdmccc1rnbg.png "Pxw7bG0keosOCDxfVdmcCC1rnBg")

1. In the dialog box that appears, complete **Basic Settings**:

    - **Integration Name**: A unique name for this integration (e.g., `container_for_backup`).

    - **Integration Description** *(optional)*: A description for this integration (e.g., `for backupfile export`).

    - **Bucket Permission**: Select the required access mode for this integration.

        - **Read only**: Allows Zilliz Cloud to read data from the container only. Choose this mode if the integration is used for external tables or other read-only scenarios.

        - **Read write**: Allows Zilliz Cloud to read from and write to the container. Choose this mode if you want to export backups or write audit logs to the container.

    Then, click **Next** to proceed.

</Procedures>

## Step 2: Create a container on Azure Portal

<Procedures>

1. Log in to [Azure Portal](https://portal.azure.com/#home).

1. In the search bar, type **Storage accounts** and select the option.

    ![integrate-with-azure-blob-1](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-1.png "integrate-with-azure-blob-1")

1. On the **Storage accounts** page, choose an existing storage account or click **+ Create** to set up a new one. **Note:** The storage account must be in the same region as your Zilliz Cloud cluster.

    ![integrate-with-azure-blob-2](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-2.png "integrate-with-azure-blob-2")

1. On the storage account details page, go to **Data Storage** > **Containers** and click **+ Container**.

    ![S3Evbdfp1o5JWnxhCkEcUZktnme](https://zdoc-images.s3.us-west-2.amazonaws.com/s3evbdfp1o5jwnxhckecuzktnme.png "S3Evbdfp1o5JWnxhCkEcUZktnme")

1. On the panel that appears, enter a container name. Make a note of this container name as this will be required in the Zilliz Cloud console.

1. Return to the [Zilliz Cloud console](https://cloud.zilliz.com/login) and complete settings in the **Create Azure Blob Storage Container** step:

    - **Zilliz Cloud Cluster Region**: Select the cloud region where your Zilliz Cloud cluster resides.

    - **Storage Account Name**: Enter your Azure storage account name.

    - **Container Name**: Enter the name of the container you created.

    Then, click **Next** to proceed.

    ![integrate-with-azure-blob-3](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-3.png "integrate-with-azure-blob-3")

</Procedures>

## Step 3: Register an application and add credential

<Procedures>

1. Return to [Azure Portal](https://portal.azure.com/#home), search for **App registrations**, and select it.

    ![integrate-with-azure-blob-4](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-4.png "integrate-with-azure-blob-4")

1. On the **Application registrations** page, click **+ New registration**.

    ![integrate-with-azure-blob-5](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-5.png "integrate-with-azure-blob-5")

1. In the **Register an application** panel, enter a name for the application, keep the default settings for other fields, then click **Register**.

    ![RLaubwh94oRrLqxf8R4cd3xvnPg](https://zdoc-images.s3.us-west-2.amazonaws.com/rlaubwh94orrlqxf8r4cd3xvnpg.png "RLaubwh94oRrLqxf8R4cd3xvnPg")

1. On the **Overview** page of the application, copy **Application (client) ID** and **Directory (tenant) ID**. These values will be needed in the Zilliz Cloud console.

    ![Dgwnbb77ToK38Vx8WHdcN2ylnSh](https://zdoc-images.s3.us-west-2.amazonaws.com/dgwnbb77tok38vx8whdcn2ylnsh.png "Dgwnbb77ToK38Vx8WHdcN2ylnSh")

1. Return to the [Zilliz Cloud console](https://cloud.zilliz.com/login) and input the copied **Application (client) ID** and **Directory (tenant) ID** in the **Register a New Application** step.

    Also, make a note of the **Cluster Issuer URL**, **Service Name**, and **Service Account Name** provided by Zilliz Cloud. These values will be required in Azure Portal.

1. Navigate back to your application’s page in [Azure Portal](https://portal.azure.com/#home). Go to **Manage** > **Certificates & secrets** > **Federated credentials**, then click **Add credential**.

    ![UGgmb9dKnoPlk9xtrFvcDl3Dnfd](https://zdoc-images.s3.us-west-2.amazonaws.com/uggmb9dknoplk9xtrfvcdl3dnfd.png "UGgmb9dKnoPlk9xtrFvcDl3Dnfd")

1. On the **Add a credential** panel, configure credential settings:

    - **Federated credential scenario**: Select **Kubernetes accessing Azure resources**.

    - **Cluster issuer URL**: Enter the value provided by Zilliz Cloud.

    - **Namespace**: Set to **milvus-tool**.

    - **Service account name**: Set to **milvus-bucket**.

    - **Name**:  Enter a custom name (e.g., include **zilliz** for clarity).

    - **Audience**:  Use the default value.

    Then, click **Add** to save the credential.

    ![integrate-with-azure-blob-7](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-7.png "integrate-with-azure-blob-7")

1. Return to the [Zilliz Cloud console](https://cloud.zilliz.com/login), then click **Next** to proceed.

</Procedures>

## Step 4: Add Storage Account role assignment

<Procedures>

1. In the [Azure Portal](https://portal.azure.com/#home),  go to **Access Control (IAM)** > **+ Add** > **Add role assignment**.

    ![integrate-with-azure-blob-6](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-azure-blob-6.png "integrate-with-azure-blob-6")

1. On the **Job function roles** tab, choose the **Storage Blob Delegator** role.

    ![BZ2lbDBZdoGylqxA0zwcsCvNnme](https://zdoc-images.s3.us-west-2.amazonaws.com/bz2lbdbzdogylqxa0zwcscvnnme.png "BZ2lbDBZdoGylqxA0zwcsCvNnme")

1. On the **Members** tab, select your registered application to assign the role.

    ![SbSgbe9tzo45z3xtKLicm64ingc](https://zdoc-images.s3.us-west-2.amazonaws.com/sbsgbe9tzo45z3xtklicm64ingc.png "SbSgbe9tzo45z3xtKLicm64ingc")

1. On the **Review + assign** tab, click **Review + assign** to confirm.

</Procedures>

## Step 5: Add Container role assignment

Based on the **Bucket Permission** selected in [Step 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud), assign the corresponding container-scoped role to the registered application.

<Procedures>

1. In the [Azure Portal](https://portal.azure.com/#home), navigate to the storage account that contains the container you created in [Step 2](./integrate-with-azure-blob-storage#step-2-create-a-container-on-azure-portal).

1. Go to **Containers** under **Data storage**, then select the target container.

1. Select **Access Control (IAM)** from the left-side navigation pane, then click **+ Add** > **Add role assignment**.

1. On the **Job function roles** tab, choose one of the following roles according to the access mode selected in [Step 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud):

    - If you selected **Read only** in [Step 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud), choose **Storage Blob Data Reader**.

    - If you selected **Read write** in [Step 1](./integrate-with-azure-blob-storage#step-1-start-integration-on-zilliz-cloud), choose **Storage Blob Data Contributor**.

    ![NsGcbvXTvojt4OxAnBGcqKNhnad](https://zdoc-images.s3.us-west-2.amazonaws.com/nsgcbvxtvojt4oxanbgcqknhnad.png "NsGcbvXTvojt4OxAnBGcqKNhnad")

1. On the **Members** tab, select your registered application to assign the role.

1. On the **Review + assign** tab, click **Review + assign** to confirm.

</Procedures>

## Step 6: Validate and create integration

<Procedures>

1. In the [Zilliz Cloud console](https://cloud.zilliz.com/login), click **Validate Integration** to verify that the container and role assignment settings are valid.

    <Admonition type="info" title="Notes">

    Validation can take up to approximately 10 minutes to complete because Azure role assignments will take time to propagate.

    </Admonition>

1. Once validation is successful, click **Create** to finalize the integration.

</Procedures>

Your Azure Blob Storage is now integrated with Zilliz Cloud for exporting backup files. For more information, refer to  [Export Backup Files](/docs/export-backup-files).

## Create storage integration programmatically

As an alternative to working on Zilliz Cloud console, you can also programmatically create the storage integration.

<Procedures>

1. Create a container.

    For details, refer to [Create a container on Azure Portal](./integrate-with-gcp#step-3-create-a-bucket-in-google-admin-console) above or the [Create Container](https://learn.microsoft.com/en-us/rest/api/storageservices/create-container?tabs=microsoft-entra-id) API doc.

1. Generate authentication materials.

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

    The above request generates the necessary credentials for you to create permissions and roles on the GCP admin console.

    A possible response is as follows:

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

    For details on parameter descriptions, refer to [Generate Storage Integration Authorization Materials](/reference/restful/generate-storage-integration-authorization-materials-v2).

1. Use the returned `clusterIssuerUrl`, `namespace`, and `serviceAccountName` to register an application and add credentials.

    For details, refer to [Register an application and add credentials](./integrate-with-azure-blob-storage#step-3-register-an-application-and-add-credential).

1. Validate the obtained credentials.

    In the request, set `externalCred.accountName` to your Azure storage account name displayed on the portal, and `externalCred.clientId` and `externalCred.tenantId` to those noted down when you register the application.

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

    A validation success response is as follows:

    ```bash
    {
        "code": 0,
        "data": {
            "success": true,
            "message": ""
        }
    }
    ```

    For details on parameter descriptions, refer to [Validate Storage Integration](/reference/restful/validate-storage-integration-v2).

1. Create storage integration.

    This request shares the most of the parameters as those of the validation request with an addition of `description`.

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

    The response is similar to the following:

    ```bash
    {
        "code": 0,
        "data": {
            "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
            "name": "analytics-azure"
        }
    }
    ```

    For details on parameter descriptions, refer to [Create Storage Integration](/reference/restful/create-storage-integration-v2).

</Procedures>

## Manage integrations

Once the integration is added, you can view its details or remove the integration as needed.

![DN2GbaT6momqNzxZeLwc0fe2nuh](https://zdoc-images.s3.us-west-2.amazonaws.com/dn2gbat6momqnzxzelwc0fe2nuh.png "DN2GbaT6momqNzxZeLwc0fe2nuh")

<Procedures>

1. On your project page, navigate to **Integrations** from the left-side navigation pane.

1. Click on your target integration, click on **...** Under **Actions**.

1. Click on **View Details** or **Remove**.

</Procedures>

### Obtain the integration ID

If you need to use the RESTful API to export backup files to one of your AWS S3 buckets integrated with Zilliz Cloud, click **View Details** to display the details of an integration and copy its integration ID.

Alternatively, you can obtain the integration ID by running the following command.

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations?projectId=proj-xxxxxxxxxxxxxxxxxxxxxx" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

The response is similar to the following:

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

For details on parameter descriptions, refer to [List Storage Integrations](/reference/restful/list-storage-integrations-v2).

### View integration details

You can use the following command to view integration details

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request GET \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

The response is similar to the following:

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

For details on parameter descriptions, refer to [Describe Storage Integration](/reference/restful/describe-storage-integration-v2).

### Delete storage integration

As an alternative method for clicking **Remove** on the Zilliz Cloud console. You can use the following command to delete unnecessary storage integration.

```bash
export integrationId="integ-xxxxxxxxxxxxxxxxxxx"

curl --request DELETE \
--url "${BASE_URL}/v2/storageIntegrations/${integrationId}" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json"
```

The response is similar to the following:

```bash
{
    "code": 0,
    "data": {
        "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
        "name": "analytics-azure"
    }
}
```

For details on parameter descriptions, refer to [Delete Storage Integration](/reference/restful/delete-storage-integration-v2).

## Troubleshooting

- **Validation Errors:**

    If integration validation fails, check that:

    - The Azure Storage account and Zilliz Cloud cluster regions match.

    - All Application IDs, tenant IDs, and credential details are correct.

- **Permission Issues:**

    - Verify that you have the necessary permissions in both Zilliz Cloud and Azure Portal.

    - If you see an **AuthorizationPermissionMismatch** or similar permission error immediately after configuring roles, wait and retry. Azure role assignments can take up to 10 minutes to propagate; in rare cases involving management-group scope, propagation can take up to 12 hours.

</include>

<include target="paas">

This page explains how to authorize a Zilliz Cloud Azure BYOC-I project to access an external Azure Blob Storage container. You register a Microsoft Entra application, establish a federated trust with the BYOC-I AKS workload, and grant the application data access to the target container.

<Admonition type="info" title="Notes">

The integration uses an AKS OIDC federated credential. Copy the issuer URL, Kubernetes namespace, and service account name generated by Zilliz Cloud. Do not create or enter a client secret.

</Admonition>

## Access flow

![K4hUwhijuhUI53bwjsycm3vGnFg](https://zdoc-images.s3.us-west-2.amazonaws.com/K4hUwhijuhUI53bwjsycm3vGnFg.png)

## Before you start

Ensure that:

- Your Azure BYOC-I data plane is running.

- You have Organization Owner or Project Admin access to the Zilliz Cloud project.

- You can register an application and add federated credentials in the target Microsoft Entra tenant.

- You can create Azure role assignments at the target storage scope.

- The storage account is in the same Azure Region as the BYOC-I data plane that will use the integration.

<Admonition type="info" title="Notes">

A storage integration is Region-specific. If your project has data planes in multiple Regions, configure a separate storage account or container integration for each Region.

</Admonition>

## Step 1: Start the integration in Zilliz Cloud

<Procedures>

1. Log in to the [Zilliz Cloud console](https://cloud.zilliz.com).

1. Open your Azure BYOC-I project and select **Integrations** in the left navigation.

1. Under **Azure Blob Storage**, click **+ Integration**.

1. Enter a unique **Integration Name** and, optionally, an **Integration Description**.

1. Click **Next**.

</Procedures>

## Step 2: Specify the external storage account and container

<Procedures>

1. In **Region**, select the Region of the BYOC-I data plane that will access the container.

1. Open [Storage accounts](https://portal.azure.com/#browse/Microsoft.Storage/StorageAccounts) in the Azure portal.

1. Select an existing storage account in the same Region, or create one.

1. Under **Data storage > Containers**, select an existing container or create one.

1. Return to Zilliz Cloud and enter the exact **Storage Account Name** and **Container Name**. Do not enter a Blob endpoint URL or path.

1. Click **Next**.

</Procedures>

## Step 3: Register an application and add a federated credential

<Procedures>

1. Open **Microsoft Entra ID > App registrations** in the Azure portal and click **+ New registration**.

1. Enter a recognizable name for the integration. A redirect URI is not required.

1. Copy the **Application (client) ID** and **Directory (tenant) ID**, and enter them in Zilliz Cloud.

1. In the application, select **Certificates & secrets > Federated credentials > + Add credential**.

1. For **Federated credential scenario**, select **Kubernetes accessing Azure resources**.

1. Copy the following values from Zilliz Cloud. Keep the audience set to `api://AzureADTokenExchange`.

    | Azure field | Value from Zilliz Cloud |
    | --- | --- |
    | Cluster issuer URL | `<CLUSTER_ISSUER_URL>` |
    | Namespace | `<NAMESPACE>` |
    | Service account name | `<SERVICE_ACCOUNT_NAME>` |

    ```plaintext
    Issuer
    <CLUSTER_ISSUER_URL>

    Subject
    system:serviceaccount:<NAMESPACE>:<SERVICE_ACCOUNT_NAME>

    Audience
    api://AzureADTokenExchange
    ```

1. Enter a name for the federated credential and click **Add**.

    <Admonition type="info" title="Notes">

    A different issuer URL, namespace, service account name, tenant ID, client ID, or audience prevents Microsoft Entra from exchanging the workload token.

    </Admonition>

</Procedures>

## Step 4: Grant the application access to Blob Storage

<Procedures>

1. In the Azure portal, open the target **container** and select **Access Control (IAM)**.

1. Click **+ Add > Add role assignment**.

1. On the **Role** tab, select **Job function roles**, search for **Storage Blob Data Contributor**, and click **Next**.

1. On the **Members** tab, choose **User, group, or service principal**. Select the application registered in step 3.

1. Click **Review + assign**.

    | Setting | Required value |
    | --- | --- |
    | Role | **Storage Blob Data Contributor** |
    | Member | The Microsoft Entra application created for this integration |
    | Scope | The target Blob Storage container, following the current Zilliz Cloud console flow |

</Procedures>

## Step 5: Validate and add the integration

<Procedures>

1. Return to Zilliz Cloud and click **Validate Integration**.

1. If you created the role assignment recently, allow time for Azure RBAC propagation and retry validation.

1. When the status changes to **Successful**, click **Add**. The Azure Blob Storage integration is now available to supported workflows in the same Zilliz Cloud project and Region.

    <Admonition type="info" title="Notes">

    To verify workload identity and write access, validation uploads a zero-byte object named `.zilliz-verify-access` to the target container.

    </Admonition>

</Procedures>

## Security recommendations

- Create a dedicated Microsoft Entra application and federated credential for this integration.

- Do not create a client secret or certificate. The integration uses AKS OIDC workload identity.

- Grant **Storage Blob Data Contributor** at the narrowest scope supported by the current integration flow.

- Keep anonymous Blob access disabled.

- If Azure Policy, a resource lock, a storage firewall, private endpoints, or a customer-managed key applies, verify that the BYOC-I data plane can still reach and use the container.

## Troubleshooting

| Validation result | Likely cause | What to check |
| --- | --- | --- |
| `AADSTS70021` or no matching federated identity record | The issuer, subject, or audience does not match the AKS service account token. | Copy the issuer URL, namespace, and service account name again from Zilliz Cloud. Confirm the audience is `api://AzureADTokenExchange`. |
| `AuthorizationPermissionMismatch` or HTTP 403 | The role is missing, scoped incorrectly, or Azure RBAC has not propagated. | Confirm **Storage Blob Data Contributor** is assigned to the application's service principal at the target storage scope. |
| Container not found | The storage account or container name is incorrect. | Enter names only, without `https://`, `.blob.core.windows.net`, or a blob path. |
| Authentication succeeds but storage is unreachable | A storage firewall, private endpoint, DNS configuration, or network policy blocks access. | Verify connectivity from the selected BYOC-I data plane to the storage account endpoint. |

</include>
