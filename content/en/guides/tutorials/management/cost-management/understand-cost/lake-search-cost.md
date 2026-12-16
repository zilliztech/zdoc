---
title: "Lake-Search Cost | Cloud"
slug: /lake-search-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search in Zilliz Cloud follows a usage-based billing model. You are charged for query compute and index-building compute consumed by your workloads. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-lake-search-cost
sidebar_label: "Lake-Search Cost"
sidebar_position: 15
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/lake-search-cost/source.md"

---

import Admonition from '@theme/Admonition';

# Lake-Search Cost

Lake-Search in Zilliz Cloud follows a usage-based billing model. You are charged for query compute and index-building compute consumed by your workloads.

The total Lake-Search cost is the sum of the following components:

- Query CU cost

- Indexing CU cost

## Query CU cost\{#query-cu-cost}

Query CU cost measures the compute resources consumed by your Lake-Search cluster.

### Cost calculation\{#cost-calculation}

```plaintext
Query CU Cost = Query CU Unit Price × Number of Query CU × Active Runtime
```

- **Query CU Unit Price**: Determined by your cloud region and project plan. For detailed rates, refer to [Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide).

- **Number of Query CU**: The number of query CUs configured for the Lake-Search cluster.

- **Active Runtime**: The billable runtime when the compute resources of a Lake-Search cluster is used.

    - Billing starts when the Lake-Search is in the **Running** status.

    - Billing stops when the Lake-Search is auto-suspended (in the **Suspending** or **Suspended** status) due to inactivity.

    - The minimum billing unit is **1 minute**. Any usage shorter than 1 minute is billed as 1 minute.

## Indexing CU cost\{#indexing-cu-cost}

Indexing CU cost measures compute resources consumed when you build indexes for data in both [managed](./manage-collections-sdks) and [external collections](./create-external-collection) in Lake-Search.

### Sources of indexing CU cost\{#sources-of-indexing-cu-cost}

You incur Indexing CU cost in the following scenarios:

- Initial `CreateIndex` builds for data in both managed and external collections

- Incremental index builds triggered by `Refresh`

### Cost calculation\{#cost-calculation-1}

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

Suppose your Lake-Search usage is as follows:

- **Region**: AWS us-west-2

- **Project Plan**: Enterprise

- **Query CU Quantity**: 8 CU

- **Lake-Search Runtime**: 30 minutes

- **Indexing Usage**: 120 CU-minutes

According to the information above, you can find the following unit prices on the [List Price](https://zilliz.com/pricing/pricing-guide?plan=Enterprise&provider=aws&region=aws-us-west-2) page.

- **Query CU Unit Price** = &#36;0.41 / CU / hour

- **Indexing CU Unit Price** = &#36;0.41 / CU / hour

Then:

`Query CU Cost = 8 x (30 ÷ 60) x $0.41 = $1.64`

`Indexing CU Cost = (120 ÷ 60) x $0.41 = $0.82`

`Total Lake-Search Cost = $1.64 + $0.82 = $2.46`
