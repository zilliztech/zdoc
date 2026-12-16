---
title: "FAQ: Cluster"
description: "This topic lists the possible issues that you may encounter while you use Zilliz Cloud clusters and the corresponding solution."
---

# FAQ: Cluster

This topic lists the possible issues that you may encounter while you use Zilliz Cloud clusters and the corresponding solution.

## Contents

<include target="saas">

- [What is the capacity of a free cluster?](#what-is-the-capacity-of-a-free-cluster)
- [What can I do if I receive the error "quota exceeded\[reason=disk quota exceeded, please allocate more resources"?](#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources)
- [Can I change the cluster type after my dedicated cluster is created?](#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created)
- [Can I change the cloud region of my project after it is created?](#can-i-change-the-cloud-region-of-my-project-after-it-is-created)
- [How can I scale down the query CUs of my vector database?](#how-can-i-scale-down-the-query-cus-of-my-vector-database)
- [How can I deal with a connection timeout error when I attempt to connect to Zilliz Cloud?](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [Why can’t I connect to the cluster after the cluster is created?](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [What can I do if I cannot connect to Zilliz Cloud with Node.js SDK?](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [What happens to my inactive clusters?](#what-happens-to-my-inactive-clusters)
- [Will I be charged if I suspend my cluster?](#will-i-be-charged-if-i-suspend-my-cluster)
- [How to obtain a connection endpoint?](#how-to-obtain-a-connection-endpoint)
- [Can I connect Zilliz Cloud to Attu?](#can-i-connect-zilliz-cloud-to-attu)

</include>

<include target="paas">

- [What can I do if I receive the error "quota exceeded\[reason=disk quota exceeded, please allocate more resources"?](#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources)
- [How can I scale down the query CUs of my vector database?](#how-can-i-scale-down-the-query-cus-of-my-vector-database)
- [How can I deal with a connection timeout error when I attempt to connect to Zilliz Cloud?](#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud)
- [Why can’t I connect to the cluster after the cluster is created?](#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created)
- [What can I do if I cannot connect to Zilliz Cloud with Node.js SDK?](#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk)
- [Will I be charged if I suspend my cluster?](#will-i-be-charged-if-i-suspend-my-cluster)

</include>

## FAQs

<include target="saas">

### What is the capacity of a free cluster?{#what-is-the-capacity-of-a-free-cluster}

Generally, a free cluster can handle 1 million 768-dimensional vectors. However, the actual capacity depends on your schema.

If your data exceeds the maximum capacity of a free cluster, please [upgrade](/docs/select-zilliz-cloud-service-plans) to the Serverless or Dedicated deployment option to create a new cluster and [migrate your data](/docs/offline-migration) there. For more information about the capacity of a  cluster, please refer to [Select the Right CU](/docs/cu-types-explained)

</include>

### What can I do if I receive the error "quota exceeded\[reason=disk quota exceeded, please allocate more resources"?{#what-can-i-do-if-i-receive-the-error-quota-exceededreasondisk-quota-exceeded-please-allocate-more-resources}

<include target="saas">

When inserting or upserting data, you will receive this error because your data exceeds the vector database CU capacity. A free cluster can handle 1 million 768-dimensional vectors. The capacity of a dedicated cluster depends on its [cluster type and CU size](/docs/cu-types-explained).

</include>

<include target="paas">

When inserting or upserting data, you will receive this error because your data exceeds the vector database CU capacity.  The capacity of a cluster depends on its [cluster type and CU size](/docs/byoc/cu-types-explained).

</include>

To address this issue, you can follow the instructions below.

<include target="saas">

- If you are using a free cluster, please [upgrade](/docs/manage-cluster) to the Serverless or Dedicated deployment option .

- If you are using a Dedicated cluster, please [scale up your cluster](/docs/auto-scaling) by increasing the CU size.

### Can I change the cluster type after my dedicated cluster is created?{#can-i-change-the-cluster-type-after-my-dedicated-cluster-is-created}

Yes. To change the cluster type, you need to follow the steps below.

1. Create a new vector database with the desired cluster type. Use the [calculator](https://zilliz.com/pricing#calculator) to determine the query CU of this new vector database.

1. [Migrate](/docs/offline-migration) the data from the current vector database to the new cluster you just created. Alternatively, you can also [contact us](https://support.zilliz.com/hc/en-us) to handle the data migration between clusters for you. Please specify your source cluster and target cluster when reaching out to us.

### Can I change the cloud region of my project after it is created?{#can-i-change-the-cloud-region-of-my-project-after-it-is-created}

No. The project region cannot be changed once the project is created. To use a different region, create a new project. For details, see [Manage Projects](/docs/manage-projects).

</include>

<include target="paas">

In such a case, you are advised to  [scale up your vector database](/docs/byoc/auto-scaling) by increasing the query CUs.

</include>

### How can I scale down the query CUs of my vector database?{#how-can-i-scale-down-the-query-cus-of-my-vector-database}

<include target="saas">

Yes. To scale down your the query CU of your vector database,  go to the **Summary** section in the [Zilliz Cloud console](https://cloud.zilliz.com/signup) and click **Scale** next to the **Query CU**. This will open the scaling page where you can increase or decrease the amount of query CUs. Before scaling down your vector database, make sure the new number query CUs can accommodate your data volume and workload capacity.

For more information, refer to [Plan Cluster Scaling](/docs/plan-cluster-scaling).

</include>

<include target="paas">

If you need to scale down your cluster, please[ submit a request](https://support.zilliz.com/hc/en-us).

</include>

### How can I deal with a connection timeout error when I attempt to connect to Zilliz Cloud?{#how-can-i-deal-with-a-connection-timeout-error-when-i-attempt-to-connect-to-zilliz-cloud}

To establish a connection to a Zilliz Cloud cluster, you will need to provide several relevant parameters. For instance, the PyMilvus SDK's connect method can be used as shown below:

```python
from pymilvus import Connections

conn = Connections.connect(
        alias=ALIAS,
        host=HOST,
        port=PORT,
        user=USER,
        password=PASSWORD,
        timeout=30,
        secure=True
)
```

A connection timeout error may occur in the following scenarios:

- Poor network conditions

    To address poor network conditions, it is recommended to increase the timeout duration for the connect operation. In the above code, `timeout` is set to `30` seconds, meaning that the connect operation will time out if no response is received within 30 seconds after the request has been sent.

- Incorrect connection parameters

    Zilliz Cloud clusters come with TLS enabled, so to connect successfully to your cluster, ensure that you include `secure` in the connect parameters and set it to `true` as shown in the above example. Failure to do so may result in a connection failure and a timeout error prompt.

<include target="saas">

- Non-whitelisted local IP addresses

    If you are attempting to connect to your cluster, you also need to ensure that you have turned off any VPN/Proxy connections, obtained your public IP address (private IP addresses simply do not work), and added that IP address to the whitelist for the clusters you want to connect to.

</include>

<include target="paas">

- VPC security group rules

    If you experience connection timeouts, check your VPC security group rules to ensure the source IP is allowed.

</include>

### Why can’t I connect to the cluster after the cluster is created?{#why-cant-i-connect-to-the-cluster-after-the-cluster-is-created}

You can identify the problem by following these steps:

1. Check if the cluster status is RUNNING. You cannot connect to the cluster if the cluster is being created, deleted, or when its IP whitelist is being updated.

1. Check if the IP address of your connection is included in the IP white list.

1. Check if the port in your cluster endpoint URI is correct. Make sure you copy the endpoint URI from the Zilliz Cloud web console. The following table lists the port of clusters deployed on different cloud providers.

    | **Cloud Provider** | **Port** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. Test the connectivity of the port by running `telnet in01-(uuid).(region).vectordb.zillizcloud.com port-number`.

If the issue persists after all above steps are tried, please[ submit a request](https://support.zilliz.com/hc/en-us).

### What can I do if I cannot connect to Zilliz Cloud with Node.js SDK?{#what-can-i-do-if-i-cannot-connect-to-zilliz-cloud-with-nodejs-sdk}

If you fail to connect to Zilliz Cloud with the Node.js SDK, please try the following:

1. Ensure you installed the latest version of [Node.js SDK](https://github.com/milvus-io/milvus-sdk-node).

1. Ensure you initialize the client correctly.

    ```javascript
    import { MilvusClient } from '@zilliz/milvus2-sdk-node';

    const client = new MilvusClient('https://your-db-address-with-port', true, 'your-db-user', 'your-db-pasword');
    ```

1. Confirm that your cluster endpoint and token are correct. Ensure to include the protocol `https://` in your cluster endpoint.

1. Check if the port in your cluster endpoint URI is correct. Make sure you copy the endpoint URI from the Zilliz Cloud web console. The following table lists the port of clusters deployed on different cloud providers.

    | **Cloud Provider** | **Port** |
    | --- | --- |
    | AWS | 19530 - 19550 |
    | Google Cloud | 443 |
    | Azure | 19530 |

1. Your IP address must be whitelisted in your cluster settings.

<include target="saas">

### What happens to my inactive clusters?{#what-happens-to-my-inactive-clusters}

Your free clusters are automatically suspended with notice after 7 days of inactivity. You can always resume the clusters when necessary. However, your dedicated clusters will not be automatically suspended due to prolonged inactivity. To save costs, we advise you to manually suspend your dedicated clusters.

</include>

### Will I be charged if I suspend my cluster?{#will-i-be-charged-if-i-suspend-my-cluster}

When your cluster is suspended, you will only be charged for storage, not computing. For more details about storage costs, see [Pricing](https://zilliz.com/pricing).

<include target="saas">

### How to obtain a connection endpoint?{#how-to-obtain-a-connection-endpoint}

You can obtain the endpoints from the Zilliz Cloud web console. For details about which type of endpoints to use, refer to [Connect to Serving Clusters](/docs/connect-to-serving-cluster) and [Connect for Lake-Search](/docs/connect-for-lake-search).

### Can I connect Zilliz Cloud to Attu?{#can-i-connect-zilliz-cloud-to-attu}

Yes. [Attu](https://github.com/zilliztech/attu) is an open-source visual management tool for Milvus and Zilliz Cloud. You can run it as a Docker container or desktop app. To connect, provide your Zilliz Cloud **public endpoint** and **API key** (or cluster credentials in username:password format) on the Attu login page.

</include>
