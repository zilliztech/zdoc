---
title: "Use Recycle Bin | Cloud"
slug: /use-recycle-bin
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud's Recycle Bin feature safeguards your data by keeping a record of all Serverless and Dedicated clusters that have been dropped, whether intentionally or as a result of trial expiration or service suspension. If you have changed your mind or dropped a cluster by mistake, the recycle bin offers a 30-day grace period for cluster restoration. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-use-recycle-bin
sidebar_label: "Use Recycle Bin"
sidebar_position: 59
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/use-recycle-bin/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Use Recycle Bin


Zilliz Cloud's Recycle Bin feature safeguards your data by keeping a record of all Serverless and Dedicated clusters that have been dropped, whether intentionally or as a result of trial expiration or service suspension. If you have changed your mind or dropped a cluster by mistake, the recycle bin offers a 30-day grace period for cluster restoration.



To use recycle bin, you must be an **Organization Owner**.


## Prerequisites\{#prerequisites}

To restore a cluster in the recycle bin, you need to [add a payment method](/docs/payment-billing).


## Restore a dropped cluster in the recycle bin\{#restore-a-dropped-cluster-in-the-recycle-bin}


![use-recycle-bin](https://zdoc-images.s3.us-west-2.amazonaws.com/use-recycle-bin.png "use-recycle-bin")



<Procedures>

1. Navigate to the organization the dropped cluster belongs to.

1. Access the **Recycle Bin** via the left navigation menu or the top navigation icon.

1. Locate the cluster to restore. From the **Actions** dropdown, select **Restore Full Cluster**.

1. Configure the restored cluster.

    1. You can restore the cluster to a different project under this organization, but not in a different cloud region.

    1. You can rename the cluster and reset its number of query CUs.

    1. Depending on how the deleted cluster was retained, the restore page may allow you to choose a different target Milvus version. If the version selector is available, select the Milvus version for the restored cluster. If the version selector is not available, the restored cluster uses the original cluster version and the target version cannot be changed.

    <Admonition type="info" title="Notes">

    The load status of the collections in the cluster will be retained.

    </Admonition>

1. Click **Restore**. Zilliz Cloud will start creating the cluster with the specified attributes and restore your data to the created cluster.

1. A new restoration job will be generated. You can check the cluster restoration progress on the [Jobs](./job-center) page. When the job status switches from **IN PROGRESS** to **SUCCESSFUL**, the restoration is complete.

</Procedures>
