---
title: "FAQ: Resource Planning"
description: "This topic lists the possible issues that you may encounter while planning your resources on Zilliz Cloud and the corresponding solution."
---

# FAQ: Resource Planning

This topic lists the possible issues that you may encounter while planning your resources on Zilliz Cloud and the corresponding solution.

## Contents

<include target="saas">

- [What is a Compute Unit (CU)?](#what-is-a-compute-unit-cu)
- [What is a vCU? How does it get calculated?](#what-is-a-vcu-how-does-it-get-calculated)
- [How can I avoid expenses on unused clusters?](#how-can-i-avoid-expenses-on-unused-clusters)
- [How can I estimate the cost of using Zilliz Cloud?](#how-can-i-estimate-the-cost-of-using-zilliz-cloud)
- [Does Zilliz Cloud support deployment on Azure?](#does-zilliz-cloud-support-deployment-on-azure)
- [How can I request a new cloud region?](#how-can-i-request-a-new-cloud-region)
- [How can I know which plan I am on?](#how-can-i-know-which-plan-i-am-on)
- [How many query CUs do I need for a given collection?](#how-many-query-cus-do-i-need-for-a-given-collection)
- [Which type of cluster should I pick?](#which-type-of-cluster-should-i-pick)

</include>

<include target="paas">

- [What is a Compute Unit (CU)?](#what-is-a-compute-unit-cu)
- [How can I avoid expenses on unused clusters?](#how-can-i-avoid-expenses-on-unused-clusters)
- [How many query CUs do I need for a given collection?](#how-many-query-cus-do-i-need-for-a-given-collection)
- [Which type of cluster should I pick?](#which-type-of-cluster-should-i-pick)

</include>

## FAQs

### What is a Compute Unit (CU)?{#what-is-a-compute-unit-cu}

A compute unit (CU) is a group of hardware resources for serving your indexes and search requests. You can simply consider a CU as a fully-managed physical node for deploying search service.

<include target="saas">

For more details, see [Select the Right CU](/docs/cu-types-explained).

### What is a vCU? How does it get calculated?{#what-is-a-vcu-how-does-it-get-calculated}

A vCU is a virtual compute unit used to measure the resources consumed by read operations (such as search and query) and write operations (such as insert, upsert, bulk insert, and delete). The data volume written or read will be converted from GB to vCUs. For details, refer to [Serverless Cluster Cost](/docs/serverless-cluster-cost).

</include>

<include target="paas">

For more details, see [Select the Right CU](/docs/byoc/cu-types-explained).

</include>

### How can I avoid expenses on unused clusters?{#how-can-i-avoid-expenses-on-unused-clusters}

We recommend suspending unused clusters to save computing costs. You can resume them later when necessary.

<include target="saas">

### How can I estimate the cost of using Zilliz Cloud?{#how-can-i-estimate-the-cost-of-using-zilliz-cloud}

You can use our [calculator](https://zilliz.com/pricing) to get a cost estimate or refer to [Storage Cost](/docs/storage-cost) for details.

### Does Zilliz Cloud support deployment on Azure?{#does-zilliz-cloud-support-deployment-on-azure}

Yes. Zilliz Cloud now supports deployment on Azure. See [Cloud Providers & Regions](/docs/cloud-providers-and-regions)

### How can I request a new cloud region?{#how-can-i-request-a-new-cloud-region}

To request a new cloud service provider region for Zilliz Cloud, please [fill out the form](https://zilliz.com/cloud-region-request).

### How can I know which plan I am on?{#how-can-i-know-which-plan-i-am-on}

To view your plan, go to the project list. You will see the plan of each project.

![XMRtb3eYsoWUnsxQM0ecyjj2nqf](https://zdoc-images.s3.us-west-2.amazonaws.com/xmrtb3eysowunsxqm0ecyjj2nqf.png "XMRtb3eYsoWUnsxQM0ecyjj2nqf")

</include>

### How many query CUs do I need for a given collection?{#how-many-query-cus-do-i-need-for-a-given-collection}

- Performance-optimized: Supports up to 2 million 768-dimensional vectors.

- Capacity-optimized: Supports up to 8 million 768-dimensional vectors.

- Tiered-storage: Supports up to 40 million 768-dimensional vectors.

These estimates are based on vectors with primary keys only. Additional scalar fields like IDs or labels may reduce capacity. We recommend conducting your own tests for accurate assessment.

### Which type of cluster should I pick?{#which-type-of-cluster-should-i-pick}

Select the Performance-optimized if you instant search results and high concurrent traffic for real-time applications.
Choose the Capacity-optimized if you need to handle large vector datasets while maintaining reliable search speeds.
Opt for the Tiered-storage cluster if you need to handle ultra-large-scale, cost-sensitive workloads.
