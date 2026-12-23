---
title: "Manage Cluster | Cloud"
slug: /manage-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This guide describes the lifecycle of a cluster so that you can make full use of your Zilliz Cloud console to achieve your goals. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-cluster
sidebar_label: "Manage Cluster"
sidebar_position: 72
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Manage Cluster

This guide describes the lifecycle of a cluster so that you can make full use of your Zilliz Cloud console to achieve your goals.

You can perform the following operations on a Dedicated cluster.

## Rename\{#rename}

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Click on **Actions** and then select **Rename**.

    ![XR4QbJtm1o1My7xPp5ecuwnonAf](https://zdoc-images.s3.us-west-2.amazonaws.com/xr4qbjtm1o1my7xpp5ecuwnonaf.png "XR4QbJtm1o1My7xPp5ecuwnonAf")

1. Enter the new name of the cluster and click on **Save**.

    ![KmiAbYLuRonF7jxvYfsczx2cns8](https://zdoc-images.s3.us-west-2.amazonaws.com/kmiabyluronf7jxvyfsczx2cns8.png "KmiAbYLuRonF7jxvYfsczx2cns8")

</Procedures>

## Edit description\{#edit-description}

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Hover on the cluster description and click on the **Edit** **description** icon.

    ![VVDNbEWIcoEiWrxUtYbcfy5snRg](https://zdoc-images.s3.us-west-2.amazonaws.com/vvdnbewicoeiwrxutybcfy5snrg.png "VVDNbEWIcoEiWrxUtYbcfy5snRg")

1. Enter the new description of the cluster and click on **Save**.

    ![ZfXqb3NGOoEm1gxmJGkcAxU2nke](https://zdoc-images.s3.us-west-2.amazonaws.com/zfxqb3ngooem1gxmjgkcaxu2nke.png "ZfXqb3NGOoEm1gxmJGkcAxU2nke")

</Procedures>

## Suspend\{#suspend}


For a running Dedicated cluster, you are billed for both CU and storage. To reduce costs, consider suspending the cluster. Only storage charges apply when a Dedicated cluster is suspended.

Please note that during suspension, you cannot perform other actions on the cluster.


You can suspend a cluster via the web console or programmatically.


<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tqgxt30snl11m7twwj7xia" title=""  />

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Click on **Actions**.

1. Select **Suspend**.

1. Enter the cluster name to confirm and click **Suspend**.

</Procedures>

</TabItem>

<TabItem value="Bash">

Your request should resemble the following example, where `{API_KEY}` is your API key used for authentication.

The following `POST` request takes a request body and suspends a Dedicated cluster.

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

In the command above,

- `{API_KEY}`: The credential used to authenticate API requests. Replace the value with your own.

- `{CLUSTER_ID}`: The ID of the Dedicated cluster to suspend.

For details, refer to [Suspend Cluster](/reference/restful/suspend-cluster-v2).

</TabItem>

</Tabs>

Once the suspend operation is successful, a job record will be generated. You can check the progress on the [Jobs](/docs/job-center) page.



## Resume\{#resume}


**Suspended Dedicated clusters** can be resumed manually when needed.


Please note that during resuming, you cannot perform other actions on the cluster.

You can resume a cluster via the web console or programmatically.


<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9tr2hze0t1j11m7ijth1pr5" title=""  />

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Click on **Actions**.

1. Select **Resume**.

1. Enter the cluster name to confirm and click **Resume**.

</Procedures>

</TabItem>

<TabItem value="Bash">

Your request should resemble the following example, where `{API_KEY}` is your API key used for authentication.

The following `POST` request takes a request body and resumes a cluster.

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

In the command above,

- `{API_KEY}`: The credential used to authenticate API requests. Replace the value with your own.

- `{CLUSTER_ID}`: The ID of the cluster to resume.

For details, refer to [Resume Cluster](/reference/restful/resume-cluster-v2).

</TabItem>

</Tabs>

Once the resume operation is successful, a job record will be generated. You can check the progress on the [Jobs](/docs/job-center) page.

## Upgrade cluster compatible Milvus version\{#upgrade-cluster-for-preview-features}

To upgrade an existing Dedicated or Global Cluster to clusters with the latest Milvus version, follow the demo below. The console currently labels this action **Try Preview Features**.

If you are creating a new Dedicated cluster, Milvus 3.0 is selected by default for eligible clusters, so you do not need to upgrade afterward. For details, see [Create Cluster](/docs/create-cluster).

<Admonition type="info" title="Notes">

- You cannot downgrade a cluster to an earlier Milvus version.

- Before upgrading, check your SDK version and update it if needed. For compatible SDK versions, see [SDK Compatibility](/docs/install-sdks#sdk-compatibility).

- You can upgrade an existing Global Cluster from Milvus 2.6.x to Milvus 3.0.x.

- Clusters with CMEK enabled cannot be upgraded to be compatible with Milvus v3.0.x yet. Zilliz Cloud will skip such clusters during automatic upgrades, and a manual upgrade attempt will return an error.

</Admonition>

![upgrade-to-preview-version](https://zdoc-images.s3.us-west-2.amazonaws.com/upgrade-to-preview-version.png "upgrade-to-preview-version")

<Procedures>

1. Navigate to the **Cluster Details** tab of your target cluster.

1. Click **Try Preview Features**.

1. Enter the cluster name and agree to the terms of service.

1. Click **Upgrade**.

</Procedures>



## Convert to a global cluster\{#convert-to-a-global-cluster}

If you need to convert an existing cluster to a [global cluster](./global-cluster-explained), follow the steps below.

<Admonition type="info" title="Note">

- Converting a Dedicated cluster that already runs Milvus 3.0.x to a Global Cluster is available when your organization has access. If your organization does not have access, the console indicates that Global Cluster conversion for Milvus 3.0 or later is unavailable.

- Snapshots are unavailable on Global Clusters. If you convert a Dedicated cluster to a Global Cluster, any snapshots created before the conversion become unavailable.

</Admonition>

<Supademo id="cmm5p53sh3hogdtfhemesjhv0" title=""  />

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Click on **Actions**.

1. Select **Convert to Global Cluster**.

1. Configure the global cluster name and its secondary clusters. The current cluster will become the primary cluster.

1. Click **Create**.

</Procedures>

## Drop\{#drop}

When a cluster is no longer needed, you can drop it. You can drop a cluster via the web console or programatically.


<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Supademo id="cm9trwi5n0txr11m7otr902sk" title=""  />

<Procedures>

1. Navigate to the **Cluster Details** page of your target cluster.

1. Click on **Actions**.

1. Select **Drop**.

1. Enter the cluster name to confirm and click **Drop**.

</Procedures>

</TabItem>

<TabItem value="Bash">

Your request should resemble the following example, where `{API_KEY}` is your API key used for authentication.

The following `DELETE` request takes a request body and drops a cluster.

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

In the command above,

- `{API_KEY}`: The credential used to authenticate API requests. Replace the value with your own.

- `{CLUSTER_ID}`: The ID of the Dedicated cluster to drop.

For details, refer to [Drop Cluster](/reference/restful/drop-cluster-v2).

</TabItem>

</Tabs>


