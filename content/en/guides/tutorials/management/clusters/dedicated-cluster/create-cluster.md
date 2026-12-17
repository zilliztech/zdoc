---
title: "Create Cluster | Cloud"
slug: /create-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "A Dedicated cluster provides isolated, reserved environments for production workloads that demand consistent and predictable performance. This option is ideal for sustained high-throughput and latency-sensitive applications. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-cluster
sidebar_label: "Create Cluster"
sidebar_position: 29
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Create Cluster

A Dedicated cluster provides isolated, reserved environments for production workloads that demand consistent and predictable performance. This option is ideal for sustained high-throughput and latency-sensitive applications.

<Admonition type="info" title="Notes">

This topic describes how to create a Dedicated cluster. To create a Free or Serverless cluster, see [Free & Serverless Clusters](./free-and-serverless-clusters).

</Admonition>

## Prerequisites\{#prerequisites}

Ensure:

- Registration with Zilliz Cloud. Refer to Register with Zilliz Cloud.



- Ownership of the organization or project where the cluster is to be established. For details on roles and permissions, see Access Control Explained.

## Create a Dedicated cluster\{#create-a-dedicated-cluster}

<NextChannel action="exclude">

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

The following demo shows how to create a **Dedicated** cluster.

<Supademo id="cmhixsdvu030hxj0imafwl2av" title=""  />

<Procedures>

1. Enter your target project and then click on **Real-Time Serving**.

1. Click on **Create Cluster**.

1. Choose the cluster deployment option and then configure the cluster.

    You need to configure the following information of the Dedicated cluster.

    | **Parameter** | **Description** |
    | --- | --- |
    | **Cluster Name** | Assign a unique identifier for your cluster. |
    | **Cluster Description (optional)** | Enter the description of your cluster, up to 255 characters. |
    | **Milvus Version** | Select a Milvus version for your Dedicated cluster. The stable (**GA**) version is selected by default and is recommended for production workloads. To try new features, select a version labeled **Public Preview**, which is suitable for evaluation and non-critical production workloads. Features may change before general availability. |
    | **Cluster Type** | Select a cluster type that aligns with your cluster's performance requirements. For more information, refer to [Select the Right Cluster Type](./cu-types-explained). |
    | **Query CU** | Select the number of query CUs of the cluster. For organizations created with a personal email address, the maximum query CU size for a Dedicated cluster is 32, even if a payment method is configured.<br/>If you are creating a cluster in an Enterprise project, auto-scaling is enabled by default. You can configure the minimum and maximum number of Query CUs for auto-scaling by entering values in the input boxes or dragging the slider. For details about auto-scaling, see [Auto-scaling](./auto-scaling). |
    | **Backup Policy (optional)** | Decide the automatic backup policy for the cluster to create. For more details about the backup policy, see [Schedule Automatic Backups](./schedule-automatic-backups). |
    | **Replica** | The number of replicas of the cluster. |

    <Admonition type="info" title="Notes">

    - The stable (GA) Milvus version is selected by default. To try new features, select a public preview version. After creation, the cluster cannot be downgraded to an earlier Milvus version.

    - Use an SDK version compatible with your cluster’s Milvus version. For details, see [Install SDKs](./install-sdks).

    - Milvus 3.0 clusters cannot be converted to [global clusters](./global-cluster-explained). If you plan to convert the cluster to a global cluster, select Milvus 2.6.

    - Public preview versions are suitable for evaluation and non-critical production workloads. Features may change before general availability.

    </Admonition>

1. Click on **Create Cluster**.

</Procedures>

While the cluster is being created, you need to save the cluster credentials (user and password) which will be shown only once.

When the cluster status turns into "Running", the cluster is created successfully. You can then copy the cluster endpoint and token and use them to [connect](./connect-to-clusters) to the cluster.

</TabItem>

<TabItem value="Bash">

- **Create a Dedicated cluster with the default Milvus version**

    By default, Zilliz Cloud creates a Dedicated cluster with the stable (GA) Milvus version. You do not need to specify a Milvus version in your request.

    Your request should resemble the following example. Replace `YOUR_API_KEY` with your API key. For further details, see [Create Dedicated Cluster](/reference/restful/create-dedicated-cluster-v2).

    ```json
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
    --url "${BASE_URL}/v2/clusters/createDedicated" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "clusterName": "Cluster-05",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "aws-us-west-2",
        "plan": "Standard",
        "cuType": "Performance-optimized",
        "cuSize": 1,
        "description": "A cluster for vector search workloads."
    }'
    ```

    In the command above,

    - `TOKEN`: The API key used to authenticate requests.

    - `clusterName`: The name of the cluster to create.

    - `projectId`: The ID of the project in which you want to create a cluster. To list project IDs, call the [List Projects](/reference/restful/list-projects-v2) operation.

    - `regionId`: The ID of the cloud region where you want to create a cluster. To obtain available cloud region IDs, call the [List Cloud Regions](/reference/restful/list-cloud-regions-v2) operation.

    - `cuType`: The type of the cluster. Valid values: Performance-optimized, Capacity-optimized, and Tiered-storage.

    - `cuSize`: The number of query CUs used for the cluster. Value range: 1 to 2,048. For organizations created with a personal email address, the maximum query CU size for a Dedicated cluster is 32, even if a payment method is configured.

    - `description` (optional): Description of the cluster.

    The following is an example output.

    ```json
    {
        "code": 0,
        "data": {
            "clusterId": "inxx-xxxxxxxxxxxxxxx",
            "username": "db_admin",
            "password": "****************",
            "prompt": "successfully submitted, cluster is being created. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK with the admin account and the initial password you specified."
        }
    }
    ```

- **Create a Dedicated cluster with a specific Milvus version**

    To try new features available in a public preview version or match the Milvus version of a source cluster for data migration, you can select a specific Milvus version when creating a Dedicated cluster.

    <Procedures>

    1. Retrieve the available Milvus versions using **List Cluster Version Options**.

        ```bash
        export TOKEN="YOUR_API_KEY"

        curl --request GET \
             --url "https://api.cloud.zilliz.com/v2/clusters/versions?regionId=gcp-us-west1" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json"
        ```

        Example response:

        ```json
        {
          "code": 0,
          "data": [
            {
              "regionId": "gcp-us-west1",
              "versions": [
                {"milvusVersion": "2.6.x", "channel": "GA"},
                {"milvusVersion": "3.0.x", "channel": "PUBLIC_PREVIEW"}
              ]
            }
          ]
        }
        ```

    1. Select a version object returned for the target region, then specify it in your cluster creation request. Replace the example with an available option.

        ```bash
        curl --request POST \
             --url "https://api.cloud.zilliz.com/v2/clusters/createDedicated" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json" \
             --header "Content-Type: application/json" \
             --data-raw '{
               "clusterName": "my-preview-cluster",
               "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
               "regionId": "gcp-us-west1",
               "plan": "Enterprise",
               "cuType": "Performance-optimized",
               "cuSize": 1,
               "version": {
                 "milvusVersion": "3.0.x",
                 "channel": "PUBLIC_PREVIEW"
               }
             }'
        ```

        - `version.milvusVersion`: The Milvus version family returned by the query, with `x` as the patch placeholder, for example `3.0.x`.

        - `version.channel`: The release channel returned by the query: `GA` or `PUBLIC_PREVIEW`.

    </Procedures>

    <Admonition type="info" title="Notes">

    - The stable (GA) Milvus version is selected by default. To try new features, select a public preview version. After creation, the cluster cannot be downgraded to an earlier Milvus version.

    - Use an SDK version compatible with your cluster’s Milvus version. For details, see [Install SDKs](./install-sdks).

    - Milvus 3.0 clusters cannot be converted to [global clusters](./global-cluster-explained). If you plan to convert the cluster to a global cluster, select Milvus 2.6.

    - Public preview versions are suitable for evaluation and non-critical production workloads. Features may change before general availability.

    </Admonition>

</TabItem>

</Tabs>

</NextChannel>

<NextChannel action="include">

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

The following demo shows how to create a **Dedicated** cluster.

<Supademo id="cmhixsdvu030hxj0imafwl2av" title=""  />

<Procedures>

1. Enter your target project and then click on **Real-Time Serving**.

1. Click on **Create Cluster**.

1. Choose the cluster deployment option and then configure the cluster.

    You need to configure the following information of the Dedicated cluster.

    | **Parameter** | **Description** |
    | --- | --- |
    | **Cluster Name** | Assign a unique identifier for your cluster. |
    | **Cluster Description (optional)** | Enter the description of your cluster, up to 255 characters. |
    | **Milvus Version** | Select a Milvus version for your Dedicated cluster. The stable (**GA**) version is selected by default and is recommended for production workloads. To try new features, select a version labeled **Public Preview**, which is suitable for evaluation and non-critical production workloads. Features may change before general availability. Customer-managed encryption keys (CMEK) are not supported on clusters running Milvus 3.0.x. |
    | **Cluster Type** | Select a cluster type that aligns with your cluster's performance requirements. For more information, refer to [Select the Right Cluster Type](./cu-types-explained). |
    | **Query CU** | Select the number of query CUs of the cluster. For organizations created with a personal email address, the maximum query CU size for a Dedicated cluster is 32, even if a payment method is configured.<br/>If you are creating a cluster in an Enterprise project, auto-scaling is enabled by default. You can configure the minimum and maximum number of Query CUs for auto-scaling by entering values in the input boxes or dragging the slider. For details about auto-scaling, see [Auto-scaling](./auto-scaling). |
    | **Backup Policy (optional)** | Decide the automatic backup policy for the cluster to create. For more details about the backup policy, see [Schedule Automatic Backups](./schedule-automatic-backups). |
    | **Replica** | The number of replicas of the cluster. |

    <Admonition type="info" title="Notes">

    - The stable (GA) Milvus version is selected by default. To try new features, select a public preview version. After creation, the cluster cannot be downgraded to an earlier Milvus version.

    - Use an SDK version compatible with your cluster’s Milvus version. For details, see [Install SDKs](./install-sdks).

    - Milvus 3.0 clusters cannot be converted to [global clusters](./global-cluster-explained). If you plan to convert the cluster to a global cluster, select Milvus 2.6.

    - Public preview versions are suitable for evaluation and non-critical production workloads. Features may change before general availability.

    </Admonition>

1. Click on **Create Cluster**.

</Procedures>

While the cluster is being created, you need to save the cluster credentials (user and password) which will be shown only once.

When the cluster status turns into "Running", the cluster is created successfully. You can then copy the cluster endpoint and token and use them to [connect](./connect-to-clusters) to the cluster.

</TabItem>

<TabItem value="Bash">

- **Create a Dedicated cluster with the default Milvus version**

    By default, Zilliz Cloud creates a Dedicated cluster with the stable (GA) Milvus version. You do not need to specify a Milvus version in your request.

    Your request should resemble the following example. Replace `YOUR_API_KEY` with your API key. For further details, see [Create Dedicated Cluster](/reference/restful/create-dedicated-cluster-v2).

    ```json
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
    --url "${BASE_URL}/v2/clusters/createDedicated" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "clusterName": "Cluster-05",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "aws-us-west-2",
        "plan": "Standard",
        "cuType": "Performance-optimized",
        "cuSize": 1,
        "description": "A cluster for vector search workloads."
    }'
    ```

    In the command above,

    - `TOKEN`: The API key used to authenticate requests.

    - `clusterName`: The name of the cluster to create.

    - `projectId`: The ID of the project in which you want to create a cluster. To list project IDs, call the [List Projects](/reference/restful/list-projects-v2) operation.

    - `regionId`: The ID of the cloud region where you want to create a cluster. To obtain available cloud region IDs, call the [List Cloud Regions](/reference/restful/list-cloud-regions-v2) operation.

    - `cuType`: The type of the cluster. Valid values: Performance-optimized, Capacity-optimized, and Tiered-storage.

    - `cuSize`: The number of query CUs used for the cluster. Value range: 1 to 2,048. For organizations created with a personal email address, the maximum query CU size for a Dedicated cluster is 32, even if a payment method is configured.

    - `description` (optional): Description of the cluster.

    The following is an example output.

    ```json
    {
        "code": 0,
        "data": {
            "clusterId": "inxx-xxxxxxxxxxxxxxx",
            "username": "db_admin",
            "password": "****************",
            "prompt": "successfully submitted, cluster is being created. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK with the admin account and the initial password you specified."
        }
    }
    ```

- **Create a Dedicated cluster with a specific Milvus version**

    To try new features available in a public preview version or match the Milvus version of a source cluster for data migration, you can select a specific Milvus version when creating a Dedicated cluster.

    <Procedures>

    1. Retrieve the available Milvus versions using **List Cluster Version Options**.

        ```bash
        export TOKEN="YOUR_API_KEY"

        curl --request GET \
             --url "https://api.cloud.zilliz.com/v2/clusters/versions?regionId=gcp-us-west1" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json"
        ```

        Example response:

        ```json
        {
          "code": 0,
          "data": [
            {
              "regionId": "gcp-us-west1",
              "versions": [
                {"milvusVersion": "2.6.x", "channel": "GA"},
                {"milvusVersion": "3.0.x", "channel": "PUBLIC_PREVIEW"}
              ]
            }
          ]
        }
        ```

    1. Select a version object returned for the target region, then specify it in your cluster creation request. Replace the example with an available option.

        ```bash
        curl --request POST \
             --url "https://api.cloud.zilliz.com/v2/clusters/createDedicated" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json" \
             --header "Content-Type: application/json" \
             --data-raw '{
               "clusterName": "my-preview-cluster",
               "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
               "regionId": "gcp-us-west1",
               "plan": "Enterprise",
               "cuType": "Performance-optimized",
               "cuSize": 1,
               "version": {
                 "milvusVersion": "3.0.x",
                 "channel": "PUBLIC_PREVIEW"
               }
             }'
        ```

        - `version.milvusVersion`: The Milvus version family returned by the query, with `x` as the patch placeholder, for example `3.0.x`.

        - `version.channel`: The release channel returned by the query: `GA` or `PUBLIC_PREVIEW`.

    </Procedures>

    <Admonition type="info" title="Notes">

    - The stable (GA) Milvus version is selected by default. To try new features, select a public preview version. After creation, the cluster cannot be downgraded to an earlier Milvus version.

    - Use an SDK version compatible with your cluster’s Milvus version. For details, see [Install SDKs](./install-sdks).

    - Milvus 3.0 clusters cannot be converted to [global clusters](./global-cluster-explained). If you plan to convert the cluster to a global cluster, select Milvus 2.6.

    - Public preview versions are suitable for evaluation and non-critical production workloads. Features may change before general availability.

    </Admonition>

</TabItem>

</Tabs>

</NextChannel>

## Create an encrypted cluster\{#create-an-encrypted-cluster}

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

This feature is available only on Business Critical (SaaS) and BYOC deployments.

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

This feature is available in AWS. It is not available on Google Cloud and Microsoft Azure.

</FeatureNote>

<NextChannel action="exclude">

To create an encrypted cluster, you need to add at least a customer-managed encryption key (CMEK) to Zilliz Cloud. For details, refer to [Customer-managed Keys for Data Encryption](/docs/cmek).

</NextChannel>

<NextChannel action="include">

To create an encrypted cluster, you need to add at least a customer-managed encryption key (CMEK) to Zilliz Cloud. CMEK is not supported on clusters running Milvus 3.0.x. For details, refer to [Customer-managed Keys for Data Encryption](/docs/cmek).

</NextChannel>

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

Once you have added a KMS key, you can create an encrypted cluster as follows:

<Procedures>

1. Click **Dedicated** in the **Choose Deployment Option** section.

1. Choose the cloud provider and region for the cluster.

1. Enable **Encryption at Rest with CMEK** and select an existing KMS key. Only a KMS key in the same region as the cluster to create can be selected.

1. Review the summary, then click **Create Cluster**.

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    On the **Overview** page of an encrypted cluster, there is a key icon to the right of the cluster name, as shown in the above figure. All collections created in an encrypted cluster are encrypted by default.

</Procedures>

## FAQ\{#faq}

**Can I specify the Milvus version when creating a cluster?**

Yes. When multiple Milvus versions are available, you can select a version when creating a Dedicated cluster. The stable (GA) version is selected by default.

Version selection is not available for Free or Serverless clusters.

To upgrade an existing Dedicated cluster for public preview features, see [Manage Cluster](/docs/manage-cluster#upgrade-cluster-for-preview-features).
