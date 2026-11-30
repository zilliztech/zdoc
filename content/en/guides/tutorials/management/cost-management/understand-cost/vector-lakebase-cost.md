---
title: "Vector Lakebase Cost | Cloud"
slug: /vector-lakebase-cost
sidebar_label: "Vector Lakebase Cost"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Vector Lakebase in Zilliz Cloud follows a usage-based billing model. You are charged for query compute and index-building compute consumed by your workloads. | Cloud"
type: origin
token: O1qjwpv0Ri9afmkSUwWcU2aTn5f
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


# Vector Lakebase Cost

Vector Lakebase in Zilliz Cloud follows a usage-based billing model. You are charged for query compute and index-building compute consumed by your workloads.

The total Vector Lakebase cost is the sum of the following components:

- Query CU cost

- Indexing CU cost

## Query CU cost\{#query-cu-cost}

Query CU cost measures the compute resources consumed by your Compute Cluster.

### Cost calculation\{#cost-calculation}

```plaintext
Query CU Cost = Query CU Unit Price × Number of Query CU × Active Runtime
```

- **Query CU Unit Price**: Determined by your cloud region and project plan. For detailed rates, refer to [Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide).

- **Number of Query CU**: The number of query CUs configured for the Compute Cluster.

- **Active Runtime**: The billable runtime when the compute resources of a Compute Cluster is used.

    - Billing starts when the Vector Lakebase is in the **Running** status.

    - Billing stops when the Vector Lakebase is auto-suspended (in the **Suspending** or **Suspended** status) due to inactivity.

    - The minimum billing unit is **1 minute**. Any usage shorter than 1 minute is billed as 1 minute.

## Indexing CU cost\{#indexing-cu-cost}

Indexing CU cost measures compute resources consumed when you build indexes for data in both [managed](./manage-collections-sdks) and [external collections](./create-external-collection) in Vector Lakebase.

### Sources of indexing CU cost\{#sources-of-indexing-cu-cost}

You incur Indexing CU cost in the following scenarios:

- Initial `CreateIndex` builds for data in both managed and external collections

- Incremental index builds triggered by `Refresh`

### Cost calculation\{#cost-calculation}

```plaintext
Indexing CU Cost = Indexing CU Unit Price × Number of Indexing CU x Time
```

- **Indexing CU Unit Price**: Determined by cloud region and project plan. For detailed rates, refer to [Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide).

- **Number of Indexing CU**: The system automatically allocates the most appropriate amount of indexing CUs. You cannot specify the number of indexing CUs to use.

- **Time**: The time it takes to complete the index building job. Note that only the job execution time is counted. Queue waiting time and failed jobs are not billed. The minimum billing unit is 1 minute. Any usage shorter than 1 minute is billed as 1 minute.

<Admonition type="info" title="Note">

On the [Usage](./analyze-cost) and [Invoice](./view-invoice) pages, indexing CU costs are shown as totals by database rather than by individual job.  

</Admonition>

## Example\{#example}

Suppose your Vector Lakebase usage is as follows:

- **Region**: AWS us-west-2

- **Project Plan**: Enterprise

- **Query CU Quantity**: 8 CU

- **Vector Lakebase Runtime**: 30 minutes

- **Indexing Usage**: 120 CU-minutes

According to the information above, you can find the following unit prices on the [List Price](https://zilliz.com/pricing/pricing-guide?plan=Enterprise&provider=aws&region=aws-us-west-2) page.

- **Query CU Unit Price** = &#36;0.41 / CU / hour

- **Indexing CU Unit Price** = &#36;0.41 / CU / hour

Then:

`Query CU Cost = 8 x (30 ÷ 60) x $0.41 = $1.64`

`Indexing CU Cost = (120 ÷ 60) x $0.41 = $0.82`

`Total Vector Lakebase Cost = $1.64 + $0.82 = $2.46`

